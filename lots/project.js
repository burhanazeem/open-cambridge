/* Current, ordinary proposals. Never grade an existing lot from hypothetical work.
 * District sets and §19.23 thresholds come from site_rules.calculator_rules().
 */
(() => {
  'use strict';
  const uses = {
    residences: 'Homes',
    standard: 'General office',
    retail: 'Retail or consumer service',
    homesOffice: 'Homes + general office',
    homesRetail: 'Homes + retail',
    medical_office: 'Medical office',
    hospital: 'Hospital',
    preschool_daycare: 'Preschool or day care',
    primary_secondary_vocational: 'Primary or secondary school',
  };
  const mixedUses = {homesOffice:'standard', homesRetail:'retail'};
  const nonnegative = x => Number.isFinite(x) && x >= 0;
  const fmt = x => x.toLocaleString('en-US', {maximumFractionDigits: 3});
  const yes = values => values.includes(true) ? true : values.includes(null) ? null : false;
  const bool = value => value === 'yes' ? true : value === 'no' ? false : null;
  const large = 25000;

  function district(p, rules) {
    const overlays = (p.overlays || []).flatMap(t => t.split('/').map(s => s.trim()));
    const inList = list => list.includes(p.zone);
    const corridor = inList(rules.corridors);
    const split = p.zones?.length > 1 || p.flags?.includes('base_coverage_gap');
    const uncertain = !p.zone || !!split;
    const siteStreet = inList(rules.siteStreet);
    const siteAll = inList(rules.siteAll);
    return {
      uncertain, corridor, siteStreet, siteAll,
      special: inList(rules.planning) || overlays.some(o => rules.planningOverlays.includes(o)),
      lower: inList(rules.lowerNonres),
      siteOverride: overlays.some(o => o.includes('Hammond and Gorham')),
      review: siteAll || siteStreet || corridor || ['SD-12','SD-13','SD-14'].includes(p.zone)
              || (p.pud || []).some(o => o.includes('PUD-')),
    };
  }

  // Null means an input, district or decision is missing. The same quantities
  // need to be verified against separate area definitions in the plans.
  function calculate(x, p, rules) {
    const d = district(p, rules);
    const isNew = x.work === 'new', add = x.work === 'add', change = x.work === 'change';
    const construction = isNew || add;
    const a = x.area;
    const mixed = Object.hasOwn(mixedUses, x.use);
    const homes = x.use === 'residences' || mixed;
    if (!construction && !change) throw new RangeError('Select a type of work.');
    if (!Object.hasOwn(uses, x.use)) throw new RangeError('Select a proposed use.');
    if (!nonnegative(a) || a <= 0) throw new RangeError('Enter the floor area of your proposal.');
    if (mixed && !(nonnegative(x.resArea) && x.resArea > 0 && x.resArea < a)) {
      throw new RangeError('Enter housing area above zero and below the total floor area.');
    }
    const residential = mixed ? x.resArea : homes ? a : 0;
    const commercial = a - residential;
    const use = mixed ? mixedUses[x.use] : x.use;
    const numeric = {
      units: homes ? x.units : null, net: homes ? x.net : null, growth: add ? x.growth : null,
      roof: isNew && a >= large ? x.roof : null, active: d.corridor && commercial ? x.active : null,
    };
    for (const n of Object.values(numeric)) {
      if (n != null && !nonnegative(n)) throw new RangeError('Use a number of zero or more in each field.');
    }
    if (numeric.units != null && !Number.isSafeInteger(numeric.units)) {
      throw new RangeError('Enter a whole number of new homes.');
    }
    if (numeric.active > commercial) throw new RangeError('Active Use area cannot exceed nonresidential area.');
    if (numeric.net > residential) throw new RangeError('Dwelling net area cannot exceed residential floor area.');

    const t = rules.traffic[use], h = rules.traffic.residences;
    const activeUnknown = d.corridor && commercial > 0 && numeric.active == null;
    const adjusted = commercial - (numeric.active ?? 0);
    // Single use has inclusive trigger for construction, strict for change.
    // A mix has a strict sum-of-fractions trigger. Avoid rounding the ratio.
    const mixedLimit = (h - residential) * t;
    const table = mixed ? adjusted * h > mixedLimit : change ? a - (numeric.active ?? 0) > t : a - (numeric.active ?? 0) >= t;
    const lower = construction && d.lower && adjusted >= 20000;
    const permit = d.uncertain || !d.review || activeUnknown ? null : table || lower;
    const planningPermit = yes([permit, x.permit === 'board' ? true : x.permit ? false : null]);
    const otherPermit = ['board','other'].includes(x.permit) ? true : x.permit === 'no' ? false : null;

    let site = false;
    if (construction && a >= large) {
      site = d.uncertain || d.siteOverride ? null : d.siteAll ? true : d.siteStreet ? bool(x.near) : false;
    }
    const green = construction && a >= large ? yes([site, permit, otherPermit]) : false;
    const inclusionary = !homes ? false : residential >= 10000 ? true :
      numeric.units == null ? null : numeric.units >= 10;
    const incentive = ['standard','retail','medical_office','hospital'].includes(use) && commercial >= 30000;
    const major = isNew ? true : add ? (numeric.growth == null ? null : numeric.growth >= 50) : false;
    const foundation = bool(x.foundation);
    const flood = yes([green, !!x.basement, !construction || major === false || foundation === false
        ? false : major === true && foundation === true ? true : null]);
    const cool = yes([green, major, !!x.parking]);
    const boardScope = a >= 50000 && (!change || x.exterior);
    const advisory = !boardScope || planningPermit === true ? false :
        d.uncertain || !d.review || planningPermit == null ? null : true;
    return {
      d, residential, commercial, adjusted, homes, mixed, construction, change, isNew,
      threshold:t, housingThreshold:h, activeUnknown, table, lower, permit,
      site, green, cool, flood, advisory,
      publicConsult: d.special && construction && a >= 2000 && planningPermit !== true && advisory !== true,
      staffConsult: site === true || (d.special && ((isNew && commercial > 0 && a < 2000) || (add && a >= 100))),
      inclusionary, incentive,
      affordableArea: inclusionary && numeric.net != null ? numeric.net * 0.2 : null,
      basis: incentive ? commercial - (a < 60000 ? 30000 : 0) : null,
      roofArea: numeric.roof == null ? null : numeric.roof * 0.8,
      // All listed nonresidential examples here except hospitals are §22.35.2(b) uses.
      greenOrBiosolar: !x.municipal && use !== 'hospital' && commercial >= a / 2,
      leed: a >= 50000 ? 'Gold' : 'Silver',
      emissions: a >= 50000 && !homes,
    };
  }

  function messages(x, r) {
    const rows = [];
    const label = b => b === true ? 'Check' : b === false ? 'No size trigger' : 'Confirm';
    const add = (title, detail) => rows.push([title, detail]);
    if (r.d.uncertain) add('Confirm zoning boundaries', 'A missing or split district can change project review and design requirements.');
    if (r.homes) {
      let note = 'At least 10 new units or 10,000 ft² of new housing meets the size test.';
      if (r.inclusionary === null) note += ' Enter the number of new homes.';
      if (r.inclusionary) note += r.affordableArea === null
        ? ' Check the 20% affordable share of net dwelling area.'
        : ' Allow at least ' + fmt(r.affordableArea) + ' ft² of affordable net dwelling area. Check family-sized units and distribution.';
      add(label(r.inclusionary) + ' · Inclusionary housing', note + ' Art. 2 and §11.203.');
    }
    if (r.incentive) add('Check · Housing contribution',
      'If all proposed nonresidential space qualifies, ' + fmt(r.basis) + ' ft² enters the payment calculation. ' +
      'Check use changes, exclusions and the applicable rate under §11.202.');
    let review = 'The Table 1 threshold is ' + (r.change ? 'over ' : 'at least ') + fmt(r.threshold) + ' ft².';
    if (r.mixed) {
      const first = fmt(r.residential) + ' ÷ ' + fmt(r.housingThreshold);
      const second = (r.activeUnknown ? '?' : fmt(r.adjusted)) + ' ÷ ' + fmt(r.threshold);
      review = 'Housing + nonresidential space gives ' + first + ' + ' + second + '. A sum over 1 triggers review.';
    }
    if (r.d.lower && r.construction) review += ' Separately check 20,000 ft² of new nonresidential space.';
    if (r.activeUnknown) review += ' Confirm excluded Active Uses, including a zero if none.';
    if (r.permit) review += r.table ? ' Check the traffic study.' : ' The lower permit threshold alone does not require a traffic study.';
    if (!r.d.review) review += ' Verify applicability in this district.';
    add(label(r.permit) + ' · Project review', review + ' §§19.22–23.');
    if (r.advisory !== false) add('Check · Planning Board consultation',
      'At 50,000 ft² in applicable districts, check §19.47 if no Planning Board special permit is required.');
    if (r.staffConsult || r.publicConsult || r.d.special) {
      let note = r.publicConsult ? 'Check public consultation from 2,000 ft² before applying for a building permit. ' : '';
      if (r.staffConsult) note += 'Review the proposal with City staff. ';
      add('Development consultation', note + 'Confirm local exceptions, changes to parking and other procedures under §§19.42–46.');
    }
    if (r.site !== false) add(label(r.site) + ' · Building and site plan',
      'Review tree study, façades, access, equipment and open space. In covered residence districts check the 100 ft public street test. §19.51.');
    if (r.change) add('Check the work scope',
      'For exterior or site alterations and substantial rehabilitation, also review §§10.49, 19.51.2(3) and 22.20. This screen assumes a use change alone.');
    if (r.green !== false) add(label(r.green) + ' · Green building',
      'If covered, design for LEED ' + r.leed + ' or an authorized alternative. Check commissioning and a Net Zero Narrative.' +
      (r.emissions ? ' Check embodied emissions reporting.' : '') + ' §§22.23–25.');
    if (r.isNew && x.area >= large) add('Check · Rooftop coverage',
      (r.roofArea == null ? 'Allow 80% of eligible roof area' : 'Allow at least ' + fmt(r.roofArea) + ' ft²') +
      (r.greenOrBiosolar ? ' for green or biosolar roof.' : ' for green roof, biosolar roof or solar systems.') +
      ' Verify affordability exemptions and any special permit. §22.35.');
    const climate = b => b === true ? 'Check plans' : b === false ? 'No trigger entered' : 'More facts needed';
    add('Cool Score · ' + climate(r.cool), 'Check new buildings, additions expanding the footprint by 50% or more, new surface parking and Green Building Projects. §§5.22.5, 22.92.');
    add('Flood resilience · ' + climate(r.flood), 'Verify new foundations, the 50% addition test, below-grade exemptions and Green Building Projects. FEMA rules apply separately. §§5.16, 5.25.2, 22.82.');
    return rows;
  }

  function mount(host, p, rules) {
    const d = district(p, rules);
    const number = (id, text) => `<label>${text}<input type="number" name="${id}" min="0" step="${id === 'units' ? 1 : 'any'}" inputmode="${id === 'units' ? 'numeric' : 'decimal'}"></label>`;
    const yesNo = (id, text) => `<label>${text}<select name="${id}"><option value="">Unsure</option><option value="yes">Yes</option><option value="no">No</option></select></label>`;
    const box = (id, text) => `<label class="project-box"><input name="${id}" type="checkbox">${text}</label>`;
    const sheet = document.createElement('details');
    sheet.className = 'cool-sheet project-sheet';
    sheet.innerHTML = `
      <style>
        .project-sheet .project-box {display:flex; align-items:center; gap:10px; min-height:42px}
        .project-sheet .project-box input {width:22px; height:22px; flex:none; accent-color:#046965}
        .project-sheet .project-message {margin:12px 0; padding:12px; background:#f6f5ef; border-radius:6px}
        .project-sheet .project-message strong {display:block; margin-bottom:4px}
      </style>
      <summary>Check a proposed project</summary>
      <p>Try one project in <strong data-zone></strong>. This checks size thresholds only. Confirm that the use is allowed.
      Assume one phase, no previous permits, no special housing pathway and no district exceptions.</p>
      <label>Proposed work<select name="work">
        <option value="new">New building</option><option value="add">Addition</option>
        <option value="change">Change of use only</option>
      </select></label>
      <label>New use<select name="use">${Object.entries(uses).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
      ${number('area', 'New or changed floor area (ft²)')}
      <small>Use gross floor area after exclusions. Confirm each rule’s area definition. Include qualifying adjoining lots.
      For a conversion to homes, assume the old space was nonresidential.</small>
      <div data-row="mixed">${number('resArea', 'Of that area, housing (ft²)')}</div>
      <div data-row="housing" class="cool-pair">${number('units', 'New homes')}${number('net', 'Dwelling net area (ft²)')}</div>
      <div data-row="active">${number('active', 'Excluded Active Uses (ft²)')}<small>§§17.707.1 or 17.807.1. Enter zero if none.</small></div>
      <div data-row="add">${number('growth', 'Building footprint increase (%)')}</div>
      <div data-row="construction">${yesNo('foundation', 'Does the work include a new foundation?')}</div>
      <div data-row="near">${yesNo('near', 'Any part within 100 ft of a public street?')}</div>
      <div data-row="permit"><label>Other required special permit<select name="permit">
        <option value="">Unsure</option><option value="no">None</option>
        <option value="board">Planning Board</option><option value="other">Other board</option>
      </select></label></div>
      <div data-row="change">${box('exterior', 'Changes to exterior or site')}</div>
      <div data-row="roof">
        ${number('roof', 'Eligible roof area (ft²)')}
        <small>Start with plan area. Subtract the exclusions in §22.35.2, including areas steeper than 3 in 12, occupied areas, parking decks and equipment.</small>
        ${box('municipal', 'Municipal building')}
      </div>
      ${box('parking', 'New surface parking area')}
      ${box('basement', 'Claiming a below-grade floor area exemption based on flood protection')}
      <button type="button" data-clear>Reset project</button>
      <div data-result aria-live="polite" aria-atomic="true"></div>
      <p>Verify prior work and approvals, mixed uses, exemptions, special districts and all other permit conditions
      with the City. A result below a threshold covers only the specific rule shown.</p>`;
    sheet.querySelector('[data-zone]').textContent = p.zones?.join(' / ') || p.zone || 'this district';
    host.appendChild(sheet);
    const controls = Array.from(sheet.querySelectorAll('[name]'));
    const result = sheet.querySelector('[data-result]');
    function update() {
      const x = Object.fromEntries(controls.map(el => {
        const value = el.type === 'checkbox' ? el.checked : el.type !== 'number' ? el.value :
          el.value === '' && !el.validity.badInput ? null : el.valueAsNumber;
        return [el.name, value];
      }));
      const construct = x.work !== 'change', mixed = Object.hasOwn(mixedUses, x.use);
      const display = {
        mixed, housing:mixed || x.use === 'residences', construction:construct, add:x.work === 'add',
        change:!construct, active:d.corridor && x.use !== 'residences', near:construct && d.siteStreet && x.area >= large,
        roof:x.work === 'new' && x.area >= large, permit:x.area >= large || d.special,
      };
      for (const row of sheet.querySelectorAll('[data-row]')) row.hidden = !display[row.dataset.row];
      const value = display.permit ? x : {...x, permit:'no'};
      result.replaceChildren();
      try {
        const score = calculate(value, p, rules);
        for (const [title, body] of messages(value, score)) {
          const card = document.createElement('div');
          card.className = 'project-message';
          const heading = document.createElement('strong');
          heading.textContent = title;
          card.append(heading, body);
          result.appendChild(card);
        }
      } catch (e) {
        if (!(e instanceof RangeError)) throw e;
        result.textContent = e.message;
      }
    }
    sheet.querySelector('[data-clear]').addEventListener('click', () => {
      for (const el of controls) {
        if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else if (el.type === 'checkbox') el.checked = false;
        else el.value = '';
      }
      update();
    });
    sheet.addEventListener('input', update);
    sheet.addEventListener('change', update);
    update();
  }

  if (typeof window !== 'undefined') window.SiteReview = {mount};
  if (typeof module !== 'undefined') module.exports = {calculate, messages};
})();
