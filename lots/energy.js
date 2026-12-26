/* Cambridge §§22.60–75. Scenario only. No permits or registry records inferred. */
(() => {
  'use strict';
  const today = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York'}).format(new Date());
  function date(s) {
    const d = new Date(s + 'T00:00:00Z');
    if (!Number.isFinite(+d) || d.toISOString().slice(0,10) !== s || s.startsWith('0000'))
      throw new RangeError('Enter a valid calendar date.');
    return s;
  }
  function district(p) {
    if (p.zones?.length > 1 || p.flags?.includes('base_coverage_gap')) return '';
    if (['C-3','C-3A','C-3B'].includes(p.zone)) return 'c3';
    if (p.zone === 'SD-6') return 'sd6';
    if (/^C-[12][AB]?$/.test(p.zone)) return 'res';
    if (/^(O-|BA|BB|IA|IB)/.test(p.zone)) return 'nonres';
    return '';
  }
  const sizeTest = x => !['res','nonres'].includes(x.district) &&
    !['sale','other'].includes(x.purpose) && x.mount !== 'free';
  function evaluate(x) {
    const issues = [], verify = [], notes = [];
    const measure = (key, label, positive = false) => {
      const n = x[key];
      if (n == null) { verify.push(label); return null; }
      if (!Number.isFinite(n) || n < 0 || (positive && !n))
        throw new RangeError('Check the value for ' + label + '.');
      return n;
    };
    if (x.kind === 'solar') {
      const max = measure('base', 'base district height limit', true);
      const low = measure('low', 'lowest sun-exposed height');
      const threshold = max == null ? null : max - 5;
      if (threshold != null) {
        notes.push('§22.63 requires all sun-exposed parts at or above ' + threshold + ' ft.');
        if (low != null && low < threshold) issues.push('The lowest sun-exposed part falls below the registration height.');
      }
      let anniversary = null;
      if (x.permit === 'none') issues.push('A building permit for the system is required.');
      else if (x.permit === 'unknown') verify.push('solar building permit');
      else if (x.issued) {
        const day = x.review ? date(x.review) : null;
        const year = Number(date(x.issued).slice(0,4));
        if (year === 9999) throw new RangeError('Check the permit year.');
        const leap = x.issued.endsWith('-02-29');
        anniversary = String(year + 1).padStart(4,'0') + (leap ? '-03-01' : x.issued.slice(4));
        if (!day) verify.push('review date');
        else if (leap && day === anniversary.slice(0,4) + '-02-28') verify.push('Feb 29 anniversary with the City');
        else {
          if (day < anniversary) issues.push('One year must pass after permit issuance.');
          notes.push('One full year from the permit date' + (leap ? ' by ' : ' on ') + anniversary + '.');
        }
      } else verify.push('permit issue date');
      const heading = issues.length ? 'Outside §22.63 on these facts' :
        verify.length ? 'More details needed' : 'Permit age and height meet §22.63';
      if (issues.length) notes.push('§22.64 gives no protection to a system outside this definition.');
      else if (['special','variance'].includes(x.project)) {
        const board = x.project === 'variance' ? 'The Board of Zoning Appeal' : 'The deciding board';
        notes.push(board + ' must consider impacts on a qualifying registered system, including shadow effects. This does not guarantee sunlight.');
      } else if (x.project === 'neither') notes.push('Neither review trigger in §22.64 applies to this project.');
      else notes.push('For a special permit or variance, the board must consider impacts on registered systems.');
      return {heading, threshold, anniversary, issues, verify, notes};
    }
    if (x.kind !== 'wind') throw new RangeError('Choose solar or wind.');
    const sale = x.purpose === 'sale';
    const prohibited = sale && ['res','c3'].includes(x.district);
    if (['res','nonres'].includes(x.district)) issues.push('§22.73 covers only C-3, C-3A, C-3B and SD-6.');
    else if (!['c3','sd6'].includes(x.district)) verify.push('district of all equipment');
    if (sale || x.purpose === 'other') issues.push('The limited educational use exception does not apply.');
    else if (!['college','dorm','museum'].includes(x.purpose)) verify.push('use and purpose');
    if (x.mount === 'free') issues.push('Only a building-mounted turbine can qualify.');
    else if (x.mount !== 'roof') verify.push('building mounting');
    let setback = null;
    if (sizeTest(x)) {
      const rise = measure('rise', 'turbine height', true);
      const homes = measure('homes', 'residential separation');
      if (rise != null) {
        if (rise > 40) issues.push('The turbine exceeds 40 ft above its supporting building section.');
        setback = rise <= 10 ? 0 : rise;
        if (setback) {
          const gap = measure('gap', 'street and lot line distance');
          if (gap != null && gap < setback) issues.push('The turbine is too close to a street or lot line.');
        }
        notes.push('§22.73.3(3)(b) street and lot line minimum is ' + setback + ' ft.');
      }
      if (homes != null && homes < 200) issues.push('Keep every part at least 200 ft from covered residential structures.');
      if (x.laydown === 'no') issues.push('Laydown clearance is insufficient without a Planning Board waiver.');
      else if (x.laydown !== 'yes') verify.push('laydown clearance');
    }
    let heading;
    if (prohibited) {
      heading = 'Principal commercial sale barred in residence districts';
      notes.push('§22.74.1(8) distinguishes occasional surplus utility credits and sharing between adjacent properties.');
    } else if (sale && x.district !== 'nonres') {
      heading = 'Confirm classification before pursuing a permit';
      notes.push('Principal sales require a nonresidential district and a Planning Board special permit.' +
        (x.district === 'sd6' ? ' SD-6 generally follows Residence C-3 under §17.61.' : ''));
    } else if (issues.length) {
      heading = 'Planning Board special permit route';
      notes.push('Under §22.72 the Board must approve turbine height and placement. No fixed turbine maximum or minimum yard applies here. Accessory equipment must meet district yards unless waived.');
      notes.push('Document site, operation, removal cost, two or more views, shadows, flicker, noise and vibration.');
    } else {
      heading = verify.length ? 'Check the §22.73 exception' : 'Possible as-of-right route under §22.73';
      notes.push('Confirm all §22.74 conditions. Initial building permit term up to two years. Request extensions in writing before expiry and confirm no nuisance or hazard.');
    }
    return {heading, setback, issues, verify, notes};
  }

  function mount(container, p = {}, base = {}) {
    const sheet = document.createElement('details');
    sheet.className = 'cool-sheet energy-sheet';
    const select = (key, text, entries) => `<label>${text}<select name="${key}">${Object.entries(entries)
      .map(([k,v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>`;
    const feet = (key, text) => `<label>${text} (ft)<input type="number" inputmode="decimal"
      name="${key}" min="0" step="any"></label>`;
    sheet.innerHTML = `<summary>Solar panels and wind turbines</summary>
      ${select('kind','Check a system',{solar:'Solar access and registration',wind:'Wind turbine permits'})}
      <div data-solar>
        <p>Check a solar system for space heating, hot water or electricity. Qualifying rooftop elements
        generally have a height exception under §5.23.1(e). The test below concerns access to sunlight.</p>
        <small data-hint></small>
        <div class="cool-pair">${feet('base','Base district limit')}${feet('low','Lowest sun-exposed part')}</div>
        <small>Use the same grade reference for both heights. Confirm the applicable base maximum with the City.</small>
        ${select('permit','Solar building permit',{'':'Check permit dates',none:'No permit issued',unknown:'Unsure'})}
        <div data-dates>
          <label>Permit issue date<input name="issued" type="date"></label>
          <label>Review date<input name="review" type="date"></label>
        </div>
        ${select('project','Nearby project seeks…',{'':'Unsure',special:'Special permit',variance:'Variance',neither:'Neither'})}
      </div>
      <div data-wind hidden>
        ${select('district','Confirm district for turbine and all testing and monitoring equipment',
          {'':'Unsure or split','c3':'C-3, C-3A or C-3B',sd6:'Special District 6',res:'Other residential district',nonres:'Other nonresidential district'})}
        ${select('purpose','Primary purpose',{'':'Unsure',college:'Education · college facility',dorm:'Education · college dormitory',
          museum:'Education · science museum',sale:'Commercial power sales',other:'Other, including home energy'})}
        <small>Education must exclusively further instruction as an accessory to §4.56(c)(4–6), a related
        dormitory under (c)(8), or a museum under (i)(2) dedicated to public science education.</small>
        ${select('mount','Installation',{'':'Unsure',roof:'Mounted on a building',free:'Freestanding'})}
        <div data-size>
          ${feet('rise','Highest tip above supporting building section, blades vertical')}
          <div data-gap>${feet('gap','Nearest public street line or boundary of a lot the institution does not own')}</div>
          ${feet('homes','Closest part to a residential building outside the institution’s ownership and control')}
          <small>Exclude transient accommodations. Enter 200 if you verified no covered building within 200 ft.</small>
          ${select('laydown','Room to lower the turbine clear of city streets and other owners’ lots?',{'':'Unsure',yes:'Yes',no:'No'})}
        </div>
      </div>
      <div class="cool-result" role="status" aria-live="polite"></div>
      <p data-solar>Ask <a href="https://www.cambridgema.gov/inspection/zoning/" target="_blank"
        rel="noopener">Inspectional Services</a> for the public registry. This check does not verify listing or predict shading.</p>
      <p data-wind hidden>§22.74 also regulates attachments, lighting, color, combined noise, security,
        maintenance and removal. Check laydown space and removal surety. The Planning Board may waive those two items by special permit.</p>
      <p><a href="https://library.municode.com/downloadarchive/15643/489147#page=606"
        target="_blank" rel="noopener">§§22.60–75 · pp. 606–612</a></p>
      <button type="button" data-reset>Reset plan</button>`;
    container.append(sheet);
    const find = key => sheet.querySelector('[name=' + key + ']');
    const result = sheet.querySelector('[role=status]');
    const row = p.zones?.length > 1 || p.flags?.includes('base_coverage_gap') ? null : base[p.zone];
    if (row?.height && row.nonres_height) sheet.querySelector('[data-hint]').textContent =
      'Table 5-1 starting points in ' + p.zone + ' are ' + row.height + ' ft for homes and religious uses, ' +
      row.nonres_height + ' ft for other uses. Check exceptions.';
    function update() {
      const x = {};
      for (const el of sheet.querySelectorAll('[name]')) {
        x[el.name] = el.type !== 'number' ? el.value :
          el.value === '' && !el.validity.badInput ? null : el.valueAsNumber;
      }
      for (const name of ['solar','wind']) {
        for (const el of sheet.querySelectorAll('[data-' + name + ']')) el.hidden = x.kind !== name;
      }
      sheet.querySelector('[data-dates]').hidden = x.permit !== '';
      sheet.querySelector('[data-size]').hidden = !sizeTest(x);
      sheet.querySelector('[data-gap]').hidden = x.rise == null || x.rise <= 10;
      result.replaceChildren();
      try {
        const {heading, issues, verify, notes} = evaluate(x);
        const head = document.createElement('strong');
        head.textContent = heading;
        result.append(head);
        for (const line of [...issues, ...(verify.length ? ['Confirm ' + verify.join(', ') + '.'] : []), ...notes]) {
          const div = document.createElement('div');
          div.textContent = line;
          result.append(div);
        }
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        result.textContent = error.message;
      }
    }
    function reset() {
      for (const el of sheet.querySelectorAll('[name]')) el.value = '';
      find('kind').value = 'solar';
      find('review').value = today();
      find('district').value = district(p);
      update();
    }
    sheet.addEventListener('input', update);
    sheet.querySelector('[data-reset]').addEventListener('click', reset);
    reset();
  }
  if (typeof window !== 'undefined') window.EnergyReview = {mount};
  if (typeof module !== 'undefined') module.exports = {evaluate, district};
})();
