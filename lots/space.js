/* Cambridge §§5.22 and 5.40. Inputs describe a proposed plan, separate
 * from the map. See DIMENSIONS.md for assumptions and ordinance pages. */
(() => {
  'use strict';
  const labels = {
    total:'All open space', private:'Private standard', permeable:'Permeable',
    public:'Public', beneficial:'Publicly beneficial', green:'Green Area',
    accessible:'Open to the public', landscape:'Green St landscaping', reserved:'Private or beneficial',
  };
  const locations = {
    grade:'At grade', shared:'Shared deck or roof', unit:'Unit balcony or deck', patio:'Unit patio partly below grade',
  };
  const bb = z => z === 'BB-1' || z === 'BB-2';
  const corridor = z => /^(CAM-(6|10|12)|MAS-(6|12|12A|18))$/.test(z);
  const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits:2});
  const areaText = n => (n > 0 && n < .01 ? 'under 0.01' : fmt(n)) + ' ft²';
  const valid = x => Number.isFinite(x) && x >= 0;
  const positive = x => valid(x) && x > 0;
  const whole = x => positive(x) && Number.isSafeInteger(x);
  const more = (x,y) => x - y > Number.EPSILON * Math.max(Math.abs(x), Math.abs(y)) * 8;

  // Each input describes one non-overlapping piece, or several identical
  // spaces. Check minima on each one, then apply the count.
  function qualify(p) {
    const {place = 'grade', count = 1, area, width, length, slope, shade = 0, limited = 0} = p;
    const ground = place === 'grade';
    const types = [], notes = [];
    if (!Object.hasOwn(locations, place) || !whole(count) || !positive(area) || !positive(count*area))
      throw new RangeError('Enter a positive area per space and a whole number of spaces.');
    if (!valid(shade) || shade > area) throw new RangeError('Check the canopy area per space.');
    if (p.private && p.surface === 'walk') notes.push('Walks do not qualify as private space.');
    else if (p.private) {
      const side = ground ? 15 : place === 'shared' ? 6 : 3;
      const minimum = ground ? 0 : place === 'shared' ? 72 : 20;
      if (!positive(width) || !positive(length) || !valid(slope))
        throw new RangeError('Enter both dimensions and the slope. Use 0 for level ground.');
      if (more(area, width * length)) throw new RangeError('Area exceeds width × length. Check the dimensions.');
      if (width < side || length < side || area < minimum || slope > 10)
        notes.push('Private space needs both dimensions ≥ ' + side + ' ft' +
          (minimum ? ', area ≥ ' + minimum + ' ft²' : '') + ' and slope ≤ 10%.');
      else types.push('private');
    }
    if (!ground && (p.public || p.beneficial || p.green || p.surface || p.landscape))
      throw new RangeError('Keep ground-level claims separate from balconies, roofs and lower patios.');
    if (p.public) types.push('public');
    if (p.beneficial) types.push('beneficial');
    if (p.surface === 'listed') types.push('permeable');
    else if (p.surface === 'walk') {
      if (!positive(p.walkWidth) || !positive(p.stripWidth))
        throw new RangeError('Enter both the walkway width and the width of the containing area.');
      if (p.walkWidth <= Math.min(5, p.stripWidth/2)) types.push('permeable');
      else notes.push('This walk exceeds 5 ft or half the containing width.');
    } else if (p.surface) throw new RangeError('Check the claimed permeable surface.');
    if (p.green) {
      if (!valid(p.depth) || !valid(limited) || limited > area)
        throw new RangeError('Check material depth and the limited cover within this area.');
      if (p.depth >= 3) types.push('green');
      else notes.push('Green Area needs at least 3 ft of qualifying material.');
    }
    if (!types.length && !p.landscape && !notes.length) notes.push('Choose a qualifying type to count this area.');
    return {area:count*area, shade:count*shade, limited:count*(p.surface === 'walk' ? area : limited),
            ground, types, notes, shallow:p.green && p.depth < 3,
            accessible:!!p.accessible, landscape:!!p.landscape};
  }

  function targets({lotArea, openPercent, zone, stories, totalFloor, residentialFloor, band}) {
    if (!positive(lotArea)) throw new RangeError('Enter the lot area in square feet.');
    if (corridor(zone)) {
      if (!whole(stories)) throw new RangeError('Enter the largest number of stories above grade on the lot.');
      if (zone.endsWith('-6') && stories > 6)
        throw new RangeError('The six-story row does not cover taller buildings. Check the approved plan.');
      openPercent = stories >= (zone.startsWith('CAM') ? 7 : 9) ? 15 : 0;
    }
    if (!valid(openPercent) || openPercent > 100)
      throw new RangeError('Confirm the required open space percentage, from 0 to 100.');
    if (zone === 'C-1' && openPercent !== 30) throw new RangeError('Use 30% for the C-1 base test.');
    if (zone === 'C-2A' && ![10,15,30].includes(openPercent))
      throw new RangeError('Check the neighboring districts and choose 10%, 15% or 30% for C-2A.');
    if (bb(zone) && openPercent !== 15) throw new RangeError('Use 15% for the BB-1 or BB-2 base test.');
    const required = {total:lotArea * (openPercent/100)};
    if (zone === 'C-1') required.private = required.permeable = required.total/2;
    if (corridor(zone) && stories >= 9) required.accessible = lotArea * .10;
    if (bb(zone)) {
      if (!positive(totalFloor) || !valid(residentialFloor) || residentialFloor > totalFloor)
        throw new RangeError('Confirm total and qualifying residential floor areas.');
      if (!valid(band) || band > lotArea) throw new RangeError('Enter the Green Street strip area or 0 if none.');
      required.private = required.total * (residentialFloor/totalFloor);
      required.beneficial = required.total - required.private;
      required.reserved = required.total;
      required.landscape = band * .15;
    }
    return required;
  }

  function calculate(plan) {
    const required = targets(plan);
    const pieces = (plan.pieces || []).map(qualify);
    const totals = Object.fromEntries(Object.keys(labels).map(k => [k,0]));
    const warnings = [];
    const shaded = {private:0, public:0, green:0};
    let ground = 0, limited = 0, shallow = false, conflictingAccess = false;
    for (const p of pieces) {
      if (p.ground) ground += p.area;
      if (p.landscape) totals.landscape += p.area;
    }
    const footprint = plan.footprint ?? 0;
    if (!valid(footprint) || footprint > plan.lotArea)
      throw new RangeError('Enter a building footprint between zero and the lot area.');
    const remaining = plan.lotArea - footprint - ground;
    if (more(ground + footprint, plan.lotArea))
      throw new RangeError('Buildings and ground-level pieces exceed the lot. Check for overlap.');
    if ((plan.pieces || []).some(p => p.area > plan.lotArea))
      throw new RangeError('A single area exceeds the lot. Check the area per space.');
    if (totals.landscape && (!bb(plan.zone) || more(totals.landscape, plan.band)))
      throw new RangeError('Landscaping in the Green Street strip exceeds its area.');
    const exclude = bb(plan.zone) && more(totals.landscape, plan.band / 2);
    for (const p of pieces) {
      if (p.landscape && exclude) {
        p.notes.push('Over half the strip is landscaped. Count this only for the strip test.');
        p.types = [];
        continue;
      }
      if (p.shallow && p.types.includes('permeable')) shallow = true;
      if (p.types.includes('private') && (p.types.includes('public') || (p.types.includes('beneficial') && p.accessible)))
        conflictingAccess = true;
      if (p.types.length) totals.total += p.area;
      for (const k of p.types) {
        totals[k] += p.area;
        if (Object.hasOwn(shaded,k)) shaded[k] += p.shade;
      }
      if (p.types.includes('green')) limited += p.limited;
      if (p.types.includes('private') || p.types.includes('beneficial')) totals.reserved += p.area;
      if (p.accessible && (p.types.includes('public') || p.types.includes('beneficial'))) totals.accessible += p.area;
    }
    if (!Number.isFinite(totals.total)) throw new RangeError('Check entered areas and counts.');
    // Leave allocation to the user if a portfolio cap fails. Trimming a
    // shaded piece automatically could remove a second, valid type.
    for (const k of ['private','public']) {
      if (more(shaded[k], totals[k]/2))
        warnings.push(labels[k] + ' has over 50% canopy shade. Adjust which areas you claim.');
    }
    if (more(limited, totals.green/4)) warnings.push('Limited covers exceed 25% of Green Area.');
    if (shaded.green > 0) warnings.push('Check shaded Green Area against 50% of the required Green Area.');
    if (shallow) warnings.push('Confirm whether less than 3 ft of material can receive permeable credit under Article 2.');
    if (conflictingAccess) warnings.push('Verify how the same area can be reserved for occupants and open to the public.');
    const gaps = Object.fromEntries(Object.entries(required).map(([k,n]) =>
      [k, more(n,totals[k]) ? n - totals[k] : 0]));
    const meets = pieces.length && !warnings.length ? !Object.values(gaps).some(Boolean) : null;
    return {required, totals, gaps, pieces, warnings, meets, percent:100*(totals.total/plan.lotArea),
            remaining:plan.footprint == null ? null : Math.max(0,remaining)};
  }

  const styles = `
    .space-sheet {margin-block:14px;color:#173747;font:normal .94rem/1.45 system-ui,sans-serif;overflow-wrap:anywhere}
    .space-sheet summary {padding:12px;cursor:pointer;background:#f6f5ef;color:#046965;border-radius:8px;font-weight:650}
    .space-sheet summary:after {content:"+";float:right;font-size:19px;line-height:1}
    .space-sheet details[open]>summary:after,.space-sheet[open]>summary:after {content:"−"}
    .space-sheet .space-pair {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end}
    .space-sheet label,.space-sheet small {display:block;margin-block:6px}
    .space-sheet small {font-size:.86rem;color:#395263}
    .space-sheet select,.space-sheet input[type=number] {display:block;width:100%;min-width:0;padding:8px 6px;
      font:16px system-ui,sans-serif;color:#173747;background:white;border:1px solid #778c91;border-radius:6px;
      margin:4px 0;box-sizing:border-box;min-height:42px}
    .space-sheet input[type=checkbox] {accent-color:#046965;width:19px;height:19px;margin:4px 7px 4px 0;vertical-align:middle}
    .space-sheet button {background:white;color:#046965;font:inherit;font-weight:600;cursor:pointer;
      margin:8px 6px 4px 0;padding:9px;border-radius:6px;border:1px solid}
    .space-sheet [data-add] {background:#046965;color:white}
    .space-sheet [data-piece] {margin:10px 0;border:1px solid #c5cec9;border-radius:8px;padding:10px}
    .space-sheet [data-piece]>summary {margin:-10px;background:#edf2f6;color:#173747}
    .space-sheet [data-piece][open]>summary {margin-bottom:8px}
    .space-sheet output {display:block;padding:12px;font-variant-numeric:tabular-nums;background:#173747;color:white;
      white-space:pre-line;border-radius:8px;margin-block:12px}
    .space-sheet [data-note] {margin:8px 0;font-weight:600}
    .space-sheet :focus-visible {outline:3px solid #196db8;outline-offset:3px}
    .space-sheet [hidden] {display:none}
    @media print {.space-sheet:not([open]),.space-sheet button {display:none}}
  `;
  const number = (name,label,value='',integer=false) =>
    `<label>${label}<input type="number" min="0" step="${integer ? 1 : 'any'}" name="${name}"
       inputmode="${integer ? 'numeric' : 'decimal'}" value="${value}"></label>`;
  const check = (name,label) => `<label><input type="checkbox" name="${name}">${label}</label>`;
  const pair = (a,b) => '<div class="space-pair">'+a+b+'</div>';

  function fields(zone) {
    return `<summary></summary>
      <label>Location<select name="place">${Object.entries(locations).map(([key,name]) =>
        `<option value="${key}">${name}</option>`).join('')}</select></label>
      ${pair(number('area','Area each (ft²)'),number('count','How many?',1,true))}
      ${check('private','Reserved for occupants · private standard')}
      <div data-if="private">
        <small data-size></small>
        ${pair(number('width','Width (ft)'),number('length','Length (ft)'))}
        ${number('slope','Slope (%) · enter 0 if flat')}
      </div>
      <div data-if="ground">
        <label>Permeable surface<select name="surface">
          <option value="">No claim</option><option value="listed">Planting, stone, chips or unit pavers</option>
          <option value="walk">Other surface on a pedestrian walk</option>
        </select></label>
        <div data-if="walk">${pair(number('walkWidth','Walk width (ft)'),number('stripWidth','Area width (ft)'))}</div>
        ${check('green','Green Area · qualifying planting or natural cover')}
        <div data-if="green">
          <small>Use permeable material that can support plants. Limited cover includes nonmotorized walks and terraces,
          plus loose covers such as stone or chips outside planted mulch beds. A walk using the paving exception
          counts fully toward the limit.</small>
          ${pair(number('depth','Material depth (ft)'),number('limited','Limited cover each (ft²)',0))}
        </div>
        ${check('public','Public · controlled by a public body or permanently protected')}
        ${check('beneficial','Publicly beneficial · available or visible amenity')}
        ${corridor(zone) ? check('accessible','General public can use this during reasonable hours') : ''}
        ${bb(zone) ? check('landscape','Qualifying landscaping in the Green Street strip') : ''}
      </div>
      <div data-if="shade">${number('shade','Under a qualifying canopy, each (ft²)',0)}</div>
      <div data-note></div>
      <button type="button" data-remove>Remove area</button>`;
  }

  function read(scope) {
    const values = {};
    for (const el of scope.querySelectorAll('[name]')) {
      if (el.closest('[data-if][hidden]')) continue;
      values[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'number'
        ? (el.value === '' && !el.validity.badInput ? null : el.valueAsNumber) : el.value;
    }
    return values;
  }

  function readPiece(container, i) {
    const field = k => container.querySelector('[name="'+k+'"]');
    const place = field('place').value;
    const ground = place === 'grade';
    const privateSpace = field('private').checked;
    const show = {ground, private:privateSpace, green:field('green').checked,
      walk:field('surface').value === 'walk',
      shade:privateSpace || (ground && (field('public').checked || field('green').checked))};
    for (const el of container.querySelectorAll('[data-if]')) el.hidden = !show[el.dataset.if];
    container.querySelector('[data-size]').textContent = ground ? 'At least 15 × 15 ft, with slope up to 10%.'
      : place === 'shared' ? 'Shared by all occupants. At least 6 ft each way and 72 ft², with slope up to 10%.'
      : 'Accessible to a separate tenancy. At least 3 ft each way and 20 ft², with slope up to 10%.';
    const p = read(container);
    container.querySelector('summary').textContent = 'Area '+ (i+1) +' · '+locations[place] +
      (positive(p.area) && whole(p.count) ? ' · '+areaText(p.area*p.count) : '');
    return p;
  }

  function mount(host, {lotArea, footprint, openPercent, zone = '', units, stories} = {}) {
    const isBB = bb(zone), isCorridor = corridor(zone);
    const extra = isBB ? `<p>BB-1 and BB-2 reserve 15% for private and publicly beneficial space in proportion to
        floor area. Use only §4.31 a, b, d, e and g in the residential share.</p>
      ${pair(number('totalFloor','Total floor area (ft²)'),number('residentialFloor','Residential share (ft²)'))}
      ${number('band','Lot area within 45 ft of Green Street frontage (ft²) · enter 0 if none')}
      <small>Landscape at least 15% of that strip. Above 50%, exclude all its landscaping from the other tests.
        Check open sky, elevation within 5 ft of street grade and one 3-inch caliper tree per 900 ft² under §4.27.3.</small>`
      : isCorridor ? `<small>Check the proposed story count above grade.
        ${zone.startsWith('CAM') ? 'From 7 stories' : 'From 9 stories'}, allow 15% total.
        From 9 stories, include 10% of the lot for public use under §17.${zone.startsWith('CAM') ? '705' : '805'}.</small>`
      : zone === 'C-1' ? `<small>C-1 requires 30% overall. Half must meet private standards and half must be
          permeable. A single space can meet both. Permitted nonresidential uses still need the private standard.</small>`
      : zone === 'C-2A' ? `<small>C-2A starts at 10%. Check adjoining districts, including across a way.
          C-1 raises the target to 30%, C-2 or C-2B to 15% under §5.40(10).</small>` : '';
    host.innerHTML = `<style>${styles}</style>
      <details class="space-sheet">
        <summary>Check open space</summary>
        <p>Try a plan for a new building or a larger footprint. Check the legal lot, district and any special approvals.</p>
        <div data-site>
          ${pair(number('lotArea','Lot area (ft²)'),isCorridor ? number('stories','Most stories', '', true)
            : number('openPercent','Required (%)'))}
          ${number('footprint','Building footprints (ft²) · optional')}
          <small>Replace mapped areas with your plan. Blank footprints skip the ground balance.</small>
          ${extra}
        </div>
        <p>Enter each distinct area once and select every type it qualifies for. Split partial overlaps.
        Exclude parking and drives. Use identical spaces for a group of balconies.</p>
        <details>
          <summary>Which areas qualify?</summary>
          <p><b>Private.</b> Reserve for occupants of a building with homes. Exclude walks. At grade, measure the
          whole usable space. This sheet checks balconies, decks, usable roofs and lower patios for private credit only.</p>
          <p><b>Permeable.</b> Check materials under §5.22.4(a). A pedestrian walk can use other paving up to
          5 ft wide or half the enclosing width, whichever is less. Confirm underlying Green Area conditions
          before relying on surface credit alone.</p>
          <p><b>Public.</b> Confirm public use and public control or permanent rights acceptable to the City.
          Exclude patios, balconies and rooftops.</p>
          <p><b>Publicly beneficial.</b> Parks, plazas or plantings can qualify by access or visible openness
          to occupants and visitors. Exclude streets, service areas and inaccessible space beneath bridges or decks.</p>
          <p><b>Green Area.</b> Use planted or natural ground with 3 ft of qualifying material.
          Walks, terraces and other limited covers together may occupy up to 25%.</p>
          <p><b>Open sky.</b> Confirm an unobstructed sky for private, public and green space, subject to §5.22 exceptions.
          Count shade only under a qualifying canopy with at least half the perimeter open to air. Ordinary tree shade
          is separate. Private and public each allow up to half their total under canopies.</p>
        </details>
        <div data-list></div>
        <button type="button" data-add>Add an area</button>
        <button type="button" data-reset>Reset to this lot</button>
        <output aria-live="polite" aria-atomic="true"></output>
        <small>Verify access, shape, materials, sky exposure and overlaps on a plan. The Cool Score is separate.
        <a href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART5.000DEST"
          target="_blank" rel="noopener">§§5.22 and 5.40 ↗</a></small>
      </details>`;

    const sheet = host.querySelector('.space-sheet');
    const list = sheet.querySelector('[data-list]');
    const site = sheet.querySelector('[data-site]');
    const add = sheet.querySelector('[data-add]');
    const output = sheet.querySelector('output');
    function update() {
      const rows = Array.from(list.children);
      const pieces = rows.map(readPiece);
      let invalid = false;
      for (const [i,p] of pieces.entries()) {
        const note = rows[i].querySelector('[data-note]');
        try {
          const q = qualify(p);
          note.textContent = q.notes.join(' ');
        } catch (err) {
          invalid = true;
          note.textContent = err.message;
        }
      }
      try {
        const data = {zone, ...read(site)};
        const res = calculate({...data, pieces:invalid ? [] : pieces});
        const lines = [];
        if (invalid) lines.push('Complete each area to see totals.');
        else if (!pieces.length) lines.push('Add an area to test this plan.');
        else {
          lines.push((res.warnings.length ? 'Provisional · ' : '') + fmt(res.percent) + '% of lot · ' + areaText(res.totals.total));
          if (res.required.total === 0) lines.push('No overall minimum in this scenario.');
          else if (res.meets) lines.push('Entered areas cover the listed targets.');
          for (const [i,p] of res.pieces.entries()) {
            const notes = p.notes.slice();
            if (p.types.length) notes.push(p.types.map(k=>labels[k]).join(' · '));
            rows[i].querySelector('[data-note]').textContent = notes.join(' ');
          }
          if (whole(units) && pieces.reduce((n,p) => n + (p.place === 'unit' ? p.count : 0),0) > units)
            lines.push('More balconies than listed homes. Check the proposed count.');
        }
        for (const [key,target] of Object.entries(res.required)) {
          const gap = res.gaps[key];
          lines.push(labels[key] + ' · ' + (res.pieces.length ? fmt(res.totals[key]) + ' / ' : 'need ') +
            areaText(target) + (res.pieces.length && gap ? ' · short ' + areaText(gap) : ''));
        }
        for (const k of ['private','permeable','green','public','beneficial']) {
          if (res.totals[k] && !Object.hasOwn(res.required,k)) lines.push(labels[k]+' · '+areaText(res.totals[k]));
        }
        if (res.remaining != null && !invalid) lines.push('Unassigned ground · '+areaText(res.remaining));
        lines.push(...res.warnings);
        output.textContent = lines.join('\n');
      } catch (err) {
        output.textContent = err.message;
      }
    }
    function reset() {
      list.replaceChildren();
      for (const el of site.querySelectorAll('input')) el.value = '';
      site.querySelector('[name=lotArea]').value = lotArea ?? '';
      site.querySelector('[name=footprint]').value = footprint ?? '';
      if (isCorridor) site.querySelector('[name=stories]').value = whole(stories) ? stories : '';
      else site.querySelector('[name=openPercent]').value = openPercent ?? '';
      update();
    }
    add.addEventListener('click', () => {
      const row = document.createElement('details');
      row.dataset.piece = '';
      row.innerHTML = fields(zone);
      row.open = true;
      list.append(row);
      row.querySelector('[data-remove]').addEventListener('click', () => {
        row.remove();
        update();
        add.focus();
      });
      update();
      row.querySelector('select').focus();
    });
    sheet.querySelector('[data-reset]').addEventListener('click', reset);
    sheet.addEventListener('input', update);
    sheet.addEventListener('change', update);
    reset();
  }

  if (typeof window !== 'undefined') window.OpenSpace = {mount};
  if (typeof module !== 'undefined') module.exports = {calculate, qualify, targets};
})();
