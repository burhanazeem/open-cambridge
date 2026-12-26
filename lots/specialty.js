/* Site and permit questions for six activity rows. Use permission comes from
 * the surrounding district lookup. See USES.md for the November 2026 source. */
(() => {
  'use strict';
  const kinds = new Map([
    ['4.35.o', 'quick'], ['4.36.b', 'drive'],
    ['4.35.s', 'retail'], ['4.37.n', 'production'],
    ['4.32.l', 'courier'], ['4.37.o', 'delivery']
  ]);

  function evaluate(zone, section, facts = {}) {
    const kind = kinds.get(section);
    if (!kind) return null;
    const notes = [];
    function measure(key, min = 0) {
      const value = facts[key];
      if (value == null) return null;
      if (!Number.isFinite(value) || value < min) {
        throw new RangeError('Use positive floor areas and distances of zero or more.');
      }
      return value;
    }
    if (kind === 'drive') {
      return ['Section 11.31 includes drive-in food service in special permit review. Confirm whether any relocation provision applies to this use.'];
    }
    if (kind === 'quick') {
      if (facts.relocating !== true) {
        return ['The relocation exception concerns an existing business moving within the same zoning district. Confirm the permit requirement above.'];
      }
      const distance = measure('distance');
      const oldArea = measure('oldArea', Number.MIN_VALUE);
      const newArea = measure('newArea', Number.MIN_VALUE);
      if (facts.sameDistrict !== true) {
        notes.push(facts.sameDistrict === false ? 'A move across the district boundary falls outside §11.32.'
          : 'Confirm that both sites are within the same zoning district boundary.');
      }
      if (distance === null) notes.push('Measure from the original site to the proposed site.');
      else if (distance > 500) notes.push('The move exceeds 500 ft.');
      if (oldArea === null || newArea === null) notes.push('Compare the gross floor area of the two premises.');
      else if (newArea > oldArea) notes.push('The new gross floor area is larger.');
      if (!notes.length) {
        notes.push('The entered move fits the same-district, 500 ft and no-growth tests. Verify the §11.32 special permit exception with Inspectional Services, including how the distance is measured.');
      }
      return notes;
    }

    if (kind === 'retail') {
      const equity = facts.equity;
      if (zone === 'BA-1' && equity !== true) {
        notes.push(equity === false ? 'BA-1 requires a qualifying designation even if no other store is nearby.'
          : 'In BA-1 verify a qualifying designation regardless of distance.');
      }
      if (equity === true) {
        notes.push('A maintained qualifying designation can satisfy the BA-1 condition and exempt a store from the 1,800 ft rule. The school and youth buffers still apply.');
      } else {
        const other = measure('other');
        if (other === null) notes.push('Confirm the nearest other cannabis retail store and any 1,800 ft exception.');
        else if (other < 1800) notes.push('Another store is closer than 1,800 ft. Check the maintained designation exception.');
        else if (other === 1800) notes.push('Exactly 1,800 ft. Confirm measurement and boundary treatment.');
        else notes.push('Entered store separation exceeds 1,800 ft.');
      }
    }
    if (kind === 'production' || kind === 'delivery') {
      const area = measure('area', Number.MIN_VALUE);
      notes.push(area === null ? 'Check the 10,000 ft² maximum gross floor area.'
        : area > 10000 ? 'Gross floor area exceeds 10,000 ft².'
          : 'Gross floor area is within the 10,000 ft² cap.');
    }
    if (kind === 'retail' || kind === 'production') {
      let reduction = false;
      for (const [key, label] of [['school', 'School'], ['youth', 'Public youth facility']]) {
        const distance = measure(key);
        if (distance === null) notes.push(label + ' distance needs confirmation.');
        else if (distance === 300) notes.push(label + ' is exactly 300 ft away. Confirm the boundary and measurement.');
        else if (distance < 300) {
          notes.push(label + ' is closer than 300 ft.');
          reduction = true;
        } else notes.push(label + ' distance exceeds 300 ft.');
      }
      if (reduction) {
        notes.push('A reduced distance needs Planning Board special permit approval and a finding of no substantial adverse impact. Verify site factors and any written mitigation conditions.');
      }
    }
    if (kind === 'delivery') notes.push('Also verify the ban on packaging or repackaging at this location.');
    if (kind === 'courier') notes.push('A courier has a separate license and use row. Do not apply the delivery operator’s floor-area test or the retail buffers to this row.');
    if (kind === 'production') notes.push('A production facility requires a Planning Board special permit in an eligible district.');
    if (facts.changed === true) notes.push('A lapse, revocation, new controlling entity or new site can require new permits before occupancy. Check the approval record.');
    return notes;
  }

  const style = `
    .special-use{margin-top:13px;border-top:1px solid #ccd5cd;padding-top:11px;font-size:14px;line-height:1.45;overflow-wrap:anywhere}
    .special-use summary{display:flex;justify-content:space-between;gap:8px;align-items:center;color:#046965;cursor:pointer}
    .special-use summary::after{content:"+";font-size:18px}
    .special-use[open] summary::after{content:"−"}
    .special-use label{display:block;font-size:14px;font-weight:600;margin:9px 0}
    .special-use input,.special-use select{display:block;min-width:0;box-sizing:border-box;width:100%;background:white;
      color:#173747;border:1px solid #849995;padding:8px;margin-top:4px;min-height:42px;border-radius:6px;font:16px system-ui,sans-serif}
    .special-use .su-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:10px}
    .special-use output{display:block;background:white;border-left:3px solid #046965;padding:6px 10px;margin:10px 0}
    .special-use a{color:#046965;text-decoration:underline}
    .special-use [hidden]{display:none}
    @media(max-width:420px){.special-use .su-pair{display:block}}
  `;
  const yn = (key, title) => '<label>' + title + '<select name="' + key +
    '"><option value="">Unsure</option><option value="yes">Yes</option><option value="no">No</option></select></label>';
  const input = (key, title) => '<label>' + title + '<input type="number" step="any" min="0" inputmode="decimal" name="' + key + '"></label>';

  function food(kind) {
    return (kind === 'quick' ? `
      <p>Check the quick-service definition first. Restaurants and kiosks have separate rows.</p>
      ${yn('relocating', 'Moving an existing establishment?')}
      <div data-move hidden>
        ${yn('sameDistrict', 'Both addresses inside the same district boundary?')}
        ${input('distance','Distance from original site (ft)')}
        <div class="su-pair">${input('oldArea','Existing area (ft²)')}${input('newArea','New area (ft²)')}</div>
        <p>Use gross floor area for both sites.</p>
      </div>` : '') + `
      <output></output>
      <p>When a Board of Zoning Appeal permit is required, §11.31 adds findings on traffic, parking, safety, design, neighborhood need and walk-in demand. A specific low-pedestrian-traffic finding can excuse the walk-in test.</p>
      <p>Also check biodegradable materials where feasible, marked waste bins, accessibility and §10.40.</p>` +
      (kind === 'quick' ? '<p>Under §11.33, check the named operator or owner, approved foods and changes requiring a new permit. Verify any separate tenant or formula-business rules.</p>' : '');
  }

  function cannabis(kind) {
    let fields = '';
    if (kind === 'retail') fields += `
      <p>Use the Massachusetts Cannabis Control Commission’s Economic Empowerment designation or Social Equity Program eligibility certification.</p>
      ${yn('equity', 'Has the applicant obtained and maintained either status?')}
      <div data-store>${input('other','Nearest other cannabis retail store (ft)')}</div>`;
    if (kind === 'delivery' || kind === 'production') fields += input('area', 'Gross floor area of establishment (ft²)');
    if (kind === 'retail' || kind === 'production') fields += `
      <p>Check the nearest pre-existing public or private K–12 school and the nearest pre-existing public children’s playground, youth athletic field or youth recreation facility.</p>
      <div class="su-pair">${input('school','School (ft)')}${input('youth','Youth facility (ft)')}</div>`;
    return fields + `
      ${yn('changed', 'New site or controlling entity, or a lapsed or revoked license?')}
      <output></output>
      <p>Confirm district and overlay permission, permanent premises and the site-specific licensed entity. Check state and City requirements separately, including current applicant eligibility.</p>
      <p>Submit the operations and logistics plan to City transportation staff and police before permit applications. Obtain final plan approval before occupancy. Register parking and verify off-street storage for delivery vehicles.</p>` +
      (kind === 'production' ? '<p>Check §§11.805–806 for the measured context map, site and building plans, license materials, public access and other required findings.</p>' : '') +
      '<p><a href="https://www.cambridgema.gov/iwantto/applyforacannabisbusinesspermit" target="_blank" rel="noopener">City permit and licensing steps ↗</a></p>';
  }

  function mount(container, zone, section) {
    container.querySelector('.special-use')?.remove();
    const kind = kinds.get(section);
    if (!kind) return;
    const sheet = document.createElement('details');
    sheet.className = 'special-use';
    const isFood = kind === 'quick' || kind === 'drive';
    const title = kind === 'quick' ? 'Quick-service permits and moves' : kind === 'drive' ?
      'Drive-in permit criteria' : 'Location and license checks';
    sheet.innerHTML = '<style>' + style + '</style><summary>' + title + '</summary>' +
      '<p>Use verified site facts. These checks cannot override a district exclusion or establish approval.</p>' +
      (isFood ? food(kind) : cannabis(kind)) +
      '<p><a href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART11.000SPRE" target="_blank" rel="noopener">' +
      (isFood ? '§11.30 · pp. 193–194' : '§11.800 · pp. 218–222') + ' ↗</a></p>';
    const output = sheet.querySelector('output');
    function update() {
      const facts = {};
      for (const el of sheet.querySelectorAll('[name]')) {
        if (el.type === 'number') facts[el.name] = !el.value && !el.validity.badInput ? null : el.valueAsNumber;
        else facts[el.name] = el.value ? el.value === 'yes' : null;
      }
      if (kind === 'quick') sheet.querySelector('[data-move]').hidden = facts.relocating !== true;
      if (kind === 'retail') sheet.querySelector('[data-store]').hidden = facts.equity === true;
      try {
        output.replaceChildren(...evaluate(zone, section, facts).map(text => {
          const p = document.createElement('p');
          p.textContent = text;
          return p;
        }));
      } catch (err) {
        if (!(err instanceof RangeError)) throw err;
        output.textContent = err.message;
      }
    }
    sheet.addEventListener('input', update);
    update();
    container.appendChild(sheet);
  }

  if (typeof window !== 'undefined') window.SpecialUse = {mount};
  if (typeof module !== 'undefined') module.exports = {evaluate, mount};
})();
