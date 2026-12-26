/* Cambridge §§22.93–22.94. Editable worksheet, independent of recorded conditions.
 * See SITE.md for the city example, weights, evidence and exclusions.
 */
(() => {
  'use strict';

  // [City worksheet ID, feature, weighted ft² per unit OUTSIDE the 20 ft band]
  // A rows count trees. The other rows measure qualifying area. D1 is a
  // prerequisite, not a point source. D2 has no credit in the street band.
  const features = [
    ['A1', 'Preserved understory · under 10 ft', 0.8 * 150],
    ['A2', 'Preserved understory · over 10 ft', 1.0 * 150],
    ['A3', 'Preserved canopy · under 15 ft', 0.8 * 700],
    ['A4', 'Preserved canopy · 15–25 ft', 1.0 * 700],
    ['A5', 'Preserved canopy · over 25 ft', 1.2 * 700],
    ['A6', 'New or moved understory', 0.6 * 150],
    ['A7', 'New or moved canopy', 490],
    ['B1', 'Lawn · 8″ soil', 0.3],
    ['B2', 'Low planting · 12″ soil', 0.4],
    ['B3', 'High planting · 18″ soil', 0.5],
    ['C1', 'Green façade', 0.1],
    ['C2', 'Living wall', 0.3],
    ['C3', 'Green roof · 4″', 0.3],
    ['C4', 'Short intensive roof · 18″', 0.5],
    ['C5', 'Intensive roof · 24″', 0.6],
    ['D2', 'Paving · SRI 33 or higher', 0.1],
    ['D3', 'Qualifying canopy shade', 0.2],
  ];
  const example = {
    lotArea: 5214, openPercent: 40,
    measures: {A2:[0,2], A3:[2,0], A4:[1,0], A6:[1,3], B1:[1182,227], B2:[0,525], B3:[737,124],
               C1:[150,0], C3:[0,56], D2:[407], D3:[0,34]},
  };

  const positiveOrZero = x => Number.isFinite(x) && x >= 0;
  const inRange = n => positiveOrZero(n) && n <= 100;

  function calculate({lotArea, openPercent, measures = {}, existingScore = null}) {
    if (!positiveOrZero(lotArea) || lotArea === 0 || !inRange(openPercent)) {
      throw new RangeError('Enter a positive lot area and a required open space percentage from 0 to 100.');
    }
    if (existingScore !== null && !positiveOrZero(existingScore)) {
      throw new RangeError('Enter the existing Cool Score for the preservation or rehabilitation option.');
    }
    const target = lotArea * Math.max(20, openPercent) / 100;
    if (!Number.isFinite(target) || target <= 0) throw new RangeError('Check the lot area.');
    let area = 0;
    let supplied = false;
    for (const [id, , factor] of features) {
      const [outside, within] = measures[id] || [];
      const tree = id[0] === 'A';
      for (const value of [outside, within]) {
        if (value == null) continue;
        supplied = true;
        if (!positiveOrZero(value) || (tree && !Number.isSafeInteger(value))) {
          throw new RangeError(tree ? 'Enter whole tree counts of zero or more.' : 'Enter areas of zero or more.');
        }
      }
      area += factor * ((outside ?? 0) + (id === 'D2' ? 0 : 2 * (within ?? 0)));
    }
    const minimum = existingScore === null ? 1 : Math.min(1, existingScore);
    if (!supplied) return {target, area: null, score: null, minimum, meets: null, gap: null};
    const score = area / target;
    if (!Number.isFinite(score)) throw new RangeError('Check the sizes entered.');
    // Compare before display rounding. Allow floating-point noise at equality.
    const meets = score >= minimum || minimum - score <= 16 * Number.EPSILON * minimum;
    return {target, area, score, minimum, meets, gap: meets ? 0 : minimum * target - area};
  }

  // One roof portion at a time, once Green Factor applies to the development.
  function roofCheck({mode, replaced, rise, sri}) {
    if (mode === 'unchanged' || mode === 'solar' || (mode === 'replacement' && inRange(replaced) && replaced <= 50)) {
      return 'No §22.93.1 minimum for this portion.';
    }
    if (mode === 'replacement' && !inRange(replaced)) return 'Enter the percentage of the existing roof replaced.';
    if (mode !== 'new' && mode !== 'replacement') return 'Check each roof portion separately.';
    if (!positiveOrZero(rise)) return 'Enter roof rise per 12 inches of run.';
    if (rise >= 2) return 'No minimum at a slope of 2 in 12 or steeper.';
    if (!positiveOrZero(sri)) return 'Initial SRI of at least 82 required. Enter the product rating.';
    if (sri >= 82) return 'Meets the initial SRI minimum of 82 for this portion.';
    return 'Below the initial SRI minimum of 82. Check any documented historic relief.';
  }

  const citySheet = 'https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/greenbuildings/climateresilience/march2024updates/';
  const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits: 3});
  const styles = `
    .cool-sheet {color:#173747; font:normal 0.94rem/1.45 system-ui,sans-serif; margin-block:12px; overflow-wrap:anywhere}
    .cool-sheet summary {cursor:pointer; padding:12px; color:#046965; background:#f6f5ef; border-radius:8px; font-weight:650}
    .cool-sheet summary:after {content:"+"; float:right; font-size:19px; line-height:1}
    .cool-sheet[open] summary:after {content:"−"}
    .cool-sheet p {margin:10px 0; line-height:1.5; color:inherit}
    .cool-sheet a {text-decoration:underline; color:#046965}
    .cool-sheet .cool-pair {display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; align-items:end}
    .cool-sheet label {display:block; margin-block:8px; font:inherit; color:inherit}
    .cool-sheet input,.cool-sheet select {display:block; box-sizing:border-box; appearance:auto; width:100%; min-width:0;
        padding:7px 4px; height:42px; margin:4px 0; background:white; color:#173747; font:16px system-ui,sans-serif;
        border:1px solid #778c91; border-radius:5px; text-align:start; scroll-margin-top:110px}
    .cool-sheet :focus-visible {outline:3px solid #046965; outline-offset:2px}
    .cool-sheet input:invalid {border-color:#984121}
    .cool-sheet table {display:table; table-layout:fixed; border-collapse:collapse; width:100%; margin-block:12px; font-size:.87rem}
    .cool-sheet tbody tr {border-top:1px solid #d9e0dd}
    .cool-sheet caption {text-align:left; font-size:.95rem; font-weight:650}
    .cool-sheet th,.cool-sheet td {text-transform:none; font:inherit; color:inherit; padding:4px 3px; text-align:left; vertical-align:middle}
    .cool-sheet th:first-child {width:45%; padding-left:0}
    .cool-sheet thead th {font-weight:600; line-height:1.35}
    .cool-sheet small {display:block; font-size:.8rem; color:#38635f}
    .cool-sheet .cool-result {display:block; margin:12px 0; padding:12px; border-inline-start:4px solid #046965; background:#f6f5ef}
    .cool-sheet .cool-live {display:block; padding:10px; border-radius:6px; background:#173747; color:#fff; font-weight:600}
    @media (min-height:450px) {.cool-sheet .cool-live {position:sticky; top:2px; z-index:1}}
    .cool-sheet button {background:#fff; color:#046965; border:1px solid; border-radius:6px; padding:10px; font:inherit; cursor:pointer}
    .cool-sheet [hidden] {display:none}
  `;

  function fields(tree) {
    return `<table><caption>${tree ? 'Trees · count' : 'Other features · square feet'}</caption>
      <thead><tr><th scope="col">Feature</th><th scope="col">Over 20 ft</th><th scope="col">Within 20 ft</th></tr></thead>
      <tbody>${features.filter(([id]) => (id[0] === 'A') === tree).map(([id, label, factor]) => {
        const cell = near => {
          const weight = factor * (near ? 2 : 1);
          const description = [label, tree ? 'tree count' : 'square feet',
            near ? 'within 20 feet of a street' : 'over 20 feet from a street', 'weight ' + fmt(weight)].join(', ');
          if (id === 'D2' && near) return '<td>No credit</td>';
          return `<td><input aria-label="${description}" name="${id}${near ? 'in' : 'out'}" min="0"
                 type="number" inputmode="${tree ? 'numeric' : 'decimal'}" step="${tree ? 1 : 'any'}">
                 <small>× ${fmt(weight)}</small></td>`;
        };
        return `<tr><th scope="row">${label}<small>${id}</small></th>${cell(false)}${cell(true)}</tr>`;
      }).join('')}</tbody></table>`;
  }

  function mount(host, {lotArea = null, openPercent = null} = {}) {
    const num = (key, label) => `<label>${label}<input name="${key}" type="number" min="0" step="any" inputmode="decimal"></label>`;
    host.innerHTML = `
      <style>${styles}</style>
      <details class="cool-sheet">
        <summary>Calculate a Cool Score</summary>
        <p>Confirm the site area and required open space. For different requirements on one site, use total
        required area divided by total lot area as a percentage. The target uses at least 20%.</p>
        <div class="cool-pair"><button type="button" data-example>Try City example</button>
            <button type="button" data-reset>Reset to this lot</button></div>
        <p data-sample hidden>Using the City’s sample site. Reset to return to the selected lot.</p>
        <div class="cool-pair">${num('area', 'Lot area (ft²)')}${num('percent', 'Required open space (%)')}</div>
        <label>Design scenario<select name="scenario">
          <option value="new">Standard · score of 1</option>
          <option value="preserve">Preserve or rehabilitate</option>
        </select></label>
        <div data-preserve hidden>
          No new construction, expansion or footprint increase. A lower score may qualify if it at least matches the existing score.
          ${num('baseline', 'Existing Cool Score')}
        </div>
        <p>Measure from the street, including sidewalks. Count each on-site tree once and each qualifying surface
        once. Blank features count as zero after you enter the first value. Multipliers show weighted square feet.</p>
        <p>Use healthy protected trees and current canopy spread. Ask the City about exactly 10 ft
        for an understory tree. For new trees brought onto the lot, the City recommends at least
        400 ft³ of soil per understory tree and 700 ft³ per canopy tree.</p>
        <div>
          <output class="cool-live" aria-live="polite" aria-atomic="true"></output>
          ${fields(true)}
          <p>Depths are minimums. Exclude movable planters. Use mature plant heights under 2 ft for B2 and C4,
          above 2 ft for B3 and C5. Limit façade area to the smaller of support area and expected cover after 10 years.</p>
          <p>Count D3 directly under a shade structure with at least half the perimeter open to air.
          Article 2 gives an upper-surface SRI minimum of 0.82 except for solar-covered portions.
          <a href="${citySheet}2024mar_cool_score_guidelines.pdf" target="_blank" rel="noopener">City guide (PDF)</a></p>
          ${fields(false)}
        </div>
        <div class="cool-result" data-result-detail></div>
        <button type="button" data-reset>Reset to this lot</button>
        <p>For covered projects, check the roof separately. A high Solar Reflectance Index (SRI) adds no points.</p>
        <label>Roof portion under §22.93.1<select name="roof">
          <option value="">Choose a portion</option>
          <option value="new">New roof</option>
          <option value="replacement">Roof replacement</option>
          <option value="solar">Solar or green roof area</option>
          <option value="unchanged">Unchanged roof</option>
        </select></label>
        <div data-replace hidden>${num('replaced', 'Existing roof replaced (%)')}</div>
        <div class="cool-pair" data-sri hidden>${num('rise', 'Rise per 12 in')}${num('sri', 'Initial SRI')}</div>
        <output class="cool-result" aria-live="polite" aria-atomic="true"></output>
        <p>This estimate does not verify the site plan, permits, historic relief or separate green roof obligations.
        See <a href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART22.000SUDEDE_22.90GRFAST"
        target="_blank" rel="noopener">§22.90</a> and the <a href="${citySheet}2024mar_coolscoresheetexample.pdf" target="_blank"
        rel="noopener">City’s example (PDF)</a>.</p>
      </details>`;

    const sheet = host.querySelector('.cool-sheet');
    const controls = Object.fromEntries(Array.from(sheet.querySelectorAll('[name]'), x => [x.name, x]));
    const [result, roof] = sheet.querySelectorAll('output');
    const details = sheet.querySelector('[data-result-detail]');
    const sample = sheet.querySelector('[data-sample]');
    const value = id => {
      const el = controls[id];
      return !el || (el.value === '' && !el.validity.badInput) ? null : el.valueAsNumber;
    };
    function update() {
      const preserve = controls.scenario.value === 'preserve';
      sheet.querySelector('[data-preserve]').hidden = !preserve;
      const prefix = sample.hidden ? '' : 'Example · ';
      try {
        const measures = Object.fromEntries(features.map(([id]) => [id, [value(id+'out'), value(id+'in')]]));
        const res = calculate({
          lotArea: value('area'), openPercent: value('percent'), measures,
          existingScore: preserve ? (value('baseline') ?? NaN) : null,
        });
        const target = 'Cool Target ≈ ' + fmt(res.target) + ' ft².';
        if (res.score === null) {
          result.textContent = prefix + target + ' Enter a feature to see your score.';
          details.textContent = result.textContent;
        } else {
          const delta = res.gap > 0 && res.gap < 0.001 ? 'under 0.001' : fmt(res.gap);
          const comparison = res.meets ? 'Meets the score threshold.' : 'Short by ' + delta + ' weighted ft².';
          const display = !res.meets && fmt(res.score) === fmt(res.minimum)
            ? '< ' + res.minimum : '≈ ' + fmt(res.score);
          result.textContent = prefix + 'Cool Score ' + display + '. ' + comparison;
          details.textContent = result.textContent + ` Minimum ${res.minimum}. Weighted area ≈ ${fmt(res.area)} ft². ` +
            target + ' Uses unrounded values.';
        }
      } catch (err) {
        result.textContent = details.textContent = err.message;
      }
      const mode = controls.roof.value;
      const replaced = value('replaced');
      sheet.querySelector('[data-replace]').hidden = mode !== 'replacement';
      sheet.querySelector('[data-sri]').hidden = mode !== 'new' && !(mode === 'replacement' && inRange(replaced) && replaced > 50);
      roof.textContent = roofCheck({mode, replaced, rise: value('rise'), sri: value('sri')});
    }
    function reset(useExample = false) {
      for (const el of Object.values(controls)) el.value = '';
      sample.hidden = !useExample;
      controls.scenario.value = 'new';
      controls.area.value = useExample ? example.lotArea : lotArea ?? '';
      controls.percent.value = useExample ? example.openPercent : openPercent ?? '';
      if (useExample) {
        for (const [id, [outside, within]] of Object.entries(example.measures)) {
          controls[id+'out'].value = outside;
          if (within !== undefined) controls[id+'in'].value = within;
        }
      }
      update();
    }
    for (const button of sheet.querySelectorAll('[data-reset]')) button.addEventListener('click', () => reset());
    sheet.querySelector('[data-example]').addEventListener('click', () => reset(true));
    sheet.addEventListener('input', update);
    sheet.addEventListener('change', update);
    reset();
  }
  if (typeof window !== 'undefined') window.CoolScore = {mount};
  if (typeof module !== 'undefined') module.exports = {calculate, roofCheck, example};
})();
