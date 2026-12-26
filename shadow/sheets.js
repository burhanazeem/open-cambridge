'use strict';
function makeReport() {
  if (!study || days.filter(Boolean).length !== 4 || $('print').disabled) return;
  const sheets = [],
    n = study.pts.length;
  const name = esc(short(cfg.target.name, 47)),
    title = esc(short(cfg.title, 54));
  const date = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format();
  const subject = cfg.target.z
    ? 'Receiver ' + cfg.target.z + ' ft above common grade'
    : 'Ground-level receiver';
  const height = tall(),
    old = model.old[0]?.h;
  const variant =
    cfg.changes.length === 1
      ? (old ? old + ' ft mapped → ' : '') + height + ' ft test'
      : cfg.changes.length + ' edited footprints · ' + height + ' ft maximum';
  const heading = `${variant}  /  ${cfg.cap} ft cap for the lower option`;
  const q = E.bounds(cfg.target.polys),
    all = E.union(q, model.box);
  function img(i, minute, mode, w, h, box = all, factor = 1.24) {
    const c = document.createElement('canvas'),
      v = maps.fit(box, w, h, factor);
    const s = E.sun(model.loc, E.dates[i], minute);
    maps.render(c, w, h, 2.5, v, model, cfg, mode, s, study, days[i], [], true);
    return `<img alt="${labels[i]} ${mode} ${formatTime(minute)}" src="${c.toDataURL('image/png')}">`;
  }
  const add = (type, body) => sheets.push({ type, body });
  const worst = days.reduce((a, b) => (a.lost - a.gain >= b.lost - b.gain ? a : b)),
    idx = days.indexOf(worst);
  const t = worst.peakAt || 720;
  const scenarioText =
    cfg.changes.length === 1 && cfg.changes[0].row
      ? `The test holds the mapped footprint fixed at ${int(E.area(model.add[0].polys))} ft² and changes its maximum height from ${old ? old + ' ft' : 'an unknown height'} to ${height} ft. The second option uses ${Math.min(cfg.cap, height)} ft.`
      : `The proposal changes ${cfg.changes.length} building volumes. The lower option limits each edited volume to ${cfg.cap} ft. Untouched buildings keep their mapped heights.`;
  const demoText =
    'The 95 ft option recovers about 20 minutes of the park’s mean autumn sunlight. It recovers only about 5 minutes in winter. Test moving the upper floors away from the park if winter sunlight is the priority.';
  const resultText = isDemo()
    ? demoText
    : `On ${labels[idx]}, the lower option changes mean sun by ${signed(worst.mean[2] - worst.mean[1])} relative to the proposal. Compare the times of peak shade with the hours people use this space. Test an upper-floor setback where they overlap.`;
  add(
    '01  /  Overview',
    `<h2>Shadow study  /  ${title}</h2>
  <div class="spread summary"><div>${img(idx, t, 'diff', 790, 413)}
  <p class="small">${labels[idx]}, ${formatTime(t)} ${zone(idx)} · Blue marks the modeled project. The green outline marks the study area.</p></div>
  <div><div class="eyebrow">Direct sunlight at ${name}</div>
  <div class="keynum">${signed(worst.mean[1] - worst.mean[0])} on ${labels[idx]}</div>
  <p>${worst.lost > worst.gain ? 'This is the largest mean loss across the four days.' : 'No day shows an average loss of sunlight.'} At ${formatTime(t)}, ${pct(worst.peak / n)} of the sampled area changes from sun to shade. Over the day, ${pct(worst.affected / n)} experiences some new shade.</p>
  <p>${scenarioText}</p>
  <p class="rule">${resultText}</p>
  <p class="small">Hypothetical height test on City GIS geometry. This is a design comparison. It does not describe a filed development or establish zoning compliance.</p></div></div>
  <div class="legend">${legend('diff')}</div>
  ${summaryTable(days, n)}
  <p class="small">Mean hours of direct sun across ${int(n)} points at ${cfg.target.z} ft. ¹ Share with at least five continuous hours of sun, existing → proposed. Values round independently. Peak refers to the first maximum across all daylight samples.</p>`,
  );
  const counts =
    worst.series.find((r) => r[0] === t) ||
    worst.series.reduce((a, b) => (Math.abs(a[0] - t) < Math.abs(b[0] - t) ? a : b));
  const current = cfg.changes.length === 1 && old ? old + ' ft' : 'baseline';
  const planNames = [
    'Existing · ' + current,
    'Proposed · ' + height + ' ft',
    'Lower option · ' + Math.min(cfg.cap, height) + ' ft',
  ];
  add(
    '02  /  Design comparison',
    `<div class="row"><h2>Same hour, three designs</h2><strong>${name}  /  ${labels[idx]}, ${formatTime(counts[0])} ${zone(idx)}</strong></div>
  <p>${worst.peak ? 'Ground shadows at the first peak of new shade on the day with the largest mean sunlight loss.' : 'Ground shadows near noon on the selected comparison day.'} Percentages below measure direct sunlight on the outlined area at ${cfg.target.z} ft. Each map uses the same scale and orientation.</p>
  <div class="triptych">${['old', 'add', 'alt'].map((m, j) => `<div><div class="row"><h3>${planNames[j]}</h3><b>${pct(1 - counts[j + 1] / n)} in sun</b></div>${img(idx, counts[0], m, 500, 375, all, 1.21)}</div>`).join('')}</div>
  <div class="legend"><span><i style="background:#afb5bd"></i>All shade at this time</span><span><i style="background:#203752"></i>Edited footprint</span><span><i style="background:#19694f"></i>Study area</span><span><i style="background:#e3c999"></i>Unknown height</span></div>
  <table><thead><tr><th>Daily sunlight</th><th>Existing</th><th>Proposed</th><th>Lower option</th><th>Recovered vs. proposal</th><th>5 continuous hours · existing / proposed / lower</th></tr></thead>
  <tbody>${days.map((d, i) => `<tr><th>${labels[i]} · ${zone(i)}</th>${d.mean.map((m) => '<td>' + duration(m) + '</td>').join('')}<td>${signed(d.mean[2] - d.mean[1])}</td><td>${d.five.map(pct).join(' / ')}</td></tr>`).join('')}</tbody></table>
  <p class="small">The height cap applies to edited volumes only. The last column gives the share of points reaching five uninterrupted hours of direct sunlight. Results refer to the modeled area, which can include several different uses.</p>`,
  );
  for (let i = 0; i < 4; i++) {
    const d = days[i];
    add(
      '03  /  Shadow plans',
      `<div class="row"><h2>${seasons[i]}  /  ${labels[i]}, 2026</h2><strong>${heading}</strong></div>
      <div class="legend">${legend('diff')}</div>
      <div class="quad">${[540, 720, 900, 1080]
        .map((m, j) => {
          const s = E.sun(model.loc, d.date, m),
            c = d.snaps[j];
          const stats = c
            ? `${s.altitude.toFixed(1)}° high · ${s.azimuth.toFixed(1)}° azimuth  /  ${pct(c[0] / n)} → ${pct(c[1] / n)} shaded · ${pct(c[3] / n)} new`
            : 'After sunset · no direct sun';
          return `<div><div class="row"><b>${formatTime(m)} ${zone(i)}</b><span>${stats}</span></div>${img(i, m, 'diff', 756, 310)}</div>`;
        })
        .join('')}</div>
      <p class="small">Ground plans · Shadow may extend outside the frame. Percentages refer to ${name} at ${cfg.target.z} ft. Azimuth is clockwise from true north. The arrow shows grid north and the yellow dot shows the sun’s bearing.</p>`,
    );
  }
  add(
    '04  /  Daily exposure',
    `<div class="row"><h2>Where sunlight is lost</h2><strong>${name}  /  ${subject}</strong></div>
  <div class="legend">${legend('hours')}</div>
  <div class="quad">${days
    .map(
      (
        d,
        i,
      ) => `<div><div class="row"><b>${labels[i]} · ${zone(i)}</b><span>${pct(d.affected / n)} affected · ${int(d.lost)} min mean loss · ${int(d.worst)} min maximum</span></div>
  ${img(i, 720, 'hours', 756, 310, q, 1.12)}</div>`,
    )
    .join('')}</div>
  <p class="small">Minutes when existing sun turns to shade, shown over the study area. This measure adds all newly shaded intervals, before gains. Mean sun regained in date order is ${days.map((d) => int(d.gain)).join(', ')} minutes. Colors show sample cells clipped to the receiver.</p>`,
  );
  const groups = Math.max(1, Math.ceil(lots.length / 16));
  for (let j = 0; j < groups; j++) {
    const pageSize = Math.ceil(lots.length / groups);
    const chunk = lots.slice(j * pageSize, (j + 1) * pageSize);
    add(
      '05  /  Parcel comparison',
      `<div class="row"><h2>Change on surrounding lots</h2><strong>${lots.length} parcels with changes · ${j + 1} of ${groups}</strong></div>
      <p>Modeled area on ground open in both plans, including the project lot where affected. Estimates use a 10 ft grid and 100 ft² per sample. Each row reports the largest addition and removal separately across 15 daylight snapshots. Peaks can occur at different times.</p>
      ${chunk.length ? `<div class="dense">${lotTable(chunk)}</div>` : '<p>No sampled parcel changed at the mapped times.</p>'}
      <p class="small">² First peak of added shade, or first peak of restored sun if no shade was added. Ties use the earliest date. The study window extends 600 ft beyond each edge of the project bounds. Small strips between samples, changes between snapshots and effects outside the window can be missed.</p>
      <p class="rule">${isDemo() ? 'The 90 Bristol St parcel covers nearly the same ground as Market Street Park. ' : ''}An open space and a parcel can overlap. Keep their results separate. Use the parcel CSV to check individual dates, times and IDs.</p>`,
    );
  }
  if (cfg.changes.length > 1 || !cfg.changes[0].row) {
    for (let offset = 0; offset < cfg.changes.length; offset += 14) {
      add(
        '06  /  Model inputs',
        `<h2>Building volumes</h2><p>${heading} · All heights are total feet above the same horizontal plane. Overlapping volumes form a union.</p>
        <table><thead><tr><th>Volume</th><th>Source</th><th>Footprint</th><th>Existing</th><th>Proposed</th><th>Lower option</th></tr></thead><tbody>${cfg.changes
          .slice(offset, offset + 14)
          .map((o, j) => {
            const a = data.dict.get(o.row);
            return `<tr><th>${offset + j + 1}</th><td>${a ? 'Row ' + a.row + ' · ' + esc(a.id) : 'Drawn'}</td><td>${int(E.area(model.add[offset + j].polys))} ft²</td><td>${a ? (a.h ? a.h + ' ft' : 'Unknown') : 'No added volume'}</td><td>${o.h} ft</td><td>${Math.min(o.h, cfg.cap)} ft</td></tr>`;
          })
          .join(
            '',
          )}</tbody></table><p>Archive the scenario file with these sheets. It stores the source rows and traced corners in State Plane coordinates.</p>`,
      );
    }
  }
  const first = model.old[0];
  add(
    'Technical notes',
    `<h2>Inputs, checks and limits</h2>
    <div class="notes"><div>
      <h3>Place and geometry</h3>
      <p>${title} · ${heading}. ${first ? 'The first edited municipal record is row ' + first.row + ', building ' + esc(first.id) + '.' : ''} Project bounds are ${(model.box.r - model.box.l).toFixed(1)} ft east–west by ${(model.box.t - model.box.b).toFixed(1)} ft north–south.</p>
      <p>${name} · ${subject}. ${cfg.target.join ? 'Open space JOIN_ID ' + cfg.target.join : cfg.target.gid ? 'Parcel ' + esc(cfg.target.gid) : 'User-drawn polygon'}. The outline covers ${int(E.area(cfg.target.polys))} ft² before excluding solid footprints. The calculation samples ${int(n)} exposed points ${study.spacing} ft apart.</p>
      <p>City of Cambridge GIS · NAD83 Massachusetts Mainland, EPSG 2249, US survey feet. Buildings revised Oct 28, 2026. Open space revised Jun 16, 2026. FY2027 assessment parcels revised Sep 29, 2026. Address labels represent parcels.</p>
    </div><div>
      <h3>Sun and shadow</h3>
      <p>Solar origin ${model.loc.lat.toFixed(6)}° N, ${(-model.loc.lon).toFixed(6)}° W. The calculation uses the <a href="https://gml.noaa.gov/grad/solcalc/calcdetails.html">Meeus equations described by NOAA</a>, geometric solar center, no refraction. Grid azimuth subtracts ${model.loc.convergence.toFixed(3)}° convergence. Local time is EDT in March, June and September and EST in December.</p>
      <p>Every two minutes, a ray from each point toward the sun tests all mapped solids that could intersect it. A point is in sun if the solar center is above the horizon and no solid blocks that ray. Maps sweep each wall in the opposite direction. The daily results use the entire daylight period.</p>
      <p>Open ground excludes structures in either layout. New shadow counts only existing sun lost. The difference in mean hours also credits any sunlight regained. These are clear-sky opportunities, independent of cloud cover.</p>
    </div><div>
      <h3>Evidence and uncertainty</h3>
      <p>The model applies the highest mapped point (TOP_GL) to the full building. Within a 1,000 ft margin of the receiver bounds, ${study.missing.length} of ${study.local} footprints have unknown heights and cast no modeled shade. The citywide total is 250 of 18,235.</p>
      <p>${isDemo() ? 'An independent check with full-precision GIS edges and PyEphem matched 44 of 45 daylight counts. One differed by one point. A 2.5 ft grid with one-minute intervals changed the mean sunlight loss by less than half a minute. These checks test the calculation on the same assumed forms.' : 'The baseline uses a common ground plane. Changes in grade or roof profiles may shift shadow edges. This scenario has not been independently surveyed or reviewed.'}</p>
      <p class="mono">BASEMAP_Buildings · SHA-256 of selected members<br>${city.meta.layers.BASEMAP_Buildings.sha256}</p>
    </div><div>
      <h3>Review before project use</h3>
      <p>Obtain surveyed grades, roof forms, equipment and surrounding construction. Check low-angle shadows beyond the municipal coverage. Terrain, vegetation, windows, reflections and façade exposure are outside this model. No inventory of registered solar equipment was supplied.</p>
      <p>Confirm affected public spaces, nearby properties, registered solar systems, district requirements and study times with City staff. Review mitigation where impacts overlap important uses. Five continuous hours is an illustration in the design guide, not a compliance test.</p>
      <p><a href="https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/forms/2025/pbac_checklist_2025.pdf#page=2">Final advisory checklist · §19.47</a> · <a href="https://www.cambridgema.gov/-/media/files/cdd/planning/studies/citywideurbandesign/cudg_final_20250908.pdf#page=28">Citywide Urban Design Guidelines · B.2.9</a> · <a href="https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/specialpermitsadvisory/forms/2025/pbapp_checklist_2025.pdf#page=2">Planning Board permit checklist</a></p>
    </div></div>`,
  );
  $('sheets').innerHTML = sheets
    .map(
      ({ type, body }, i) =>
        `<article class="sheet"><div class="kicker"><span>OPEN CAMBRIDGE  /  SHADOW STUDY</span><span>${title} · Cambridge, MA</span><span>${type}</span></div>${body}<footer><span>Prepared by Open Cambridge · ${esc(date)}</span><strong>Hypothetical design study · Unverified site conditions</strong><span>City GIS · 11 × 17 in · S-${String(i + 1).padStart(2, '0')} / ${sheets.length}</span></footer></article>`,
    )
    .join('');
}
