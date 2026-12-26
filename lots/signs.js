/* Common proposed signs on private property. One sign, one frontage,
 * one establishment and one building. See SIGNS.md for source and scope. */
(() => {
  'use strict';
  const valid = n => Number.isFinite(n) && n >= 0;
  const positive = n => valid(n) && n > 0;
  const fmt = n => n.toLocaleString('en-US',{maximumFractionDigits:3});
  const has = (p, name) => p.overlays?.some(s => s.includes(name));
  const residence = p => p.zone.startsWith('C-');
  const business = p => /^(O-|BA|BB|IA|IB)/.test(p.zone) || ['CRDD','NP'].includes(p.zone);
  const harvard = p => has(p,'Harvard Square');
  const relaxed = p => harvard(p) && /^(O-|BA|BB)/.test(p.zone);
  const modes = {
    home:'Dwelling identification', other:'Other permitted nonresidential use',
    office:'Permitted hotel or office', business:'Business, office or industry',
    sale:'For sale or rent', event:'Window sale or event', upper:'Upper window exemption',
    awning:'Awning exemption', short:'Temporary noncommercial',
    permanent:'Permanent noncommercial', lighting:'Outdoor lighting, separate from signs',
  };

  function choices(p) {
    if (p.zones?.length > 1 || p.zone === 'MXD' || p.flags?.includes('base_coverage_gap')) return [];
    const result = [];
    if (residence(p)) {
      if (p.use === 'Residential' || !p.use) result.push('home','other');
      else result.push('other','home');
      if (harvard(p) && p.zone === 'C-2B') result.push('business');
      else result.push('office');
    } else if (business(p)) result.push('business','event','upper','awning');
    if (p.pud?.some(s => s.includes('PUD-')) && !result.includes('business')) result.push('business');
    if (residence(p) || business(p)) result.push('sale');
    result.push('short','permanent');
    if (p.zone === 'C-1') result.push('lighting');
    return result;
  }

  function flags(p) {
    if (p.zones?.length > 1 || p.flags?.includes('base_coverage_gap'))
      return 'Locate the proposed sign in its legal district before applying a sign limit.';
    if (p.zone === 'MXD') return 'Verify the Kendall Square Urban Renewal Plan. During its life §7.10 is set aside under §§7.12 and 14.60.';
    const notes = [];
    if (harvard(p)) notes.push('Verify the Harvard Square boundary. §20.55 removes §7.16.3 there.' +
      (relaxed(p) ? ' The usual type limits in §7.16.22 A–C give way to a 20 ft limit on signs outside a building.' : '') +
      (p.zone === 'C-2B' ? ' For permitted or lawfully nonconforming office or retail, choose the business test. Ask about hotels separately.' : ''));
    if (has(p,'Central Square')) notes.push('For a vacant space, check removal of older oversized signs under §20.306.');
    if (p.pud?.some(s => s.includes('PUD-')))
      notes.push('Under §7.16.5 use the business test on portions approved for those uses by a PUD permit. Verify the plan.');
    if (!business(p) && !residence(p)) notes.push('Confirm this district’s commercial sign rules separately.');
    return notes.join(' ');
  }

  function review(p,f) {
    const {mode, area, height, front, light} = f;
    if (!choices(p).includes(mode)) throw new RangeError('Confirm the applicable sign provision for this district.');
    const out = {issues:[], notes:[], limits:{}};
    const fail = message => out.issues.push(message);
    const note = message => out.notes.push(message);
    const need = (ok,text) => { if (!ok) throw new RangeError(text); };
    const cap = (key,label,value,max,unit) => {
      out.limits[key] = max;
      if (value - max > Number.EPSILON * Math.max(value,max) * 8) fail(label + ' exceeds ' + fmt(max) + unit + '.');
      else note(label + ' · ' + fmt(value) + ' / ' + fmt(max) + unit + '.');
    };
    if (mode === 'lighting') {
      out.cite = '§7.20';
      if (f.purpose === 'holiday') {
        need(Number.isInteger(f.days) && positive(f.days),'Enter the days of temporary holiday lighting this calendar year.');
        cap('days','Holiday lighting',f.days,28,' days');
      } else if (f.purpose === 'paths') {
        note('The listed purpose fits an exception. Permanent lighting must stay steady and indirect with no direct light on streets or neighboring property.');
      } else fail('Other outdoor floodlighting and decorative lighting are barred in C-1.');
      return out;
    }

    need(positive(area),'Enter the sign area in square feet.');
    need(['natural','external','internal','neon'].includes(light),'Choose the light source.');
    const commercial = mode === 'business' || mode === 'office';
    const basic = ['home','other'].includes(mode);
    const free = f.mount === 'free';
    const glass = (commercial || basic) && f.mount === 'glass' || mode === 'event' || mode === 'upper';
    const exemption = mode === 'upper' || mode === 'awning';
    const special = mode === 'business' && relaxed(p);
    let maxArea, maxHeight;
    if (commercial || basic) {
      need(['free','wall','project','glass'].includes(f.mount) && valid(height),'Enter the height at the sign top.');
      if (!free && !glass) {
        need(valid(f.projection),'Enter inches from the wall. Use 0 for flush mounting.');
        if (f.projection >= 6) note('At 6 inches or more check City Council approval with the City Clerk.');
      }
    }
    const projecting = f.mount === 'project' || (f.mount === 'wall' && f.projection > 12);
    if (basic) {
      if (mode === 'home') {
        out.cite = '§7.16.21 A';
        need(Number.isSafeInteger(f.units) && positive(f.units),'Enter the number of units in this dwelling.');
        maxArea = Math.min(f.units,10);
        maxHeight = free ? 4 : 10;
        note('One sign per dwelling for address, occupant or permitted accessory use.');
      } else {
        out.cite = '§7.16.21 B';
        maxArea = f.slot === 'small' ? 10 : 20;
        if (free) maxHeight = 4;
        note('Per building, one up to 10 ft² and one up to 20 ft². Excludes hotels and offices.');
      }
      if (free) {
        need(valid(f.street) && (mode === 'home' || valid(f.yard)),'Enter the street gap and any required front yard.');
        const min = mode === 'home' ? 3 : f.yard/2;
        if (f.street < min) fail('Street gap must reach ' + fmt(min) + ' ft.');
        else note('Street gap clears the ' + fmt(min) + ' ft minimum.');
      }
    } else if (commercial) {
      out.cite = mode === 'office' ? '§7.16.21 D · §7.16.22' : '§7.16.22';
      need(positive(front),'Enter building or storefront sign frontage in feet. Check no-frontage lots under §7.16.4.');
      need(valid(f.exterior) && valid(f.interior),'Enter areas of other signs, using 0 if none.');
      if (mode === 'business') need(valid(f.distance),'Enter the distance to the nearest street line with a view of this frontage.');
      const near = mode === 'business' && f.distance <= 100;
      const total = mode === 'office' ? Math.min(front,200) : front * (near ? 1.5 : 2);
      cap('total','All counted signs',area+f.exterior+f.interior,total,' ft²');
      if (near) cap('outside','Exterior signs',f.exterior+(glass ? 0 : area),front,' ft²');
      if (special) {
        if (!glass) maxHeight = 20;
        out.cite += ' · §20.55';
      } else if (free) {
        maxArea = 30;
        maxHeight = 15;
        note('Up to two freestanding signs, 30 ft² combined per lot.');
        need(valid(f.otherFree) && f.otherFree <= f.exterior,'Include the other freestanding sign in the exterior total.');
        if (f.otherFree) cap('free','Freestanding total',area+f.otherFree,30,' ft²');
      } else {
        maxHeight = 20;
        maxArea = projecting ? 13 : Math.min(front,60);
        note((projecting ? 'Projecting sign. One per qualifying establishment or separate public entrance.' : 'Wall sign.') +
          ' Keep the top below the lower of the second-floor window sill and roof low point.');
      }
    } else if (mode === 'sale') {
      out.cite = '§7.16.12 A';
      maxArea = residence(p) ? 6 : 20;
      note('One temporary sign advertising only these premises.');
    } else if (mode === 'event') {
      out.cite = '§7.16.12 D';
      need(positive(f.days) && Number.isInteger(f.days),'Enter the number of days.');
      cap('days','Sale or event',f.days,15,' days');
      note('Affix the sign to the inside of the window.');
    } else if (exemption) {
      out.cite = '§7.16.11 B';
      need(positive(f.letter),'Enter the tallest letter or symbol in inches.');
      cap('letter','Letter or symbol',f.letter,6,' in');
      if (light !== 'natural') fail('This exemption requires a nonilluminated sign.');
      if (mode === 'awning') {
        maxArea = 2;
        note('Use permanent letters or symbols on ground-floor awning fabric with no other graphics.');
      } else note('Permanent sign behind glass above the ground floor, on its own premises. Use individual letters or symbols on the glass or a clear backing.');
      note('If this exemption fails, check the ordinary sign limits.');
    } else {
      out.cite = mode === 'short' ? '§7.16.12 C' : '§7.16.13';
      maxArea = mode === 'short' ? 20 : 10;
      note('Separate noncommercial sign. Other permitted signs can carry noncommercial messages under §7.17.');
    }

    if (maxArea != null) cap('area','Sign area',area,maxArea,' ft²');
    if (maxHeight != null) cap('height','Top height',height,maxHeight,' ft');
    if (glass) {
      need(positive(f.glass) && valid(f.otherGlass),'Enter the pane area and any other signage on it.');
      if (commercial) need(f.otherGlass <= f.interior,'Include the other window signs in the interior total.');
      cap('window','Signs on this pane',area+f.otherGlass,(mode === 'upper' ? .20 : .30)*f.glass,' ft²');
    }
    if (!exemption && (light === 'internal' || light === 'neon')) {
      if (special) note('Verify illumination under §20.55 and §7.15.');
      else if (mode !== 'business' || free || projecting) fail('Only natural or external lighting in this row.');
      else if (light === 'neon' && glass && area <= 5) note('Behind-glass exposed tubing fits the 5 ft² exception.');
      else {
        need(positive(f.shortSide),'Enter the smaller sign dimension in inches.');
        cap('inches','Shorter side',f.shortSide,30,' in');
        if (!glass && f.projection > 2) note('Over 2 inches out, verify lit letters or numerals only, or qualifying individual letters or symbols under §7.16.22 C(3).');
      }
    }
    if (light !== 'natural') note('Keep light steady and indirect. Prevent direct spill to streets and neighbors.' +
      (p.zone === 'C-1' ? ' In C-1 turn off by 11 p.m.' : ''));
    if (area > 25) note('Over 25 ft² requires CDD certification under §7.19.');
    return out;
  }

  function mount(host,p) {
    const options = choices(p);
    const sheet = document.createElement('details');
    sheet.className = 'cool-sheet';
    host.append(sheet);
    const links = '<p><a href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART7.000SIIL" target="_blank" rel="noopener">Article 7 ↗</a> · '+
      '<a href="https://www.cambridgema.gov/cdd/zoninganddevelopment/signs" target="_blank" rel="noopener">City sign permits ↗</a></p>';
    sheet.innerHTML = '<summary>Check a sign or lighting</summary>';
    const warning = flags(p);
    if (warning) {
      const para = document.createElement('p');
      para.textContent = warning;
      sheet.append(para);
    }
    if (!options.length) {
      sheet.insertAdjacentHTML('beforeend',links);
      return;
    }
    const number = (k,label,value) => '<label>'+label+'<input name="'+k+'" type="number" min="0" step="any" inputmode="decimal" value="'+(valid(value)?value:'')+'"></label>';
    const select = (k,label,names) => '<label>'+label+'<select name="'+k+'">'+Object.entries(names).map(([key,text])=>
      '<option value="'+key+'">'+text+'</option>').join('')+'</select></label>';
    const pair = (a,b) => '<div class="cool-pair">'+a+b+'</div>';
    const row = (k,html) => '<div data-part="'+k+'" hidden>'+html+'</div>';
    sheet.insertAdjacentHTML('beforeend',
      select('mode','What are you checking?',Object.fromEntries(options.map(k=>[k,modes[k]])))+
      row('lighting',select('purpose','Outdoor flood or decorative lighting',{paths:'Walk, drive, living or recreation area',holiday:'Temporary holiday lights',other:'Other purpose'}))+
      row('days',number('days','Duration (days)'))+
      row('letter',number('letter','Tallest letter or symbol (in)'))+
      row('mount',select('mount','Location',{wall:'On the building · parallel',free:'Freestanding',project:'Projecting or on awning',glass:'Behind window glass'}))+
      row('basic',pair(number('area','Sign area (ft²)'),row('mount',number('height','Top height (ft)'))))+
      row('home',number('units','Units in this dwelling',p.count===1 && positive(p.units)?p.units:null))+
      row('slot',select('slot','Available sign per building',{large:'Larger sign',small:'Smaller sign'}))+
      row('free',pair(number('street','Street gap (ft)'),row('slot',number('yard','Required front yard (ft)'))))+
      row('projection',number('projection','Distance out from wall (in) · 0 if flush'))+
      row('commercial','<small>Assume one building, one frontage and one establishment. Measure along the building or storefront. Use the nearest street line with a view of this frontage.</small>'+
        pair(number('front','Sign frontage (ft)'),row('distance',number('distance','Street distance (ft)')))+
        '<small>Other counted signs remaining on the lot, including window signs inside and freestanding signs outside.</small>'+
        pair(number('exterior','Other outside (ft²)',0),number('interior','Other inside (ft²)',0))+
        row('otherFree',number('otherFree','Of those, other freestanding sign (ft²)',0)))+
      row('glass',pair(number('glass','Pane area (ft²)'),number('otherGlass','Other on pane (ft²)',0)))+
      row('basic',select('light','Sign lighting',{natural:'Natural',external:'External',internal:'Internal',neon:'Exposed neon or UV tube'}))+
      row('shortSide',number('shortSide','Shorter dimension of sign (in)'))+
      '<output class="cool-result" style="white-space:pre-line" aria-live="polite"></output>'+
      row('basic','<small>Measure to the top from adjoining mean grade, within 10 ft for freestanding signs. Include backgrounds and branding. Count one face only if two faces are parallel and equal. Confirm roof limits, a continuous one-story parapet exception, mounting and any earlier approvals. Ask Inspectional Services about permits before installation.</small>'+
        '<small>Signs hidden from public ways have a §7.16.11 exemption. Check public ways, arts venues, hotels, nonconforming uses and existing signs separately.</small>')+links);
    const controls = Object.fromEntries(Array.from(sheet.querySelectorAll('[name]'),el=>[el.name,el]));
    const result = sheet.querySelector('output');
    function update() {
      const {mode,mount,light,purpose} = Object.fromEntries(['mode','mount','light','purpose'].map(k=>[k,controls[k].value]));
      const businessTest = mode === 'business';
      const commercial = businessTest || mode === 'office';
      const regular = commercial || mode === 'home' || mode === 'other';
      const lights = mode === 'lighting';
      const tubeException = light === 'neon' && mount === 'glass' && controls.area.valueAsNumber <= 5;
      const show = {lighting:lights, days:mode==='event' || (lights && purpose==='holiday'), mount:regular,
        letter:mode==='upper' || mode==='awning',
        basic:!lights, home:mode==='home', slot:mode==='other', free:regular && !commercial && mount==='free',
        projection:regular && ['project','wall'].includes(mount), commercial, distance:businessTest,
        otherFree:mount==='free' && !(businessTest && relaxed(p)), glass:mode==='event' || mode==='upper' || (regular && mount==='glass'),
        shortSide:businessTest && !relaxed(p) && ['internal','neon'].includes(light) && !tubeException &&
          (mount==='glass' || (mount==='wall' && controls.projection.valueAsNumber <= 12))};
      for (const el of sheet.querySelectorAll('[data-part]')) el.hidden = !show[el.dataset.part];
      const values = {};
      for (const [key,el] of Object.entries(controls)) {
        if (!el.closest('[data-part][hidden]')) values[key] = el.type==='number' ? el.valueAsNumber : el.value;
      }
      try {
        const r = review(p,values);
        result.textContent = [r.cite,...r.issues.map(s=>'Check · '+s),...r.notes].join('\n');
      } catch (error) {
        result.textContent = error.message;
      }
    }
    sheet.addEventListener('input',update);
    sheet.addEventListener('change',update);
    update();
  }

  if (typeof window !== 'undefined') window.SignReview = {mount};
  if (typeof module !== 'undefined') module.exports = {review, choices, flags};
})();
