/* Cambridge §§4.62–4.67. Mirror use_rules.rental_checks for one paid stay.
 * Validate parity with test_rental.cjs. No parcel record identifies an operator.
 */
(() => {
  'use strict';

  function rentalChecks(f = {}) {
    if (f.principal_transient === true || Number.isFinite(f.hours) && f.hours >= 720) {
      return [{key: 'rental', status: 'info',
        detail: 'Outside this worksheet. Check the rules for longer stays or principal transient accommodations.'}];
    }
    const rows = [];
    const check = (name, conditions) => {
      const issues = conditions.filter(([ok]) => ok === false);
      const unknown = conditions.filter(([ok]) => ok == null);
      const status = issues.length ? 'flag' : unknown.length ? 'review' : 'pass';
      rows.push({key: 'rental-' + name, status,
        detail: [...issues, ...unknown].map(([, text]) => text).join(' ')});
    };
    function number(key, test, integer = true) {
      const value = f[key];
      if (value == null) return null;
      if (!Number.isFinite(value) || value < 0 || (integer && !Number.isSafeInteger(value))) {
        throw new RangeError('Use nonnegative values and whole numbers for units and rooms.');
      }
      return test(value);
    }
    const no = value => value == null ? null : value === false;
    check('duration', [
      [number('hours', n => n >= 10 && n < 720, false), 'Check the 10-hour minimum and stay under 30 consecutive days.'],
      [no(f.hourly), 'Hourly rates are excluded.'],
      [no(f.commercial), 'Exclude commercial meetings and uses.']
    ]);
    const occupied = f.operator_occupied;
    if (occupied === true) {
      check('operator', [
        [f.authorized_operator, 'Confirm ownership or a primary lease with all required written permissions.'],
        [number('occupied_offers', n => n === 1), 'Offer only one operator-occupied unit.']
      ]);
    } else if (occupied === false) {
      check('operator', [
        [f.lives_in_building, 'The operator’s primary home must be in this building.'],
        [f.owns_all_units, 'The operator must own every unit.'],
        [number('building_units', n => n >= 2 && n <= 4), 'Verify two to four units in the building.'],
        [number('adjacent_offers', n => n === 1), 'Offer only one owner-adjacent unit.']
      ]);
    } else check('operator', [[null, 'Identify where the operator lives.']]);

    const away = number('away_days', n => n > 7, false);
    if (occupied === false || away === true) {
      check('rooms', [
        [f.whole_unit, 'This situation requires the whole unit.'],
        [f.one_party, 'Only one party at a time.']
      ]);
    } else if (occupied === true && f.whole_unit === true) {
      if (away === null && f.one_party !== true) {
        check('rooms', [[null, 'Confirm absence. More than seven consecutive days requires one party.']]);
      }
    } else if (occupied === true) {
      const lawful = number('lawful_bedrooms', n => n);
      check('rooms', [
        [no(away), 'Check whether the operator is away over seven consecutive days.'],
        [no(f.whole_unit), 'Confirm the whole unit or separate rooms.'],
        [lawful === null ? null : number('rooms_offered', n => n >= 1 && n <= Math.min(lawful, 3)),
          'Individual rentals are limited to three lawful bedrooms or the legal count, whichever is lower.']
      ]);
    }
    rows.push({key:'rental-records', status:'review',
      detail:'Verify permitted housing, registration and inspection before renting. Renew at five years or on a change of owner or operator. Check notices, insurance, fees and taxes.' +
        (occupied === false ? ' Keep owner-adjacent records for three years.' : '')});
    return rows;
  }

  const choice = (key, label, pairs = [['yes', 'Yes'], ['no', 'No']]) =>
    '<label>' + label + '<select name="' + key + '"><option value="">Unsure</option>' +
      pairs.map(([key, title]) => '<option value="' + key + '">' + title + '</option>').join('') + '</select></label>';
  const field = (key, label, integer = true) => '<label>' + label + '<input name="' + key +
    '" type="number" min="0" ' + (integer ? 'step="1" inputmode="numeric"' : 'step="any" inputmode="decimal"') + '></label>';

  function mount(container, p = {}) {
    const sheet = document.createElement('details');
    sheet.className = 'cool-sheet rental-sheet';
    sheet.innerHTML = `
      <summary>Check a short-term rental</summary>
      <p>Try one paid stay in an existing home. Check both rental types separately if you offer both.</p>
      ${choice('route', 'Which place is being rented?', [
        ['home','My primary home'], ['adjacent','Another unit in my building'], ['transient','Hotel or other transient lodging']
      ])}
      <div data-period>
        <div class="cool-pair">
          ${field('duration', 'Stay length', false)}
          <label>Measure in<select name="period"><option value="days">Days</option><option value="hours">Hours</option></select></label>
        </div>
      </div>
      <div data-stay>
        ${choice('terms', 'How is it rented?', [['normal','Residential, no hourly rate'],['hourly','Hourly rate'],
          ['commercial','Commercial use or meeting'],['both','Hourly and commercial']])}
        <div data-home>
          ${choice('authority', 'Who operates the rental?', [['owner','Owner'],['tenant','Authorized primary tenant'],['other','Other or missing consent']])}
          <small>Primary tenants need written permission from the owner and any applicable condo association.</small>
          <div class="cool-pair">
            ${field('occupied_offers', 'Primary homes offered')}
            ${field('away_days', 'Consecutive days away', false)}
          </div>
        </div>
        <div data-adjacent>
          ${choice('lives_in_building', 'Is your primary home in this building?')}
          ${choice('owns_all_units', 'Do you own all units in this building?')}
          <div class="cool-pair">
            ${field('building_units', 'Units in building')}
            ${field('adjacent_offers', 'Other units offered')}
          </div>
          <small data-hint></small>
        </div>
        <div data-rental>
          ${choice('arrangement', 'What is offered at one time?', [['single','Whole unit for one party'],
            ['multiple','Whole unit for several parties'],['rooms','Individual bedrooms']])}
        </div>
        <div class="cool-pair" data-rooms>
          ${field('lawful_bedrooms', 'Lawful bedrooms')}
          ${field('rooms_offered', 'Bedrooms offered')}
        </div>
      </div>
      <div role="status" aria-live="polite" aria-atomic="true" class="cool-result"></div>
      <button type="button">Reset rental</button>
      <p><a target="_blank" rel="noopener" href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART4.000USRE">§4.60 · pp. 82–85 ↗</a>
      · <a target="_blank" rel="noopener" href="https://www.cambridgema.gov/iwantto/registerashorttermrental">City registration ↗</a></p>`;
    const controls = Object.fromEntries(Array.from(sheet.querySelectorAll('[name]'), el => [el.name, el]));
    const hint = sheet.querySelector('[data-hint]');
    hint.textContent = (Number.isInteger(p.units) && p.units > 0 ? 'The parcel record shows ' + p.units +
      (p.units === 1 ? ' unit. ' : ' units. ') : '') + 'Confirm the count in this building.';
    const panel = sheet.querySelector('[role="status"]');
    const bool = key => controls[key].value ? controls[key].value === 'yes' : null;
    const num = key => controls[key].validity.badInput ? NaN : controls[key].value === '' ? null : controls[key].valueAsNumber;
    const show = (key, visible) => { sheet.querySelector('[data-' + key + ']').hidden = !visible; };
    function update() {
      const route = controls.route.value;
      const home = route === 'home', adjacent = route === 'adjacent', transient = route === 'transient';
      const duration = num('duration');
      const hours = duration === null ? null : duration * (controls.period.value === 'days' ? 24 : 1);
      const terms = controls.terms.value, mode = controls.arrangement.value;
      const rooms = home && mode === 'rooms' && !(num('away_days') > 7);
      show('period', !transient);
      show('stay', !transient && hours < 720);
      show('home', home);
      show('adjacent', adjacent);
      show('rental', home || adjacent);
      show('rooms', rooms);
      if (!route && duration === null) {
        panel.textContent = 'Select a rental type and length of stay to see the checks.';
        return;
      }
      try {
        const rows = rentalChecks({
          principal_transient: transient, hours,
          hourly: terms ? ['hourly','both'].includes(terms) : null,
          commercial: terms ? ['commercial','both'].includes(terms) : null,
          operator_occupied: home ? true : adjacent ? false : null,
          authorized_operator: controls.authority.value ? controls.authority.value !== 'other' : null,
          occupied_offers: num('occupied_offers'), away_days: home ? num('away_days') : null,
          building_units: num('building_units'), adjacent_offers: num('adjacent_offers'),
          lives_in_building: bool('lives_in_building'), owns_all_units: bool('owns_all_units'),
          whole_unit: mode ? mode !== 'rooms' : null, one_party: mode ? mode === 'single' : null,
          lawful_bedrooms: rooms ? num('lawful_bedrooms') : null,
          rooms_offered: rooms ? num('rooms_offered') : null
        });
        const messages = rows.filter(r => r.status !== 'pass');
        const title = document.createElement('strong');
        title.textContent = rows[0].status === 'info' ? 'Check other rules' :
          rows.some(r => r.status === 'flag') ? 'Check the rental limits' :
          messages.length > 1 ? 'More details needed' : 'Check registration and records';
        panel.replaceChildren(title);
        for (const r of messages) {
          const line = document.createElement('p');
          line.textContent = r.detail;
          panel.appendChild(line);
        }
      } catch (err) {
        if (!(err instanceof RangeError)) throw err;
        panel.textContent = err.message;
      }
    }
    sheet.addEventListener('input', update);
    sheet.querySelector('button').onclick = () => {
      for (const control of Object.values(controls)) {
        if (control.tagName === 'SELECT') control.selectedIndex = 0;
        else control.value = '';
      }
      update();
      controls.route.focus();
    };
    update();
    container.replaceChildren(sheet);
  }
  if (typeof module !== 'undefined') module.exports = {rentalChecks, mount};
  if (typeof window !== 'undefined') window.RentalReview = {mount};
})();
