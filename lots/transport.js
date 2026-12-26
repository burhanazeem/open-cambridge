/* §6.36, 6.83, 6.107. One new building, one lot, one use. */
(() => {
  'use strict';
  const arc = 'https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART6.000OFSTPALORENICULACOTHTR';
  const positive = n=>Number.isFinite(n)&&n>0;
  const integer = n=>Number.isSafeInteger(n)&&n>=0;
  const up = n=>Math.ceil(n-Number.EPSILON*Math.abs(n)*4);
  function quantity(category,short,x,t) {
    switch (category) {
      case '-': case 'R1': return 0;
      case 'R2': return integer(x.units) && x.units>0 ?
        short?up(x.units/10):x.units+up(Math.max(x.units-20,0)/20):null;
      case 'R3': return integer(x.units)&&x.units>0?up(x.units/(short?20:2)):null;
      case 'R4': return integer(x.beds)&&x.beds>0?up(x.beds/(short?20:2)):null;
      case 'R5': return integer(x.rooms)&&x.rooms>0?up(x.rooms/(short?20:50)):null;
      case 'P': return short?0:integer(x.cars)&&x.cars>0?up(x.cars/10):null;
      case 'E1': return integer(x.classes)&&integer(x.seats)&&x.classes+x.seats>0 ?
        up(Math.max(x.classes*20,x.seats)*(short?85:15)/1000):null;
      default: {
        const rate=t.rates[category]?.[short?1:0];
        if (rate===undefined||rate===null||!positive(x.area)&&!positive(x.outdoor)) return null;
        return up(rate*(3*(x.area||0)+(x.outdoor||0))/300000);
      }
    }
  }
  function evaluate(t,z,s,x={}) {
    if (!t.rows[s]) return null;
    const [page,vehicle,bay,long,short]=t.rows[s];
    const col=t.columns[z];
    const rate=Array.isArray(vehicle)&&col!==undefined?vehicle[col]:null;
    const hasArea=Number.isFinite(x.area) && x.area>=0;
    const maximum=rate&&hasArea?Math.floor(x.area/rate+.5):null;
    const exempt=['4.31.a','4.31.b'].includes(s);
    let loading=null;
    const waived=z==='BA-3' && !/^4\.31\.[abdegij]$/.test(s);
    if (bay==='-' || waived) loading=0;
    else if (hasArea) {
      const [first,second,step]=t.bays[bay];
      loading=x.area<first*1000?0:x.area<second*1000?1:2+Math.floor((x.area-second*1000)/(step*1000));
    }
    return {page,bay,loading,waived,rate,maximum,uncapped:vehicle==='-'&&col!==undefined, long,short,
      longTerm:exempt?0:quantity(long,false,x,t),shortTerm:exempt?0:quantity(short,true,x,t)};
  }

  function mount(host,t,z,section) {
    const sheet=document.createElement('details');
    sheet.className='transport';
    const opts=t.options[section];
    sheet.innerHTML='<summary>Parking, bikes and loading</summary>'+
      '<p>Try one new building on one lot, with one use. Accessory car parking starts at zero required. Check fleets, accessible spaces, permits and changes of use separately.</p>';
    const field=(key,title)=>'<label>'+title+'<input type="number" name="'+key+'" min="0" step="'+
      (['area','outdoor'].includes(key)?'any':'1')+'" inputmode="decimal"></label>';
    const subtype=document.createElement('select');
    if (opts) {
      const label=document.createElement('label');
      label.textContent='Which facility?';
      subtype.add(new Option('Choose one',''));
      for (const [key,name] of Object.entries(opts)) subtype.add(new Option(name,key));
      label.appendChild(subtype);
      sheet.appendChild(label);
    }
    const form=document.createElement('div');
    sheet.appendChild(form);
    function setup() {
      const s=opts?subtype.value:section;
      const r=evaluate(t,z,s);
      if (!r) {
        form.textContent=opts?'Choose the facility to see the corresponding §6.36 row.':
          'No direct crosswalk to a parking row. Confirm the closest listed use or a Board determination under §6.31.4.';
        return;
      }
      const fields=[];
      if (r.bay!=='-'||r.rate||/^[NE]/.test(r.long)&&r.long!=='E1') fields.push(field('area','Gross floor area (ft²)'));
      if (r.long.startsWith('N')||r.long==='E2') fields.push(field('outdoor','Additional open-air use (ft², optional)'));
      if (['R2','R3'].includes(r.long)&&s!=='4.31.b') fields.push(field('units','Number of homes'));
      if (r.long==='R4') fields.push(field('beds','Number of beds'));
      if (r.long==='R5') fields.push(field('rooms','Sleeping rooms'));
      if (r.long==='E1') fields.push(field('classes','Classrooms'),field('seats','Auditorium seats'));
      if (r.long==='P') fields.push(field('cars','Motor vehicle spaces'));
      form.innerHTML=fields.join('')+'<div class="trans-answer" aria-live="polite"></div>'+
        '<p><a target="_blank" rel="noopener" href="'+arc+'">§6.36 p. '+r.page+' · §§6.80 and 6.107 ↗</a></p>';
      function update() {
        const panel=form.querySelector('.trans-answer');
        const inputs=Array.from(form.querySelectorAll('input'));
        if (inputs.some(el=>!el.validity.valid)) {
          panel.textContent='Use positive measurements or zero and whole numbers for counts.';
          return;
        }
        const x=Object.fromEntries(inputs.map(el=>[el.name,el.valueAsNumber]));
        const v=evaluate(t,z,s,x);
        const lines=[];
        lines.push('Car maximum · '+(v.rate?(v.maximum??'Enter floor area')+' (1 per '+v.rate+' ft²)':
          v.uncapped?'No maximum in grouped column':'Check district, table notes and decision'));
        const show=(rate,n)=>rate==='?'?'Check schedule':n??'Enter quantities';
        lines.push('Long-term bikes · '+show(v.long,v.longTerm)+' ('+v.long+')');
        lines.push('Short-term bikes · '+show(v.short,v.shortTerm)+' ('+v.short+')');
        if (s==='4.31.b') lines.push('The two-family exemption under §6.103.2(a) applies before the R2 rate.');
        if (x.outdoor>0) lines.push('Open-air bicycle rate uses 3,000 ft² instead of 1,000 ft². Check conversion to short-term spaces and any special use rules.');
        if (s.startsWith('4.31.') && v.longTerm>0 && v.longTerm<=4)
          lines.push('Up to four long-term spaces can use short-term design if covered and on site.');
        if (v.long==='P') lines.push('On an open parking lot, required long-term bike parking can convert to short-term spaces.');
        if (v.longTerm!==null && v.shortTerm!==null && v.longTerm+v.shortTerm>=20) {
          lines.push('Allow an extra 2 ft of bicycle length for at least '+up((v.longTerm+v.shortTerm)/20)+' spaces under §6.105.');
        }
        if (/^[NE]/.test(v.long) && v.longTerm>0 && !positive(x.outdoor))
          lines.push('Up to '+Math.min(v.longTerm,Math.max(4,Math.floor(v.longTerm/5)))+' long-term spaces can convert to short-term under §6.107.5.');
        lines.push('Loading bays · '+(v.loading??'Enter floor area')+(v.bay!=='-'?' (group '+v.bay+')':''));
        if (/^(CAM|MAS)-/.test(z)) lines.push('Business A rates apply. Check the Planning Board loading waiver or sharing decision under '+(z.startsWith('CAM')?'§17.706.':'§17.806.'));
        if (s==='4.33.b.2'||s==='4.33.b.3'||s==='4.33.b.4'||s==='4.33.b.6') lines.push('Use the larger classroom or seat requirement. Where seats are unfixed, use one per 20 ft² of public floor area.');
        if (v.waived) lines.push('Business A-3 nonresidential loading exemption. Check footnote 14.');
        if (['4.35.other','4.36.other','4.36.b','4.36.c','4.36.d','4.36.h','4.33.h.4'].includes(s))
          lines.push('Footnote 6 allows permit-specific quantities. Verify the board decision before relying on table figures.');
        if (['4.36.c','4.36.h'].includes(s)) lines.push('Check the five-car queue per service unit and any special permit.');
        if (['4.32.l','4.37.o'].includes(s)) lines.push('Check separate fleet parking under §11.800.');
        if (x.units>4) lines.push('More than four homes triggers a written parking and loading report.');
        if (t.columns[z]===undefined) lines.push('District has no ordinary grouped column here. Check special controls before applying the figures.');
        panel.replaceChildren(...lines.map(line=>{const el=document.createElement('p');el.textContent=line;return el}));
      }
      form.oninput=update;update();
    }
    subtype.onchange=setup;setup();
    host.appendChild(sheet);
  }
  if (typeof window!=='undefined') window.Transportation={mount};
  if (typeof module!=='undefined') module.exports={evaluate,quantity};
})();
