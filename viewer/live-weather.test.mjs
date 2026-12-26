import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { createLighting, lightName } from "./lighting.js";
import {
  fetchWeather, liveStatus, parseNWS, parseOpenMeteo, resolveLiveLook, solarPosition, watchLiveWeather,
} from "./live-weather.js";

const sunAt = time => solarPosition(new Date(time));
const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} should be near ${expected}`);

test("Cambridge solar noon, geometric sunrise, sunset and midnight use east, up, south in feet", () => {
  for (const [time, altitude, bearing, axis, sign] of [
    ["2026-06-21T16:46Z", 71, 180, 2, 1],
    ["2026-06-21T09:13Z", 0, 57, 0, 1],
    ["2026-06-22T00:19Z", 0, 303, 0, -1],
    ["2026-06-21T04:46Z", -24, 0, 2, -1],
    ["2026-12-21T16:43Z", 24, 180, 2, 1],
  ]) {
    const { elevation, azimuth, offset } = sunAt(time);
    near(elevation, altitude, 0.3);
    near((azimuth - bearing + 540) % 360, 180, 1);
    near(Math.hypot(...offset), 300, 1e-8);
    near(offset[1], 300 * Math.sin(elevation * Math.PI / 180), 1e-8);
    assert.equal(Math.sign(offset[axis]), sign);
  }
  assert.deepEqual(sunAt("2026-06-21T12:46-04:00"), sunAt("2026-06-21T16:46Z"));
});

test("The sky keeps the true bearing below the horizon without inverting the light", () => {
  for (const time of ["2026-06-21T04:46Z", "2026-12-21T01:00Z", "2026-12-21T09:40Z"]) {
    const solar = sunAt(time);
    const { name, offset: [x, y, z] } = resolveLiveLook(solar, null);
    assert.equal(name, "blueHourEmber");
    assert.ok(solar.offset[1] < 0 && y > 0 && y < 10);
    near((Math.atan2(x, -z) * 180 / Math.PI + 360) % 360, solar.azimuth, 1e-8);
  }
});

test("Live palettes separate dawn from dusk, morning from day and cloud from precipitation", () => {
  const look = (elevation, azimuth, weather) => resolveLiveLook({ elevation, azimuth }, weather).name;
  assert.equal(look(-3, 250), "blueHourEmber");
  assert.equal(look(3, 95), "blueHourEmber");
  assert.equal(look(3, 265), "golden");
  assert.equal(look(15, 110), "morning");
  assert.equal(look(40, 165), "day");
  assert.equal(look(40, 165, { overcast: true }), "springAfterRain");
  assert.equal(look(-20, 320, { overcast: true }), "blueHourEmber");
  assert.equal(look(-20, 320, { overcast: true, wet: true }), "rain");
});

const observation = (textDescription, fields) => ({
  properties: { timestamp: new Date().toISOString(), textDescription, temperature: { value: 1.1, unitCode: "wmoUnit:degC" }, ...fields },
});
const forecast = (weather_code, fields) => ({ current: { time: new Date().toISOString().slice(0, 16), weather_code, temperature_2m: -5, ...fields } });
const json = data => ({ ok: true, json: async () => data });
const flush = () => new Promise(resolve => setImmediate(resolve));

test("NWS uses current weather and cloud layers, ignoring old rain accumulations", () => {
  assert.deepEqual(parseNWS(observation("Clear", { timestamp: "2026-12-25T20:30:00+00:00", precipitationLastHour: { value: 1 } })), {
    source: "NWS KBOS", reportedAt: Date.parse("2026-12-25T20:30Z"), temperatureF: 34, summary: "Clear", wet: false, overcast: false,
    cloudCover: 0, precipitation: null, wind: [0, 0],
  });
  assert.equal(parseNWS(observation("Cloudy", { cloudLayers: [{ amount: "BKN" }] })).overcast, true);
  assert.equal(parseNWS(observation("Overcast", { temperature: { value: null } })).temperatureF, null);
  const wet = parseNWS(observation("Mostly Cloudy", { presentWeather: [{ weather: "rain" }] }));
  assert.ok(wet.wet && wet.overcast);
  for (const summary of ["Light Rain", "Freezing Drizzle", "Snow", "Showers in Vicinity"]) {
    assert.equal(resolveLiveLook(sunAt("2026-06-21T16:46Z"), parseNWS(observation(summary))).name, "rain");
  }
  assert.equal(parseNWS({ properties: {} }), null);
});

test("Open-Meteo maps WMO groups, cloud cover, temperature and precipitation", () => {
  assert.deepEqual(parseOpenMeteo(forecast(2, { time: "2026-12-25T20:30", cloud_cover: 80 })), {
    source: "Open-Meteo", reportedAt: Date.parse("2026-12-25T20:30Z"), temperatureF: 23, summary: "Partly cloudy", overcast: true, wet: false,
    cloudCover: 80, precipitation: null, wind: [0, 0],
  });
  for (const code of [51, 57, 61, 67, 73, 77, 80, 85, 95, 99]) assert.ok(parseOpenMeteo(forecast(code)).wet);
  assert.ok(parseOpenMeteo(forecast(2, { precipitation: 0.2 })).wet);
  assert.equal(parseOpenMeteo(forecast(0)).overcast, false);
  assert.equal(parseOpenMeteo(forecast(3)).overcast, true);
  assert.equal(parseOpenMeteo(forecast(null)), null);
  assert.equal(parseOpenMeteo(forecast(110)), null);
});

test("The first valid response wins, with Open-Meteo only after KBOS failure", async () => {
  const { signal } = new AbortController();
  const valid = json(observation("Clear"));
  for (const primary of [valid, { ok: false }, json({}), json(null)]) {
    const calls = [];
    const result = await fetchWeather(signal, async url => {
      calls.push(url);
      return calls.length === 1 ? primary : json(forecast(61));
    });
    assert.equal(calls[0], "https://api.weather.gov/stations/KBOS/observations/latest");
    if (primary === valid) {
      assert.equal(result.source, "NWS KBOS");
      assert.equal(calls.length, 1);
      assert.equal(result.summary, "Clear");
    } else {
      assert.equal(result.source, "Open-Meteo");
      assert.equal(calls.length, 2);
      assert.match(calls[1], /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=42\.3736&longitude=-71\.1097&/);
      assert.match(calls[1], /wind_speed_10m,wind_direction_10m/);
      assert.equal(result.summary, "Rain");
    }
  }
});

test("A stalled provider times out and cannot prevent the offline fallback", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const signals = [];
  const weather = fetchWeather(undefined, (url, { signal }) => new Promise((_, reject) => {
    signals.push(signal);
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }));
  for (const i of [0, 1]) {
    t.mock.timers.tick(4999);
    assert.equal(signals[i].aborted, false);
    t.mock.timers.tick(1);
    await flush();
    assert.equal(signals[i].aborted, true);
  }
  assert.equal(await weather, null);
});

test("provider requests work without AbortSignal.any and successful calls clear their deadline", async t => {
  t.mock.method(AbortSignal, "any", () => { throw Error("Unsupported"); });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let active;
  const weather = await fetchWeather(undefined, async (url, { signal }) => {
    active = signal;
    return json(observation("Clear"));
  });
  assert.equal(weather?.source, "NWS KBOS");
  t.mock.timers.tick(5000);
  assert.equal(active.aborted, false);
});

test("cancellation while decoding the weather body suppresses even a late successful read", async () => {
  const controller = new AbortController();
  const weather = await fetchWeather(controller.signal, async () => ({ ok: true, json: async () => {
    controller.abort();
    return observation("Clear");
  } }));
  assert.equal(weather, null);
});

test("Show Cambridge time separately from the station observation or model time", () => {
  const sky = parseNWS(observation("Clear", { timestamp: "2026-12-25T20:30Z" }));
  assert.equal(liveStatus(new Date("2026-12-25T20:45Z"), sky), "3:45 PM EST · 34°F · Clear · NWS KBOS at 3:30 PM");
  const model = parseOpenMeteo(forecast(0, { time: "2026-06-25T19:30" }));
  assert.equal(liveStatus(new Date("2026-06-25T19:45Z"), model), "3:45 PM EDT · 23°F · Clear · Open-Meteo at 3:30 PM");
});

test("Missing, invalid, old and future observations fall back in order", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-06-21T16:46Z") });
  for (const stamp of [undefined, "bad", "2026-06-21T15:15", "2026-06-21T16:47"]) {
    const request = fallback => url => json(url.includes("KBOS")
      ? observation("Rain", { timestamp: stamp && stamp + "Z" }) : fallback);
    assert.equal((await fetchWeather(undefined, request(forecast(0)))).source, "Open-Meteo");
    assert.equal(await fetchWeather(undefined, request(forecast(0, { time: stamp }))), null);
  }
});

test("An aging report stops driving rain before the next poll", async t => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: Date.parse("2026-06-21T16:46Z") });
  const paints = [];
  const stop = watchLiveWeather((...args) => paints.push(args), async () =>
    json(observation("Rain", { timestamp: "2026-06-21T15:16Z" })));
  await flush();
  assert.equal(paints.at(-1)[0].precipitation, "rain");
  t.mock.timers.tick(60000);
  assert.equal(paints.at(-1)[0].precipitation, null);
  assert.equal(paints.at(-1)[1], "Solar time only (weather offline)");
  stop();
});

test("Offline sky paints immediately, retries after ten minutes and stops with the selection", async t => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: Date.parse("2026-06-21T16:46Z") });
  let calls = 0;
  const paints = [];
  const stop = watchLiveWeather((...args) => paints.push(args), async () => {
    if (++calls <= 2) throw new Error("offline");
    return json(observation("Rain"));
  });
  assert.equal(paints[0][0].name, "day");
  await flush();
  assert.equal(calls, 2);
  assert.equal(paints.at(-1)[1], "Solar time only (weather offline)");
  t.mock.timers.tick(9 * 60000);
  assert.notDeepEqual(paints.at(-1)[0].offset, paints[0][0].offset);
  assert.equal(calls, 2);
  t.mock.timers.tick(60000);
  await flush();
  assert.equal(calls, 3);
  assert.equal(paints.at(-1)[0].name, "rain");
  assert.equal(paints.at(-1)[2], "NWS KBOS");
  stop();
  const count = paints.length;
  t.mock.timers.tick(1200000);
  assert.equal(paints.length, count);
  assert.equal(calls, 3);
});

test("Switching away cancels an in-flight request and prevents late updates or fallback", async () => {
  const signals = [];
  let paints = 0;
  const stop = watchLiveWeather(() => paints++, async (url, { signal }) => {
    signals.push(signal);
    return { ok: false };
  });
  stop();
  await flush();
  assert.equal(signals.length, 1);
  assert.ok(signals[0].aborted);
  assert.equal(paints, 1);
});

test("Live daylight and rain share the light, sky and tree vector, then restore static looks", () => {
  assert.equal(lightName("live"), "live");
  const sun = new T.DirectionalLight(), dome = new T.Mesh(), tree = new T.Mesh();
  const trees = new T.Group().add(tree);
  const crown = tree.material.userData.crownSun = new T.Vector3();
  const daylight = dome.material;
  const lighting = createLighting(sun, new T.HemisphereLight(), dome, new T.FogExp2());
  const solar = sunAt("2026-06-21T16:46Z");
  for (const wet of [false, true]) {
    const look = resolveLiveLook(solar, { wet });
    lighting.set("live", false, false, look);
    lighting.aim(5855, -2447);
    lighting.tintTrees(trees);
    const offset = sun.position.clone().sub(sun.target.position);
    assert.ok(offset.distanceTo(new T.Vector3(...solar.offset)) < 1e-8);
    assert.ok(offset.normalize().distanceTo(dome.material.uniforms.towardSun.value) < 1e-8);
    assert.ok(offset.distanceTo(crown) < 1e-8);
    assert.equal(dome.material.uniforms.dusk.value, Number(wet));
    lighting.set("live", true, false, look);
    assert.equal(dome.material, daylight);
    assert.equal(dome.visible, false);
  }
  lighting.set("springAfterRain", false);
  lighting.aim(0, 0);
  assert.deepEqual(sun.position.toArray(), [205, 160, 90]);
  assert.equal(dome.material.uniforms.dusk.value, 0);
  lighting.set("day", false);
  assert.equal(dome.material, daylight);
});

test("Cloud cover follows the highest KBOS layer and bounded Open-Meteo percentages", () => {
  for (const [amount, expected] of [["CLR", 0], ["FEW", 19], ["SCT", 44], ["BKN", 75], ["OVC", 100]]) {
    const weather = parseNWS(observation("Fair", { cloudLayers: [{ amount }, { amount: "CLR" }] }));
    assert.equal(weather.cloudCover, expected);
    assert.equal(resolveLiveLook({ elevation: 25, azimuth: 180 }, weather).cloudBias, expected / 100 - .5);
  }
  for (const [value, expected] of [[-1, 0], [null, 44], [62, 62], [110, 100]]) {
    assert.equal(parseOpenMeteo(forecast(2, { cloud_cover: value })).cloudCover, expected);
  }
  assert.equal(resolveLiveLook(sunAt("2026-06-21T16:46Z"), null).cloudBias, 0);
});

test("Snow showers, rain and dry observations select distinct particles from both sources", () => {
  for (const [kind, summaries, codes] of [
    ["snow", ["Snow Showers", "Light Snow", "Flurries"], [71, 73, 75, 77, 85, 86]],
    ["rain", ["Rain", "Freezing Drizzle", "Showers"], [51, 56, 61, 65, 67, 80, 82, 95]],
    [null, ["Clear", "Fog", "Overcast"], [0, 2, 3, 45, 48]],
  ]) {
    for (const summary of summaries) assert.equal(parseNWS(observation(summary)).precipitation, kind);
    for (const code of codes) assert.equal(parseOpenMeteo(forecast(code)).precipitation, kind);
  }
  const flakes = parseNWS(observation("Cloudy", { presentWeather: [{ weather: "snow" }] }));
  assert.equal(resolveLiveLook(sunAt("2026-12-21T16:43Z"), flakes).precipitation, "snow");
  assert.equal(parseOpenMeteo(forecast(2, { precipitation: .1 })).precipitation, "rain");
});

test("Cloud drift goes downwind, integrates elapsed time and survives observation refresh", () => {
  const west = parseNWS(observation("Partly Cloudy", {
    windSpeed: { value: 18, unitCode: "wmoUnit:km_h-1" }, windDirection: { value: 270 },
  }));
  const north = parseOpenMeteo(forecast(2, { wind_speed_10m: 36, wind_direction_10m: 0 }));
  near(west.wind[0], 5, 1e-8);
  near(north.wind[1], 10, 1e-8);
  assert.deepEqual(parseOpenMeteo(forecast(2, { wind_speed_10m: 36 })).wind, [0, 0]);
  const lighting = createLighting(new T.DirectionalLight(), new T.HemisphereLight(), new T.Mesh(), new T.FogExp2());
  const shift = lighting.windowSky.cloudShift.value;
  for (const weather of [west, north]) {
    const look = resolveLiveLook(sunAt("2026-06-21T16:46Z"), weather);
    lighting.set("live", false, false, look);
    for (let i = 0; i < 60; i++) assert.ok(lighting.drift(look.wind, 1 / 60));
  }
  near(shift.x, 5 / 800, 1e-8);
  near(shift.y, 10 / 800, 1e-8);
  assert.equal(lighting.drift([0, 0], 1), false);
});

test("Only the live dome tracks the opposite lunar bearing and the fog color", () => {
  const dome = new T.Mesh(), fog = new T.FogExp2();
  const lighting = createLighting(new T.DirectionalLight(), new T.HemisphereLight(), dome, fog);
  const look = elevation => resolveLiveLook({ elevation, azimuth: 270 }, { summary: "Fog" });
  assert.equal(look(-6).moon, null);
  let height = 0;
  for (const elevation of [-9, -18, -60]) {
    lighting.set("live", false, false, look(elevation));
    const { towardMoon, horizon, veil } = dome.material.uniforms;
    near(towardMoon.value.length(), 1, 1e-8);
    near(towardMoon.value.z, 0, 1e-8);
    assert.ok(towardMoon.value.x > 0 && towardMoon.value.y > height);
    height = towardMoon.value.y;
    assert.equal(horizon.value, fog.color);
    assert.equal(veil.value, 1);
  }
  lighting.set("live", false, false, resolveLiveLook({ elevation: 25, azimuth: 120 }, null));
  assert.equal(dome.material.uniforms.veil.value, 0);
  lighting.set("golden", false);
  assert.equal(dome.material.uniforms.towardMoon, undefined);
  assert.equal(dome.material.uniforms.veil, undefined);
});

test("Stars fade in below -6 degrees and all six static looks reset live uniforms", () => {
  const at = elevation => resolveLiveLook({ elevation, azimuth: 280 }, { cloudCover: 30 });
  for (const [angle, factor] of [[1, 0], [-6, 0], [-9, .5], [-12, 1], [-30, 1]]) {
    assert.equal(at(angle).nightFactor, factor);
  }
  const dome = new T.Mesh();
  const lighting = createLighting(new T.DirectionalLight(), new T.HemisphereLight(), dome, new T.FogExp2());
  const u = lighting.windowSky;
  const tree = new T.Mesh();
  const trees = new T.Group().add(tree);
  for (const name of ["springAfterRain", "blueHourEmber", "morning", "day", "golden", "rain"]) {
    for (const compact of [false, true]) {
      lighting.set("live", false, compact, at(-16));
      lighting.tintTrees(trees);
      assert.equal(tree.material.color.getHex(), 0x414576);
      assert.equal(u.high.value.getHex(), 0x101634);
      assert.equal(u.nightFactor.value, 1);
      assert.ok(lighting.drift([1, 2], 1));
      const live = dome.material;
      lighting.set(name, false, compact, at(-16));
      assert.notEqual(dome.material, live);
      lighting.tintTrees(trees);
      assert.notEqual(tree.material.color.getHex(), 0x414576);
      assert.equal(lighting.drift([1, 2], 1), false);
      assert.deepEqual(u.cloudShift.value.toArray(), [0, 0]);
      assert.equal(u.cloudBias.value, 0);
      assert.equal(u.nightFactor.value, 0);
    }
  }
});
