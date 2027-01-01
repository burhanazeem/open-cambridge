import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { setImmediate as settle } from "node:timers/promises";
import { runInNewContext } from "node:vm";

const script = readFileSync(new URL("../audio/music.js", import.meta.url), "utf8");
const track = { ok: true, arrayBuffer: async () => ({ duration: 120 }) };

// Drive the audio clock and call tick() directly instead of waiting for real timers.
class AudioContext {
  state = "suspended";
  currentTime = 0;
  async resume() { this.state = "running"; }
  async suspend() { this.state = "suspended"; }
  async decodeAudioData(buffer) { return buffer; }
  createGain() {
    return {
      connect() {},
      gain: {
        cancelScheduledValues() {},
        setTargetAtTime(v) { this.value = v; },
        setValueAtTime(v) { this.value = v; },
        linearRampToValueAtTime(v) { this.value = v; },
      },
    };
  }
  createBufferSource() {
    return {
      connect(target) { return target; },
      start(time, offset) { this.offset = offset; },
      stop(time) { this.stopAt = time; },
    };
  }
}

function player(fetch = async () => track, sessionStorage) {
  let Music;
  runInNewContext(script, {
    URL, AbortController, fetch, sessionStorage, setTimeout() {}, clearTimeout() {},
    document: { currentScript: { src: "https://example.test/game/audio/music.js" } },
    window: { AudioContext },
    customElements: { define(name, cls) { Music = cls; } },
    HTMLElement: class {
      getAttribute(name) { return name === "mix" ? this.view || "race" : null; }
      hasAttribute(name) { return name === "paused" && this.onHold; }
    },
  });
  const music = new Music();
  music.render = () => {};
  music.preferences();
  music.pick();
  return music;
}

test("switching tracks fades out the old source and starts the selected one", async () => {
  const music = player();
  music.begin();
  await settle();
  const score = music.score, old = score.current.source;
  score.ctx.currentTime = 12;
  music.choose(music.list[1]);
  await settle();
  assert.equal(score.current.id, music.list[1]);
  assert.equal(score.position(), 0);
  assert.ok(old.stopAt > score.ctx.currentTime);
});

test("a late response cannot replace a newer selection", async () => {
  const slow = Promise.withResolvers();
  let calls = 0;
  const music = player(() => calls++ === 0 ? slow.promise : track);
  music.begin();
  music.choose(music.list[1]);
  await settle();
  const chosen = music.score.current;
  assert.equal(chosen.id, music.list[1]);
  slow.resolve(track);
  await settle();
  assert.equal(music.score.current, chosen);
  assert.equal(chosen.source.stopAt, undefined);
});

test("pausing during loading keeps the context suspended until resume", async () => {
  const pending = Promise.withResolvers(), music = player(() => pending.promise);
  music.begin();
  music.onHold = true;
  music.sync();
  pending.resolve(track);
  await settle();
  assert.equal(music.score.ctx.state, "suspended");
  assert.equal(music.score.active, false);
  music.onHold = false;
  music.sync();
  await settle();
  assert.equal(music.score.ctx.state, "running");
  assert.equal(music.score.current.id, music.list[0]);
});

test("a missing track falls back to the next file without carrying over its playhead", async () => {
  const urls = [];
  const music = player(url => {
    urls.push(url.href);
    return urls.length === 1 ? { ok: false } : track;
  });
  music.offset = 42;
  music.begin();
  await settle();
  assert.deepEqual(urls, [...music.list].slice(0, 2).map(id => `https://example.test/game/audio/${id}.mp3`));
  assert.equal(music.score.current.id, music.list[1]);
  assert.equal(music.score.current.source.offset, 0);
});

test("a failed playlist can be retried when connectivity returns", async () => {
  let online = false;
  const music = player(async () => {
    if (!online) throw new Error("Offline");
    return track;
  });
  music.begin();
  await settle();
  assert.equal(music.score.failed, true);
  online = true;
  music.choose(music.list[0]);
  await settle();
  assert.equal(music.score.failed, false);
  assert.equal(music.score.current.id, music.list[0]);
});

test("prefetch keeps the current track playing, then advances and wraps the playlist", async () => {
  const music = player();
  music.begin();
  await settle();
  const score = music.score;
  for (const id of music.list) {
    const current = score.current;
    assert.equal(current.id, id);
    assert.equal(current.source.loop, true);
    score.ctx.currentTime += 110;
    score.tick();
    await settle();
    assert.equal(score.current, current);
    score.ctx.currentTime += 9;
    score.tick();
    assert.ok(current.source.stopAt <= current.start + 120);
  }
  assert.equal(score.current.id, music.list[0]);
});

test("a rapid vehicle change cannot save the bike playhead over the cruise mix", async () => {
  const saved = new Map();
  const music = player(async () => track, {
    getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value),
  });
  music.view = "ride";
  music.pick();
  music.begin();
  await settle();
  assert.equal(music.score.current.id, "porter");
  music.view = "city";
  music.pick();
  music.score.select(music.list, music.choice);
  music.remember("city");
  music.pick();
  assert.equal(music.choice, "central");
  await settle();
  assert.equal(music.score.current.id, "central");
});

test("a muted session and a paused game do not request a track on startup", async () => {
  const music = player();
  music.muted = true;
  music.begin();
  assert.equal(music.score, undefined);
  music.muted = false;
  music.onHold = true;
  music.sync();
  assert.equal(music.score, undefined);
  music.onHold = false;
  music.sync();
  await settle();
  assert.equal(music.score.current.id, "river");
});

test("each view has a rotating playlist with local music available", () => {
  const music = player();
  const files = new Set();
  for (const name of ["walk", "city", "ride", "race", "history", "morning", "evening"]) {
    music.view = name;
    assert.ok(music.list.length >= 3);
    assert.equal(new Set(music.list).size, music.list.length);
    for (const id of music.list) files.add(id);
  }
  for (const id of files) {
    const mp3 = readFileSync(new URL("../audio/" + id + ".mp3", import.meta.url));
    assert.ok(mp3.length > 0);
  }
});

test("preparing early opens the sound device without playing or downloading", async () => {
  const urls = [], music = player(async url => { urls.push(url.href); return track; });
  music.prepare();
  await settle();
  const { score } = music;
  assert.equal(score.ctx.state, "suspended");
  assert.equal(music.started, undefined);
  assert.deepEqual(urls, []);
  music.offset = 42;
  music.begin();
  await settle();
  assert.equal(music.score, score);
  assert.equal(score.ctx.state, "running");
  assert.equal(score.current.id, music.list[0]);
  assert.equal(score.current.source.offset, 42);
  assert.equal(urls.length, 1);
});

test("a visitor who turned music off never opens the sound device early", () => {
  const music = player();
  music.muted = true;
  music.prepare();
  assert.equal(music.score, undefined);
});
