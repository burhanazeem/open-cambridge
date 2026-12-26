/* Every Lot · Article 8. Conditional scenarios only. See EXISTING.md.
 * One generator supplies both the question order and the headless evaluation.
 * No property rights, dates, injuries or permits are inferred from a GIS label.
 */
(() => {
  'use strict';

  const sources = {
    city: 'https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART8.000NO',
    state: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section6',
    changes: 'https://malegislature.gov/Laws/SessionLaws/Acts/2026/Chapter137',
    supplement: 'https://library.municode.com/downloadarchive/15643/489147'
  };
  const scenarios = [
    ['keep', 'Keep the building or use as it is'],
    ['work', 'Alter or add to a building'],
    ['change', 'Change or expand a use'],
    ['casualty', 'Rebuild after fire or other disaster'],
    ['taking', 'Rebuild after a public taking'],
    ['permit', 'Check an earlier permit or application'],
    ['lot', 'Check an older recorded lot']
  ];
  const projects = [
    ['addition', 'An addition'],
    ['second', 'A second-story addition'],
    ['dormer', 'One or more dormers'],
    ['inside', 'Work entirely inside'],
    ['openings', 'Move, enlarge or add windows or doors'],
    ['repair', 'Repair or replace part of a building'],
    ['remove', 'Demolish part or all of a building'],
    ['other', 'Another alteration or enlargement']
  ];
  const binary = [[true, 'Yes'], [false, 'No']];
  const projectType = (key, label, help, choices = binary, required = false) =>
    ({key, label, help, type: 'choice', choices, required});
  const quantity = (key, label, unit, help, min = 0, max = Infinity) =>
    ({key, label, help, type: 'number', unit, min, max});
  const date = (key, label, help, min = null) => ({key, label, help, min, type: 'date'});
  const all = (...values) => values.includes(false) ? false : values.includes(null) ? null : true;
  const any = (...values) => values.includes(true) ? true : values.includes(null) ? null : false;
  const compare = (value, test) => value === null ? null : test(value);
  const format = n => n.toLocaleString('en-US', {maximumFractionDigits: 3});
  const eligibility = state => state === true ? 'possible' : state === false ? 'limit' : 'check';
  const stateDate = '2026-07-01';

  // Compare calendar dates independently of the device's time zone. A missing
  // day at the end of a target month uses its last day as a review marker.
  function validDate(value) {
    if (typeof value !== 'string' || !/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) return false;
    const d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }

  function addMonths(start, months) {
    if (!validDate(start) || !Number.isInteger(months) || months < 0) return null;
    const [y, m, day] = start.split('-').map(Number);
    const end = new Date(Date.UTC(y, m + months, 0));
    if (!Number.isFinite(end.getTime()) || end.getUTCFullYear() > 9999) return null;
    end.setUTCDate(Math.min(day, end.getUTCDate()));
    return end.toISOString().slice(0, 10);
  }
  const displayDate = iso => iso ? new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US',
    {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'}) : 'date needed';

  function districtFamily(parcel) {
    if (parcel.zones && parcel.zones.length !== 1) return 'other';
    const z = parcel.zone;
    if (/^C-(?:1A?|2[AB]?|3[AB]?)$/.test(z)) return 'res';
    if (/^(?:O-(?:1|[23]A?)|BA(?:-[1-4])?|BB(?:-[12])?|I[AB](?:-[12])?)$/.test(z)) return 'business';
    return 'other';
  }

  function* history(add) {
    const lawful = yield projectType('lawful', 'Was this exact condition lawful when the rule changed?',
      'Check approved plans, permits and occupancy records. Verify it existed at the first published Planning Board hearing notice and was lawful when the provision took effect.');
    const neverFixed = yield projectType('neverFixed', 'Has it stayed out of line with that rule ever since?',
      'Choose No if the condition was brought into compliance, even briefly. A different aspect of the property can have a different history.');
    const prior = all(lawful, neverFixed);
    add(eligibility(prior), 'Existing condition', prior === true
      ? 'Keep the documents showing the condition and its extent at the relevant notice date.'
      : neverFixed === false
        ? 'Local §8.21 bars restoring a condition after it was brought into compliance. Check any independent authorization.'
        : 'Find the applicable hearing notice and lawful plans or use records. A permit application or work lawfully begun may also matter under state law.',
    'Article 2 and §§8.11–8.21 · pp. 41, 173');
    return prior;
  }

  function* continuity(add) {
    const intent = yield projectType('abandon', 'Is there evidence the owner meant to stop the use, or removed its equipment?',
      'Count removal of characteristic equipment and furnishings only if they were not replaced with similar items.');
    const pause = yield projectType('pause', 'Was the use interrupted?',
      'Include the longest break, even if the same activity later returned.');
    let duration = pause === false ? true : null;
    if (pause === true) {
      const stopped = yield date('stopped', 'When did the use stop?', 'Use the first day of the interruption.');
      const returned = yield date('returned', 'When did it resume, or when do you plan to resume?',
        'If still unused, enter the date you want to check through.', stopped);
      const local = addMonths(stopped, 24);
      const state = addMonths(stopped, 48);
      if (local && state && returned) {
        const days = (Date.parse(returned) - Date.parse(stopped)) / 86400000;
        duration = days < 30;
        add(days < 30 ? 'possible' : 'check', format(days) + ' days without use',
          'The local two-year mark is ' + displayDate(local) + '. The current state four-year mark is ' +
          displayDate(state) + '. ' + (returned >= state ? 'This interval reaches both marks.'
            : returned >= local ? 'This interval reaches only the local mark.'
              : days >= 30 ? 'The local 30-day abandonment language still matters.' : 'Check the other abandonment facts.'),
          '§8.24 · pp. 176–177');
      }
    }
    add('check', 'Two different rules',
      'Cambridge lists intent, 30 days without use or equipment removal as abandonment triggers and also cites two years of nonuse. Since July 1, 2026, state law refers to abandonment or nonuse for four years or more. Confirm the controlling rule and dates before resuming.',
      'M.G.L. c. 40A §6', 'state');
    return all(compare(intent, x => !x), duration);
  }

  function* rebuild(taking, add) {
    const event = yield date('event', taking ? 'When did the public taking occur?' : 'When did the disaster occur?',
      'Use the date of the event that damaged or destroyed the property' + (taking ? ' or required a move.' : '.'));
    const base = event && event < '2017-04-24' ? '2017-04-24' : event;
    const startBy = addMonths(base, 24);
    const finishBy = addMonths(base, 36);
    const start = yield date('start', 'When did rebuilding start, or when would it start?',
      'The local rule allows 24 months. ' + (startBy ? 'Compare with ' + displayDate(startBy) + '.' : 'Confirm the event date.'), event);
    const finish = yield date('finish', 'When did it finish, or when would it finish?',
      'The local rule allows 36 months. ' + (finishBy ? 'Compare with ' + displayDate(finishBy) + '.' : 'Confirm the event date.'), start || event);
    const timely = all(startBy && compare(start, x => x <= startBy), finishBy && compare(finish, x => x <= finishBy));
    add(eligibility(timely), 'Start and completion',
      (base ? 'Start by ' + displayDate(startBy) + ' and finish by ' + displayDate(finishBy) + '. ' : '') +
      'Measure both from the later of the event and April 24, 2017. ' +
      (timely === false ? 'At least one entered date is later.' : 'Verify dates and what qualifies as commencement.'),
      '§8.23 · p. 176');
    const eventCondition = taking
      ? yield projectType('location', 'Will the work stay on this lot or move to an abutting lot under the same ownership?',
        'Check the taking documents, title and legal boundaries. The taking must have caused the damage, destruction or move.')
      : yield projectType('intentional', 'Did the City find that the owner or someone acting for them caused the disaster intentionally?',
        'Check the City’s determination. A finding of intentional damage excludes this route.');
    const cause = taking ? eventCondition : compare(eventCondition, x => !x);
    const use = yield projectType('formerUse', taking ? 'Will the nonconforming use and structure stay the same size or shrink?'
      : 'Will the property return to its previous use?', 'A change or expansion needs separate review.');
    const size = yield projectType('size', 'Will footprint, volume and gross floor area each stay the same or shrink?',
      'Compare each measure with the original structure before the event. A smaller footprint cannot offset a larger volume.');
    const limits = yield projectType('noWorse', 'Will every nonconformity and every dimensional shortfall stay the same or improve?',
      'Check the previous and proposed drawings, including yards, open space and height.');
    const eligible = all(cause, use, size, limits);
    add(eligibility(eligible), taking ? 'Relocation after a taking' : 'Restoration after damage',
      'Check the cause, site, previous use, all three size measures and every dimensional limit. This exception concerns the special permit. Building permits and other approvals still matter.',
      '§8.23 · p. 176');
    return all(eligible, timely);
  }

  function* permit(add) {
    const type = yield projectType('approval', 'Which approval are you checking?',
      'These time periods concern the effect of a later zoning change. A permit can have its own expiration date.',
      [['building', 'Building permit'], ['special', 'Special permit'], ['site', 'Site plan approval']], true);
    const application = yield date('application', 'When was the application filed?', 'Use the documented filing date for the relevant approval.');
    const notice = yield date('notice', 'When was the first notice of the zoning hearing published?',
      'Find the first published notice for the particular amendment.');
    const issued = yield date('issued', 'When was the approval issued?', 'Leave this unknown if a decision is pending.', application);
    const before = notice && compare(application, x => x < notice);
    add(before === true ? 'possible' : 'check', 'Application and notice',
      (before === null ? 'Check both dates.' : before ? 'The application predates the notice.' : 'The application does not predate the notice.') +
      ' The July 2026 text refers to applications before publication and also mentions permits issued after notice. Check any intervening amendment and earlier law.',
      'M.G.L. c. 40A §6', 'state');
    let last = issued;
    let tolling = false;
    if (type === 'building') {
      last = yield date('last', 'When was the last permit needed for construction issued?',
        'If the building permit was the last one, use that same date.', issued);
      tolling = yield projectType('tolling', 'Was time spent actively pursuing other necessary permits?',
        'The state clock can pause for those periods. Confirm the dates and any overlap.');
    }
    const start = yield date('start', 'When did or will the use or construction begin?',
      'For redevelopment, verify whether substantial site or infrastructure investment qualifies.', issued);
    const continued = yield projectType('continued', 'Will construction continue as promptly and continuously as reasonably possible?',
      'For phases, check prompt progress between phases. Choose Yes for operations with no construction.');
    if (type !== 'site') {
      const local = addMonths(issued, 6);
      const within = local && compare(start, x => x <= local);
      add(eligibility(all(within, continued)), 'Cambridge’s six-month mark',
        (local ? displayDate(local) + ' from the issue date. ' : 'Enter the issue date to calculate this point. ') +
        (within === false ? 'Your start is later. ' : '') + 'Verify continued progress and the state protection below.',
        '§8.25 · p. 177');
    }
    const deadline = addMonths(last, type === 'building' ? 24 : 36);
    const within = deadline && compare(start, x => x <= deadline);
    add('check', type === 'building' ? 'State 24-month comparison' : 'State three-year comparison',
      (deadline ? displayDate(deadline) + '. ' : 'Confirm the relevant issue date. ') +
      (within === false ? 'Your start is later than that marker. ' : '') +
      (type === 'building' ? 'Count from the last necessary permit. ' +
        (tolling === false ? 'This assumes no pause.' : 'Time actively pursuing necessary permits may extend it. No pause has been added.')
        : 'Count from special permit or site plan approval. Check phased work and qualifying site preparation.') +
      (continued === true ? '' : ' Verify any break in construction.'),
      'M.G.L. c. 40A §6', 'state');
    if ([application, issued, start, notice].some(d => d && d < stateDate)) {
      add('check', 'Earlier dates', 'Confirm the law for each step. Earlier state text used issuance before notice and up to 12 months from building permit issuance. This comparison does not apply the 2026 changes retroactively.',
        '2026 Acts c. 137 §§42–46, 135', 'changes');
    }
  }

  function* olderLot(add, p) {
    const common = yield projectType('common', 'Did the owner also own adjoining land at the earlier of recording or endorsement?',
      'Check deeds, the endorsed plan and the recording date. A current assessor parcel cannot establish this.');
    const then = yield projectType('then', 'Did the lot meet the applicable rules at that time?',
      'Check the area, frontage, width, yard and depth rules in effect then.');
    const area = yield quantity('lotArea', 'How large was the legal lot?', 'ft²',
      (Number.isFinite(p.area) ? 'Today’s mapped parcel is about ' + format(Math.round(p.area)) + ' ft². ' : '') +
      'Use the recorded area, including only qualifying land.', 0.01);
    const frontage = yield quantity('lotFront', 'How much frontage did it have?', 'ft',
      'Use qualifying frontage from the plan or survey.');
    const increased = yield projectType('increased', 'Would a later increase in an area, frontage, width, yard or depth rule leave the lot short?',
      'Use the old and new text for the same requirement.');
    const minimum = (a, f) => all(compare(area, n => n >= a), compare(frontage, n => n >= f));
    if (common !== true) {
      add(eligibility(all(compare(common, x => !x), then, increased, minimum(5000, 50))),
        'Separate ownership · 5,000 ft² and 50 ft',
        'Check both thresholds, earlier compliance and separate ownership. The July 2026 text removed the earlier one- or two-family limitation on this test.',
        'M.G.L. c. 40A §6', 'state');
    }
    if (common !== false) {
      const old = yield projectType('oldPlan', 'Was the plan recorded or endorsed by January 1, 1976, with common ownership and compliance then?',
        'Check status on that date, including the group of adjoining lots. The five-year provision is limited to three such lots.');
      const amendment = yield date('amendment', 'When did the stricter rule take effect?', 'Use its effective date, not its hearing date.');
      const base = amendment && amendment < '1976-01-01' ? '1976-01-01' : amendment;
      const until = addMonths(base, 60);
      add(eligibility(all(common, old, increased, minimum(7500, 75))), 'Common ownership · 7,500 ft² and 75 ft',
        (until ? 'Five-year marker ' + displayDate(until) + '. ' : 'Confirm the amendment date. ') +
        'Check the January 1976 facts and three-lot limit. The threshold screen alone cannot show the protection still applies.',
        'M.G.L. c. 40A §6', 'state');
      add(eligibility(all(common, then, minimum(10000, 75))), 'Possible separate-lot treatment',
        'Check every adjoining lot for 10,000 ft², 75 ft of frontage, prior compliance and zoning that allows a single-family home. For a new such home verify at most 1,850 ft² heated, at least three bedrooms and no seasonal or short-term rental use.',
        'M.G.L. c. 40A §6', 'state');
    }
    add('check', 'Also check plan protections',
      'Subdivision approval, a plan endorsed as requiring no approval, notice to the clerk, appeals and recorded waivers can affect the rules that apply. Check the full registry record.',
      'M.G.L. c. 40A §6', 'state');
  }

  function* growth(add, exemptPossible) {
    let exempt = exemptPossible === null ? null : false;
    if (exemptPossible === true) {
      exempt = yield projectType('exempt', 'Does the addition contain a listed residence or religious use?',
        'Check §4.31(a)–(j) or §4.33(a). The exception concerns the percentage limits only.');
      if (exempt === true) {
        add('possible', 'No 10% or 25% growth cap on this route',
          'Verify the actual use of the addition. All other conditions still apply. The separate repair rule has its own 25% test.',
          '§§8.22.1(f), 8.22.2(a, c) · pp. 174–176');
        return {ten: true, quarter: true};
      }
    }
    const results = [];
    for (const [key, unit] of [['area', 'ft²'], ['volume', 'ft³']]) {
      const first = yield quantity(key + 'Base', 'What was the ' + key + ' when it first became nonconforming?', unit,
        'Use the affected structure or use at that time. Find permits and drawings from before any later additions.', 0.001);
      const final = yield quantity(key + 'After', 'What will the total ' + key + ' be after the work?', unit,
        'Include growth since the original date. Use the same measure as before.');
      const known = first !== null && final !== null;
      // Multiply both sides to avoid multiplying by the binary approximation of 1.10.
      const ten = known ? final * 10 <= first * 11 : null;
      const quarter = known ? final * 4 <= first * 5 : null;
      results.push({ten, quarter});
      const percent = known ? 100 * (final - first) / first : null;
      add(known ? (quarter ? 'possible' : 'limit') : 'check',
        (key === 'area' ? 'Area' : 'Volume') + (known ? ' · ' + format(percent) + '% change' : ' · records needed'),
        first === null ? 'Use the size when this first became nonconforming as the baseline.'
          : 'The 10% limit for a qualifying addition gives ' + format(first * 1.1) + ' ' + unit +
          '. The 25% special permit limit gives ' + format(first * 1.25) + ' ' + unit + '. ' +
          (known ? (ten ? 'Within both.' : quarter ? 'Over 10%, within 25%.' : 'Over both.') : 'Check the proposed total.'),
        '§§8.22.1(f), 8.22.2(a, c) · pp. 174–176');
    }
    return {ten: any(exempt, all(...results.map(x => x.ten))),
      quarter: any(exempt, all(...results.map(x => x.quarter)))};
  }

  function* dormer(add) {
    const shape = yield projectType('dormerShape', 'Is each dormer a roofed projection with a window on a sloping roof?',
      'Check the definition in Article 2. A full extra story needs a different review.');
    const wall = yield projectType('face', 'Does every dormer face stay at or behind the wall below it?',
      'Check horizontal projection on each elevation.');
    const ridge = yield projectType('ridge', 'Is every dormer at or below the existing roof ridge?', 'Use the ridge before construction.');
    const edge = yield quantity('gable', 'What is the shortest setback from a gable end?', 'ft',
      'Use the least distance for any dormer. Three feet six inches equals 3.5 ft.');
    const glass = yield quantity('glass', 'What is the smallest clear-window share of a dormer front?', '%',
      'Divide clear window area by that dormer’s primary face area. Check each face separately.', 0, 100);
    const side = yield projectType('windowFree', 'Are all dormer side walls free of windows?', 'Check both sides of every dormer.');
    const eave = yield projectType('eave', 'Does the existing roof eave run continuously below every dormer?',
      'Check for a continuous visual separation along the wall.');
    const allowed = yield projectType('dormerLimits', 'Are height, yards or floor area ratio the only possible increases in dimensional nonconformity?',
      'Check all the Article 5 requirements. Choose Yes if none increase.');
    const setback = compare(edge, n => n >= 3.5);
    const glazing = compare(glass, n => n >= 30);
    add(eligibility(all(setback, glazing)), 'Dormer measurements',
      (edge === null ? 'Measure the gable setback' : format(edge) + ' ft at the nearest gable') + ' against 3.5 ft minimum. ' +
      (glass === null ? 'Measure clear windows' : format(glass) + '% clear windows') + ' against 30% minimum for each face.',
      '§8.22.1(i) · pp. 174–175');
    return all(shape, wall, ridge, setback, glazing, side, eave, allowed);
  }

  function* buildingRoute(add, project, home) {
    const limited = yield projectType('only', 'Is there just one source of the mismatch?',
      'Select a listed condition only if nothing else fails. Otherwise use the project-specific checks.',
      [['lot', 'Lot area or width alone'], ['parking', 'Parking or loading alone'],
       ['multiple', 'Multiple residential buildings alone'], ['check', 'Another issue, more than one or unsure']], true);
    if (limited === 'multiple') {
      add('check', 'Older cross-reference',
        'Section 8.22.1(j) refers to a multiple-building restriction in §5.53. That section is marked deleted. Verify the current rule before relying on this paragraph.',
        '§8.22.1(j) · p. 175 and §5.53 · p. 113');
    }
    if (limited === 'parking' || limited === 'lot') {
      const conforms = yield projectType('limitedWork', limited === 'parking'
        ? 'Does the work comply otherwise and leave every Article 6 element untouched?'
        : 'Does the new work comply, and does the structure meet §5.21.1?',
      limited === 'parking' ? 'No change under Article 6 can be needed or proposed.'
        : 'Check the actual district. Frontage has a separate rule in §5.21.2.');
      if (conforms === true) return [true, limited === 'lot' ? 'a' : 'b'];
    }
    if (project === 'inside') {
      return [yield projectType('interior', 'Will the interior work avoid creating or increasing any Article 5 violation?',
        'This can include structural changes, provided all work is inside.'), 'c'];
    }
    if (project === 'openings') {
      return [yield projectType('facade', 'Does each affected face meet the yard rule or face a street?',
        'Check the actual wall for each door, window, skylight or similar opening.'), 'd'];
    }
    if (project === 'remove') {
      return [yield projectType('demolition', 'Will removal reduce or leave every mismatch unchanged without creating a new one?',
        'Check the remaining building and lot. Permission to demolish does not establish a right to rebuild.'), 'e'];
    }
    if (project === 'repair') {
      const original = yield projectType('original', 'Is every replacement portion within the original footprint, volume and area?',
        'Use the lawfully established porch, deck, balcony, bay or other portion as the limit.');
      const area = yield quantity('partArea', 'What share of the building’s area is being repaired or replaced?', '%',
        'Include all affected portions together.', 0, 100);
      const volume = yield quantity('partVolume', 'What share of the building’s volume is affected?', '%',
        'Use the same portions. Compare with the whole building.', 0, 100);
      const meets = all(original, compare(area, n => n <= 25), compare(volume, n => n <= 25));
      add(eligibility(meets), 'Portion being replaced',
        'Keep each size measure within the original and check both shares against 25%. Confirm the baseline with Inspectional Services.',
        '§8.22.1(g) · p. 174');
      return [meets, 'g'];
    }
    if (project === 'second' && home !== false) {
      const walls = yield projectType('walls', 'Does the second story stay within the first story’s vertical walls?',
        'Check the outside of every existing first-story wall.');
      const yards = yield projectType('yards', 'Are yard and height the only requirements further affected?',
        'No other Article 5 shortfall, including floor area ratio, may increase. Check how the City treats a change affecting only one of the two.');
      return [all(home, walls, yards), 'h'];
    }
    if (project === 'dormer' && home !== false) return [all(home, yield* dormer(add)), 'i'];

    return [false, 'a–j'];
  }

  function* building(add, p) {
    const project = yield projectType('project', 'Which work are you planning?',
      'Choose one item at a time. A combined project needs review as a whole.', projects, true);
    const activity = yield projectType('activity', 'How will the building be used after the work?',
      'Consider purpose, operations and scale. A substantial increase in the same activity can be a change.',
      [['same', 'Same use, manner and extent'], ['conforming', 'New use that meets zoning'],
       ['different', 'Change or grow a nonconforming use']]);
    if (activity === 'different') {
      add('check', 'Review the use first', 'Run “Change or expand a use” separately. A building-only exception cannot resolve a change to a nonconforming use.',
        '§8.22.1 · p. 173');
      return 'Start with the use change';
    }
    const home = yield projectType('home', 'Is this a one- or two-family dwelling?',
      'Check the particular building’s occupancy. A lot-wide unit count can include other buildings.');
    let [direct, paragraph] = yield* buildingRoute(add, project, home);
    const addition = ['addition', 'second', 'dormer'].includes(project);
    let increases = null;
    if (direct !== true && addition) {
      const dimension = yield projectType('dimension', 'Does the addition meet Article 5 without extending or increasing any nonconforming element?',
        'Check the whole addition. Extending an existing wall line can extend a setback issue.');
      if (dimension !== false) {
        increases = yield* growth(add, true);
        const general = all(dimension, increases.ten);
        if (general === true || paragraph === 'a–j') paragraph = 'f';
        direct = any(direct, general);
      } else if (paragraph === 'a–j') paragraph = 'f';
    }
    direct = all(direct, compare(activity, x => x !== 'different'));
    add(eligibility(direct), 'Building permit route',
      direct === true ? 'The answers suggest a local building permit route. Ask the Superintendent of Buildings to confirm the proposed work, the use and the required neighborhood finding.'
        : direct === false ? 'This screen did not find a match to the selected building permit exception. Check other provisions and state protections.'
          : 'Missing details could change whether a building permit route fits. Verify the use and proposed drawings.',
      '§8.22.1(' + paragraph + ') · pp. 173–175');
    if (direct === true) return 'Check the building permit route';

    const existingCause = yield projectType('stateCause', 'Is the problem limited to lot size or shape, frontage, lot coverage or floor area ratio?',
      'State law has a separate rule for extensions and alterations of existing protected structures or residential uses.');
    const current = existingCause === false ? false : yield projectType('stateHeight',
      'Will the extension or alteration meet current height, story and setback rules?',
      'Compare each part of the proposed work with the current rules. Confirm any mixed or unusual condition.');
    const noIncrease = home === false ? false : yield projectType('noIncrease', 'Will the work leave the home no more nonconforming overall?',
      'Check each dimensional issue. The state has a separate provision for one- and two-family structures.');
    const state = any(all(existingCause, current), all(home, noIncrease));
    add(eligibility(state), 'Massachusetts protection',
      'Check the one- and two-family provision for work that does not increase nonconformity. A separate 2026 route covers listed lot or floor-area issues when an extension or alteration meets current height, story and setback limits. Confirm whether either affects local findings.',
      'M.G.L. c. 40A §6', 'state');
    if (state === true) return 'Check the state protection first';

    // Show independent alternatives. A repair that fails (g) is not
    // automatically an alteration eligible for (a), (c) or (d).
    const eligible = ['remove', 'repair'].includes(project)
      ? yield projectType('alteration', 'Does the work qualify as an alteration or enlargement of the existing structure?',
        'Check the extent of removal. Do not assume demolition and a new building qualify.') : true;
    if (eligible === false) return 'Check demolition or replacement separately';
    let detached = false;
    if (home !== false && activity === 'same') {
      detached = yield projectType('detached', 'Is this a detached one- or two-family home with an existing dimensional shortfall?',
        'Confirm the dwelling type and prior dimensions. Check an attached or unusual arrangement separately.');
      if (detached !== false) {
        const noNew = yield projectType('noNew', 'Will every increased shortfall be one the house already has?',
          'No new dimensional violation may be created. The use must stay the same.');
        detached = all(home, detached, noNew, eligible);
        add(eligibility(detached), 'Special permit for a detached home',
          'In any district, check whether the same use continues and only existing shortfalls increase. The Board of Zoning Appeal must make neighborhood and §10.43 findings.',
          '§8.22.2(d) · p. 176');
        if (detached === true) return 'Review the detached-home permit route';
      }
    }
    const district = districtFamily(p);
    if (district === 'other') {
      add('check', 'Verify the governing district', 'The general local routes name residence, office, business and industrial districts. Resolve special districts, overlays, lot splits and any incorporated rules.',
        '§8.22.2(a, c) · pp. 175–176');
      return 'Check the district and approvals';
    }
    const stable = yield projectType('stable', 'Will the change avoid worsening Article 5 dimensions and Article 6 parking or loading?',
      'Check both articles against the existing and proposed plans.');
    if (!increases && stable !== false) increases = yield* growth(add, addition);
    const permit = all(eligible, stable, increases ? increases.quarter : false, compare(activity, x => x !== 'different'));
    add(eligibility(permit), 'Special permit for a structure',
      'Confirm the district, use, cumulative growth and parking. The local Board of Zoning Appeal route requires a neighborhood finding. Check overlays for a different decision maker.',
      district === 'res' ? '§8.22.2(c) · pp. 175–176' : '§8.22.2(a) · p. 175');
    if (permit === true) return 'Review a special permit for the structure';
    return [direct, state, detached, permit].includes(null) ? 'Resolve missing project facts' : variance(add);
  }

  function variance(add) {
    add('check', 'Other relief', 'For remaining alterations or enlargements, §8.22.3 points to a variance. Check district restrictions and current state criteria. Massachusetts changed its variance standard in 2026. No relief is assumed.',
      '§8.22.3 · p. 176 and §10.31 · p. 184');
    add('check', 'State variance rule', 'Ask how the state practical-difficulty standard and weighing of public and private effects interact with the local hardship text.',
      '2026 Acts c. 137 §§47, 135', 'changes');
    return 'Check other relief and current law';
  }

  function* useChange(add, p) {
    const type = yield projectType('newUse', 'What change are you proposing?',
      'Check actual occupancy, not just the tax or land-use label.',
      [['conform', 'Switch to a conforming use'], ['enlarge', 'Expand the same nonconforming use'],
       ['replace', 'Change to another use'], ['alter', 'Change how the current use operates']], true);
    if (type === 'conform') {
      add('possible', 'Change to a conforming use', 'Confirm the new use against all applicable rules and obtain required occupancy approvals. Local §8.21 bars restoring the old nonconformity later. Run any building alterations separately.',
        '§§8.11–8.21 · p. 173');
      return 'Check the new occupancy';
    }
    const district = districtFamily(p);
    if (district !== 'business') {
      add('check', 'District restriction', district === 'res'
        ? 'The residence-district route in §8.22.2(c) covers a structure. It excludes alteration or expansion of the nonconforming use itself.'
        : 'Verify special district, overlay and incorporated base rules. The occupancy and expansion routes here name office, business and industrial districts.',
      '§8.22.2 · pp. 175–176');
      return district === 'res' ? variance(add) : 'Verify the district rules';
    }
    if (type === 'alter') {
      add('limit', 'Change in operation', 'The local expansion route distinguishes an enlargement from an alteration of a nonconforming use. Check whether the project instead involves a new occupancy.',
        '§8.22.2(a) · p. 175');
      return variance(add);
    }
    const parking = yield projectType('parkingOK', 'Will parking and loading stay at least as compliant as before?',
      'Compare Article 6 for the existing and proposed uses.');
    if (type === 'replace') {
      const prior = yield projectType('designed', 'Was the existing building designed and built for nonresidential use?',
        'Check original plans and construction records.');
      const allowed = yield projectType('byRight', 'Is this activity permitted by right in a Business or Industrial district?',
        'Verify a specific Article 4 category, district and all footnotes. A special permit listing is different.');
      const inside = yield projectType('indoors', 'Will the entire activity stay inside the existing building?',
        'Check all parts of the proposed operation.');
      const accepted = all(parking, prior, allowed, inside);
      add(eligibility(accepted), 'Occupancy in an existing building',
        'Ask the Board of Zoning Appeal about a special permit for a certificate of occupancy. Verify use permissions, district and neighborhood effects. Other conversion provisions may apply.',
        '§8.22.2(b) · p. 175');
      return accepted === true ? 'Review the occupancy permit route' : 'Check the proposed use and alternatives';
    }
    const stable = yield projectType('dimsOK', 'Will all Article 5 dimensions stay at least as compliant?',
      'Check whether enlarging the activity will make any dimensional shortfall worse.');
    const addition = yield projectType('useAddition', 'Does this enlargement involve a building addition?',
      'The percentage exception applies to additions containing certain listed uses.');
    const result = yield* growth(add, addition);
    const fits = all(parking, stable, result.quarter);
    add(eligibility(fits), 'Growing an existing use', 'The local Board of Zoning Appeal route covers enlargement of the same use, subject to growth, dimensional, parking and neighborhood findings.',
      '§8.22.2(a) · p. 175');
    return fits === true ? 'Review a special permit for enlargement' : fits === null ? 'Verify the proposed expansion' : variance(add);
  }

  function* flow(p, add) {
    const scenario = yield projectType('scenario', 'What would you like to check?',
      'Choose one situation. Use “I’m not sure” when a record is missing.', scenarios, true);
    if (scenario === 'permit') {
      yield* permit(add);
      return 'Compare the two sets of dates';
    }
    if (scenario === 'lot') {
      yield* olderLot(add, p);
      return 'Verify the recorded plan';
    }
    const prior = yield* history(add);
    let title;
    if (scenario === 'keep') {
      const use = yield projectType('useHistory', 'Does the mismatch involve the activity on the property?',
        'A building can miss a setback while the use itself is allowed. Choose Yes to check an existing use.');
      const continuous = use === true ? yield* continuity(add) : use === false ? true : null;
      title = continuous === true ? 'Check continued use at the same extent' : 'Check continuity before relying on prior use';
      add('check', 'Limits of continuation', 'A change of use, rebuilding, structural change or a substantial change in scale or operations can trigger a separate analysis. Building-code requirements still apply.',
        '§§8.11–8.21 · p. 173');
    } else if (scenario === 'work') {
      title = yield* building(add, p);
    } else if (scenario === 'change') {
      title = yield* useChange(add, p);
    } else {
      const result = yield* rebuild(scenario === 'taking', add);
      title = result === true ? 'Review the rebuilding exception' : 'Check the rebuilding limits';
    }
    if (scenario === 'work' || scenario === 'change') {
      add('check', 'Neighborhood effects',
        'For local §8.22 permits, the official or board must assess added harm to the neighborhood. For special permits, check traffic, nearby activities, safety, district character and urban design. Confirm state exceptions and the proper board.',
        '§8.22 · p. 173 and §10.43 · p. 189');
    }
    return prior === true ? title : 'Verify the original rights first';
  }

  function validAnswer(q, value) {
    if (value === null) return !q.required;
    if (q.type === 'choice') return q.choices.some(([token]) => token === value);
    if (q.type === 'date') return validDate(value) && (!q.min || value >= q.min) && value < '9900-01-01';
    return Number.isFinite(value) && value >= q.min && value <= Math.min(q.max, Number.MAX_SAFE_INTEGER);
  }

  function assess(answers = {}, parcel = {}) {
    const findings = [], history = [];
    const add = (kind, label, detail, citation, source = 'city') =>
      findings.push({kind, label, detail, citation, source});
    const questions = flow(parcel, add);
    let step = questions.next();
    while (!step.done) {
      const q = step.value;
      if (!Object.hasOwn(answers, q.key)) return {question: q, findings, history};
      const value = answers[q.key];
      if (!validAnswer(q, value)) throw new RangeError('Check the value for ' + q.key);
      history.push({q, value});
      step = questions.next(value);
    }
    // An unresolved baseline leaves every possible route provisional.
    if (Object.hasOwn(answers, 'lawful') && (answers.lawful !== true || answers.neverFixed !== true)) {
      for (const f of findings) if (f.kind === 'possible') f.kind = 'check';
    }
    return {question: null, findings, history, title: step.value};
  }

  const styles = `
    .prior-review{margin:12px 0;color:#173747;border-radius:8px;overflow-wrap:anywhere}
    .prior-review>summary{background:#f6f5ef;color:#046965;padding:12px;border-radius:8px;line-height:1.45;cursor:pointer;font-weight:650;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:6px}
    .prior-review>summary:after{content:"+";float:right;font-size:19px;line-height:1}
    .prior-review[open]>summary:after{content:"−"}
    .prior-review[open]>summary{border-radius:8px 8px 0 0}
    .prior-review section{padding:14px;border:1px solid #d7e1dc;border-radius:0 0 8px 8px;font-size:15px;line-height:1.45}
    .prior-review .pr-step{color:#046965;font-size:12px;font-weight:750;letter-spacing:.05em;text-transform:uppercase}
    .prior-review h3{font-size:18px;line-height:1.3;margin:5px 0;scroll-margin-top:65px}
    .prior-review h3:focus{outline:none}
    #report .prior-review p,.prior-review p{font-size:14px;line-height:1.48;margin:7px 0 12px}
    .prior-review .pr-help{color:#455e69}
    .prior-review .pr-form{display:grid;gap:7px;margin:12px 0;grid-template-columns:minmax(0,1fr)}
    .prior-review button,.prior-review input{padding:10px 12px;border:1px solid #b9ccc8;text-align:left;border-radius:8px;color:#075b58;min-height:44px;min-width:0;background:white;font:600 15px/1.35 system-ui,sans-serif}
    .prior-review button:hover{background:#eff7f4}
    .prior-review input{width:100%;font-size:16px;color:#173747;appearance:none;box-sizing:border-box}
    .prior-review button.pr-next{background:#065f5d;color:#fff;text-align:center}
    .prior-review .pr-short{grid-template-columns:repeat(2,minmax(0,1fr))}
    .prior-review .pr-short button{text-align:center}
    .prior-review .pr-unsure{grid-column:1/-1;text-align:center;border-color:transparent;font-weight:500}
    .prior-review .pr-controls{display:flex;justify-content:space-between;gap:10px}
    .prior-review .pr-controls button{border:0;padding:6px 4px;font-size:14px;text-decoration:underline;text-underline-offset:3px}
    .prior-review article{padding:10px 0;border-top:1px solid #d7e1dc;break-inside:avoid}
    .prior-review article h4{font-size:15px;line-height:1.4;margin:4px 0}
    .prior-review article small{font-size:13px;font-weight:650;color:#745119}
    .prior-review article[data-kind=limit] small{color:#9e4021}
    .prior-review article[data-kind=possible] small{color:#075b58}
    .prior-review article a,.prior-review .pr-sources a{color:#075b58;font-size:13px;line-height:1.6;text-decoration:underline}
    .prior-review .pr-sources{display:flex;gap:6px 14px;flex-wrap:wrap}
    .prior-review .pr-history{font-size:14px;margin:8px 0 12px}
    .prior-review .pr-history summary{color:#075b58;text-decoration:underline;text-underline-offset:3px}
    .prior-review .pr-history ol{padding-inline-start:20px}
    .prior-review .pr-history li{margin-bottom:8px}
    .prior-review .pr-history b{display:block}
    @media print{.prior-review .pr-controls,.prior-review .pr-form,.prior-review:not([open]){display:none}}
  `;
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };

  function button(label, action, cls) {
    const node = make('button', label, cls);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function reference(source, label) {
    const link = make('a', label + ' ↗');
    link.href = sources[source];
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }
  function displayAnswer({q, value}) {
    if (value === null) return 'Unsure';
    if (q.type === 'date') return displayDate(value);
    if (q.type === 'number') return format(value) + ' ' + q.unit;
    return q.choices.find(([key]) => key === value)[1];
  }

  function mount(container, parcel = {}) {
    let answers = {};
    const sheet = make('details', undefined, 'prior-review');
    const section = make('section');
    sheet.append(make('summary', 'Check an existing building or use'), section);
    container.replaceChildren(make('style', styles), sheet);

    function draw(moveFocus) {
      const {question: q, history, findings, title} = assess(answers, parcel);
      const name = q ? q.label : title;
      const heading = make('h3', name);
      heading.tabIndex = -1;
      const stage = history.length ? displayAnswer(history[0]) : 'Existing conditions';
      section.replaceChildren(make('div', q ? 'Step ' + (history.length + 1) + ' · ' + stage : stage, 'pr-step'), heading);
      if (!history.length) {
        const hints = [parcel.zones?.length ? parcel.zones.join(' / ') : parcel.zone, parcel.use, parcel.year ? 'Year on file ' + parcel.year : '',
          parcel.units ? format(parcel.units) + (parcel.units === 1 ? ' unit' : ' units') : ''].filter(Boolean);
        if (hints.length) section.append(make('p', hints.join(' · '), 'pr-help'));
        section.append(make('p', 'A building or use can be “nonconforming” if it was lawful before a rule changed and falls short today. Age alone cannot establish that history.'));
      }
      if (q) {
        section.append(make('p', q.help, 'pr-help'));
        const form = make('form', undefined, 'pr-form' + (q.choices === binary ? ' pr-short' : ''));
        form.setAttribute('aria-label', name);
        function answer(value) {
          answers[q.key] = value;
          draw(true);
        }
        if (q.type === 'choice') {
          for (const [value, label] of q.choices) form.append(button(label, () => answer(value)));
        } else {
          const input = make('input');
          input.type = q.type;
          input.required = true;
          input.setAttribute('aria-label', q.label + (q.unit ? ' ' + q.unit : ''));
          if (q.min != null) input.min = q.min;
          if (q.type === 'number') {
            input.step = 'any';
            input.inputMode = 'decimal';
            input.max = Math.min(q.max, Number.MAX_SAFE_INTEGER);
          } else input.max = '9899-12-31';
          const label = make('label', q.type === 'date' ? 'Date' : 'Measurement in ' + q.unit);
          label.append(input);
          const next = make('button', 'Continue', 'pr-next');
          next.type = 'submit';
          form.append(label, next);
          form.onsubmit = e => {
            e.preventDefault();
            const value = q.type === 'number' ? input.valueAsNumber : input.value;
            if (validAnswer(q, value)) answer(value);
            else input.reportValidity();
          };
        }
        if (!q.required) form.append(button('I’m not sure', () => answer(null), 'pr-unsure'));
        section.append(form);
      } else {
        section.append(make('p', 'These are checks for the answers entered. Confirm the controlling rules, districts and records with Inspectional Services before relying on a route.', 'pr-help'));
        const states = {possible: 'Possible route', check: 'Verify', limit: 'Limit to check'};
        for (const item of findings) {
          const result = make('article');
          result.dataset.kind = item.kind;
          result.append(make('small', states[item.kind]), make('h4', item.label), make('p', item.detail),
            reference(item.source, item.citation));
          section.append(result);
        }
      }
      if (history.length) {
        const controls = make('div', undefined, 'pr-controls');
        controls.append(button('← Back', () => {
          delete answers[history.at(-1).q.key];
          draw(true);
        }), button('Start over', () => {
          answers = {};
          draw(true);
        }));
        const prior = make('details', undefined, 'pr-history');
        const list = make('ol');
        for (const item of history) {
          const row = make('li', item.q.label);
          row.append(make('b', displayAnswer(item)));
          list.append(row);
        }
        prior.append(make('summary', 'Review ' + history.length + (history.length === 1 ? ' answer' : ' answers')), list);
        section.append(controls, prior);
      }
      if (!q || !history.length) {
        const links = make('div', undefined, 'pr-sources');
        links.append(reference('city', 'Cambridge Article 8'), reference('state', 'State law §6'),
          reference('changes', 'July 2026 changes'), reference('supplement', 'November code archive'));
        section.append(links);
      }
      if (moveFocus) {
        heading.focus({preventScroll: true});
        heading.scrollIntoView({block: 'nearest'});
      }
    }
    draw(false);
  }

  const api = {mount, assess, addMonths};
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window === 'object') window.ExistingReview = api;
})();
