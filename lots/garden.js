/* §§4.21(o–p), 5.24.1(c) and Article 23. See GARDEN.md for linked health rules.
 * The current use, legal lot, placement and permits must come from the user.
 */
(() => {
  'use strict';
  const uses = {
    home: 'Homes · §4.31 a–h',
    lodging: 'Lodging house or trailer park',
    transient: 'Tourist house, hotel or motel',
    school: 'Education or religion · §4.33 a–b',
    institution: 'Other institution · §4.33',
    office: 'Office or lab · §4.34',
    store: 'Convenience, merchandise or grocery store',
    craft: 'Craft retail and production shop',
    light: 'Light industry · §4.37',
    other: 'Other use or vacant site',
  };
  const base = 'https://www.cambridgepublichealth.org/';
  function evaluate(x) {
    const hens = x.kind === 'hens';
    if (!hens && x.kind !== 'bees') throw new RangeError('Choose hens or honey bees.');
    const issues = [], verify = [], notes = [];
    const measure = (key, label, allowZero = false) => {
      const v = x[key];
      if (v == null) {verify.push(label); return null;}
      if (!Number.isFinite(v) || v < 0 || (!allowZero && v === 0)) {
        throw new RangeError('Check the value for ' + label + '.');
      }
      return v;
    };
    const count = measure('count', hens ? 'total hens' : 'total hives');
    if (count != null && !Number.isSafeInteger(count)) throw new RangeError('Use a whole number for the lot total.');
    if (!x.use) verify.push('principal use');
    else if (!Object.hasOwn(uses, x.use) || x.use === 'other' || (hens && !['home','school'].includes(x.use))) {
      issues.push('The selected use is outside the accessory list in §4.21(' + (hens ? 'p' : 'o') + ').');
    }
    const gap = measure('gap', 'nearest property line distance', true);
    if (gap != null && gap < 5) {
      if (x.barrier === 'yes') notes.push(hens ? 'Verify opaque screening along each affected boundary.' :
        'Ask Public Health to verify the wall or fence as a flyway barrier.');
      else if (x.barrier === 'no') issues.push('Under 5 ft from a property line without the required barrier.');
      else verify.push(hens ? 'opaque screening' : 'solid wall or fence acting as a flyway barrier');
    }
    if (hens) {
      if (count > 12) issues.push('The absolute lot limit is 12 hens.');
      else if (count > 6) {
        if (x.permission === 'no') issues.push('More than 6 hens requires express approval for this number.');
        else if (x.permission !== 'yes') verify.push('explicit health permit for ' + count + ' hens');
      }
      if (x.front === 'yes') issues.push('The entire enclosure must be outside all front yards.');
      else if (x.front !== 'no') verify.push('front yard location');
      const wetland = measure('wetland', 'wetland distance', true);
      if (wetland != null && wetland < 100) issues.push('Health rules require 100 ft from a wetland.');
      if (x.freestanding !== 'no') {
        if (measure('height', 'coop height') > 8) issues.push('A freestanding coop may reach 8 ft above adjoining mean grade.');
        if (measure('footprint', 'coop footprint') > 50) issues.push('A freestanding coop may cover at most 50 ft² of lot area.');
      }
      if (count != null) {
        notes.push('Health rules require a coop with at least ' + 2*count +
          ' ft² inside and a run with at least ' + 4*count + ' ft² inside.');
        if (x.inside != null && measure('inside', 'interior coop area', true) < 2*count) issues.push('Coop interior too small.');
        if (x.run != null && measure('run', 'interior run area', true) < 4*count) issues.push('Run interior too small.');
      }
    } else {
      if (count > 4) issues.push('Health rules allow at most 4 hives even temporarily.');
      else if (count > 2) {
        if (x.temporary === 'no') issues.push('Ordinary health limit exceeded. Maximum 2 hives per lot.');
        else if (x.temporary !== 'yes') verify.push('temporary exception for up to 20 days');
      }
      if (measure('height', 'hive or apiary height') > 6) issues.push('Hive and apiary height limit is 6 ft above grade or the supporting surface.');
      if (x.freestanding === 'no') {
        if (measure('projected', 'volume beyond the wall', true) > 20) issues.push('Check the 20 ft³ limit beyond the principal wall plane.');
        notes.push('For attached or interior hives confirm projection units with the City. §23.42(a) says “feet in volume.”');
      } else if (measure('volume', 'hive volume') > 20) issues.push('Each freestanding hive may occupy at most 20 ft³.');
      const distance = measure('public', 'nearest public feature distance', true);
      if (distance != null && distance <= 10) notes.push('Maintain a hive warning sign readable from the public way.');
      if (x.shared === 'yes') notes.push('Post a hive warning at the entrance to the shared area.');
      else if (x.shared !== 'no') verify.push('shared porch, balcony or roof location');
    }
    return {issues, verify, notes};
  }

  function mount(container, p = {}) {
    const sheet = document.createElement('details');
    sheet.className = 'cool-sheet garden-sheet';
    const select = (name, title, options) => `<label>${title}<select name="${name}">${Object.entries(options)
      .map(([key, text]) => `<option value="${key}">${text}</option>`).join('')}</select></label>`;
    const flag = (name, title) => select(name, title, {'':'Unsure', no:'No', yes:'Yes'});
    const number = (name, title) => `<label>${title}<input type="number" name="${name}" min="0"
      step="${name === 'count' ? '1' : 'any'}" inputmode="${name === 'count' ? 'numeric' : 'decimal'}"></label>`;
    const pair = (a,b) => `<div class="cool-pair">${a}${b}</div>`;
    sheet.innerHTML = `<summary>Keeping hens or honey bees</summary>
      <p>Check one enclosure or hive at a time. Count all animals or hives on the legal lot.
      Confirm the activity serves a lawful use on that same lot.</p>
      ${select('kind','Plan',{hens:'Hens', bees:'Honey bees'})}
      ${select('use','Principal use on this lot',{'':'Select a use',...uses})}
      <div data-inputs></div>
      <div class="cool-result" role="status" aria-live="polite"></div>
      <p>§5.24.1(c) allows qualifying enclosures and hives in required yards. The specific placement
      rules still apply. ${p.corner ? 'Check front yards along every street.' : ''}</p>
      <p>Check other building, drainage, noise, sanitation and safety rules.
      <a href="https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance"
         target="_blank" rel="noopener">Zoning Articles 4, 5 and 23</a></p>
      <button type="button" data-reset>Reset plan</button>`;
    container.appendChild(sheet);
    const fields = sheet.querySelector('[data-inputs]');
    const result = sheet.querySelector('[role=status]');
    const kind = sheet.querySelector('[name=kind]');
    function render() {
      const hens = kind.value === 'hens';
      fields.innerHTML = `
        <p>${hens ? 'Only hens. No roosters. Provide both an enclosed coop and a run.' :
          'Measure height from grade or the elevated surface. Check flight paths and barriers separately.'}
        A <a target="_blank" rel="noopener" href="${base}${hens ? 'henkeeping' : 'beekeeping'}/">Public Health permit</a> is required.</p>
        ${pair(number('count',hens ? 'Hens on lot' : 'Hives on lot'),number('gap','Nearest lot line (ft)'))}
        <div data-extra>${hens ? flag('permission','Permit expressly covers this count?') :
          flag('temporary','Only for swarm rescue or colony division, for 20 days or less?')}</div>
        <div data-close>${flag('barrier', hens ? 'Solid barrier fully screens the enclosure?' :
          'Solid wall or fence acts as a flyway barrier?')}</div>
        ${select('freestanding',hens ? 'Coop type' : 'Hive type',{yes:'Freestanding',no:'Attached or indoors'})}
        ${hens ? `
          <div data-free>${pair(number('height','Coop height (ft)'), number('footprint','Coop footprint (ft²)'))}</div>
          ${flag('front','Any part of the enclosure in a front yard?')}
          ${number('wetland','Nearest wetland (ft)')}
          <small>Optional interior area checks</small>
          ${pair(number('inside','Coop (ft²)'),number('run','Run (ft²)'))}
        ` : `
          ${number('height','Maximum hive or apiary height (ft)')}
          <div data-free>${number('volume','Hive volume (ft³)')}</div>
          <div data-attached>${number('projected','Volume beyond the wall (ft³)')}</div>
          ${number('public','Nearest public street, park, school grounds, walkway or bikeway (ft)')}
          ${flag('shared','Shared porch, balcony or rooftop?')}
        `}`;
      update();
    }
    function update() {
      const x = {};
      for (const el of sheet.querySelectorAll('[name]')) {
        x[el.name] = el.type !== 'number' ? el.value :
          el.value === '' && !el.validity.badInput ? null : el.valueAsNumber;
      }
      fields.querySelector('[data-close]').hidden = x.gap == null || x.gap >= 5;
      fields.querySelector('[data-extra]').hidden = x.kind === 'hens'
        ? !(x.count > 6 && x.count <= 12) : !(x.count > 2 && x.count <= 4);
      fields.querySelector('[data-free]').hidden = x.freestanding !== 'yes';
      const attached = fields.querySelector('[data-attached]');
      if (attached) attached.hidden = x.freestanding === 'yes';
      result.replaceChildren();
      try {
        const {issues, verify, notes} = evaluate(x);
        const heading = document.createElement('strong');
        heading.textContent = issues.length ? 'Review these limits' : verify.length ? 'More details needed' : 'No conflict in these checks';
        result.append(heading);
        for (const text of [...issues, ...(verify.length ? ['Confirm ' + verify.join(', ') + '.'] : []), ...notes]) {
          const line = document.createElement('div');
          line.textContent = text;
          result.append(line);
        }
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        result.textContent = error.message;
      }
    }
    kind.addEventListener('input', render);
    sheet.addEventListener('input', update);
    sheet.querySelector('[data-reset]').addEventListener('click', () => {
      sheet.querySelector('[name=use]').value = '';
      kind.value = 'hens';
      render();
    });
    render();
  }
  if (typeof window !== 'undefined') window.GardenReview = {mount};
  if (typeof module !== 'undefined') module.exports = {evaluate};
})();
