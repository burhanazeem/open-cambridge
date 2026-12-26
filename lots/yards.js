/* One-frontage dwelling worksheet. Base residence districts, Table 5-1.
 * Measurements are separate from the GIS screen and have no screening margins.
 */
(() => {
  'use strict';
  const finite = v => Number.isFinite(v) && v >= 0;
  const fmt = v => Number(v.toFixed(3)) + ' ft';
  const meets = (a,b) => a >= b-1e-8;
  function yard(value, limit) {
    if (!finite(value)) return 'Add a wall distance.';
    return meets(value,limit) ? 'Meets ' + fmt(limit) + ' minimum.' :
      'Short by ' + fmt(limit-value) + ' against ' + fmt(limit) + '.';
  }
  function evaluate(d, f) {
    const out = {};
    const paired = finite(f.neighbor1) && finite(f.neighbor2);
    const frontMin = paired ? Math.min((f.neighbor1+f.neighbor2)/2, d.front) : d.front;
    out.Front = yard(f.front, frontMin);
    if (paired) out.Front += ' The neighbor average is ' + fmt((f.neighbor1+f.neighbor2)/2) + '.';
    else if (!finite(f.front) || f.front<d.front) out.Front += ' Two adjacent front yards could lower the minimum.';
    if (f.scope === 'inside') {
      out.Sides = out.Rear = 'Keep the prior setback for this portion. Establish the old wall line and construction date.';
    } else {
      const near = f.near, far = f.far;
      if (f.scope === 'side') {
        out.Sides = 'No minimum for the directly adjoining segment only. Opposite wall — ' + yard(far,d.other);
      } else if (!finite(near)||!finite(far)) {
        out.Sides = 'Enter both opposite yard distances.';
      } else if (meets(Math.min(near,far),d.other)) {
        out.Sides = 'Both yards meet ' + fmt(d.other) + '.';
      } else {
        const sum = near+far;
        const base = 'Sides total ' + fmt(sum) + '. ';
        if (!meets(sum,10)) out.Sides = base + 'The pair needs another ' + fmt(10-sum) + ' to reach 10 ft. Also check wall spacing.';
        else if (!finite(f.gap)) out.Sides = base + 'Confirm a gap of at least 10 ft to every neighboring building.';
        else if (!meets(f.gap,10)) out.Sides = base + 'The nearest neighboring wall is ' + fmt(10-f.gap) + ' too close for the reduction.';
        else out.Sides = base + 'One side may shrink. Both 10 ft tests are met.';
      }
      out.Rear = f.scope === 'rear' ? 'No minimum for the directly adjoining portion only.' : yard(f.rear,d.other);
    }
    if (f.feature === 'bay') {
      const ok = finite(f.height) && (f.height<=35 || f.above==='yes');
      out.Projection = !finite(f.height)||!finite(f.proj) ? 'Enter projection and building height.' :
        f.proj>3.5 ? 'Exceeds the 3½ ft projection limit.' : ok ? 'Within the projection allowance. Check the supporting wall separately.' :
        'Above 35 ft confirm qualifying residential use under §4.31 a–i in the upper part.';
    } else if (f.feature === 'insulation') {
      out.Insulation = f.pre!=='yes' ? 'Verify the pre-August 2, 2010 building and retention of its original wall.' :
        ![f.loss,f.intrusion,f.finish].every(finite) ? 'Enter both changes in inches and the finished distance in feet.' :
        Math.max(f.loss,f.intrusion)<=8 && f.finish>=3 ? 'Meets both 8-inch limits and the 3 ft finished-wall minimum.' :
        'Outside the standard allowance. Check the Board of Zoning Appeal permit route under §5.24.2(b).';
    } else if (f.feature==='flood') {
      out.Resilience = ![f.proj,f.rise].every(finite) || (f.rise>4 && !Number.isFinite(f.ltfe)) ?
        'Enter projection, feature height and any needed flood elevation above grade.' :
        f.proj<=12 && (f.rise<=4 || f.rise<=f.ltfe) && f.open==='yes' ?
        'Meets the projection, height and cover tests. Confirm the flood protection purpose.' :
        'Check the 12 ft projection, higher of 4 ft or 1% flood level, open sides and permitted cover.';
    }
    return out;
  }

  function mount(host,p,base) {
    const d = base?.[p.zone];
    if (!d || !p.zone.startsWith('C-') || p.zones.length!==1 || p.corner) return;
    const sheet = document.createElement('details');
    sheet.className='cool-sheet';
    const input = (name,label,value) => '<label>'+label+'<input type="number" name="'+name+
      '" min="0" step="any" inputmode="decimal" value="'+(finite(value)?Number(value.toFixed(2)):'')+'"></label>';
    const select = (name,label,choices) => '<label>'+label+'<select name="'+name+'">'+
      choices.map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>';
    const yn = [['unknown','Unconfirmed'],['yes','Yes'],['no','No']];
    const measured = !p.irregular && !p.crosses && p.count===1;
    const pair = (a,b) => '<div class="cool-pair">'+a+b+'</div>';
    const row = (key,text) => '<div data-when="'+key+'" hidden>'+text+'</div>';
    const seed = measured?p:{};
    const neighbors = finite(seed.neighbor_front)?p.neighbors:[];
    sheet.innerHTML='<summary>Try the yard exceptions</summary>'+
      '<p>Assume a dwelling on a regular, single-frontage '+p.zone+' lot. Use wall distances in feet. Verify all mapped estimates. This worksheet applies the numerical cutoffs exactly. Other districts, overlays, permits and building lines can change the test.</p>'+
      select('scope','Portion being checked',[
        ['new','New wall or horizontal extension'],
        ['inside','Work inside walls existing January 1, 2025'],
        ['side','First side wall directly abuts another building'],
        ['rear','Rear wall directly abuts another building']])+
      pair(input('front','Front wall',seed.front),input('rear','Rear wall',seed.rear))+
      pair(input('neighbor1','Neighbor 1 front',neighbors[0]?.[1]),input('neighbor2','Neighbor 2 front',neighbors[1]?.[1]))+
      '<small>One adjoining principal building on each side of the same street. Exclude outbuildings from the front average.</small>'+
      pair(input('near','First side',seed.side),input('far','Opposite side',finite(seed.sides_sum)?seed.sides_sum-seed.side:null))+
      input('gap','Closest wall on any abutting lot',seed.all_wall_gap)+
      '<small>Use the smallest building-to-building distance, including outbuildings as a precaution. Check each unshared wall separately.</small>'+
      select('feature','Feature inside a required yard', [['none','No projection'],['bay','Bay, eave, balcony or similar'],['insulation','New exterior insulation'],['flood','Flood-protection feature']])+
      row('bay flood',input('proj','Projection beyond the wall (ft)'))+
      row('bay',input('height','Building height (ft)',seed.height)+select('above','Qualifying housing above 35 ft?',yn))+
      row('insulation',select('pre','Predates August 2, 2010 and retains wall?',yn)+
        pair(input('loss','Yard lost (in)'),input('intrusion','Added intrusion (in)'))+input('finish','Final property line clearance (ft)'))+
      row('flood',pair(input('rise','Height above grade (ft)'),input('ltfe','1% flood level above grade (ft)'))+
        select('open','Open to air with no roof or only a shade canopy?',yn))+
      '<div class="cool-result" aria-live="polite"></div><button type="button">Reset measurements</button>'+
      '<p><a href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART5.000DEST" target="_blank" rel="noopener">§§5.24.1–3 and 5.40(3–4) ↗</a> · pp. 92–93, 106</p>';
    host.appendChild(sheet);
    const inputs=Array.from(sheet.querySelectorAll('[name]'));
    const update=()=>{
      const f=Object.fromEntries(inputs.map(el=>[el.name,el.tagName==='SELECT'?el.value:el.valueAsNumber]));
      for (const sub of sheet.querySelectorAll('[data-when]')) sub.hidden=!sub.dataset.when.split(' ').includes(f.feature);
      const panel=sheet.querySelector('.cool-result');
      panel.replaceChildren();
      for (const [label,text] of Object.entries(evaluate(d,f))) {
        const line=document.createElement('p');
        const title=document.createElement('strong');
        title.textContent=label+' · ';
        line.append(title,text);
        panel.appendChild(line);
      }
    };
    sheet.addEventListener('input', update);
    sheet.querySelector('button').onclick=()=>{
      for (const el of inputs) {
        if (el.tagName==='SELECT') el.selectedIndex=0;
        else el.value=el.defaultValue;
      }
      update();
    };
    update();
  }
  if (typeof window!=='undefined') window.YardTest={evaluate,mount};
  if (typeof module!=='undefined') module.exports={evaluate};
})();
