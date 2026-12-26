/* All calculations, filtering and CSV generation run locally, including in the offline copy. */
(async function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = location.protocol === 'file:' ? 'https://burhanazeem.github.io/open-cambridge/' : '../';
  const cap = window.ZonedCapacity;
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
  const fmt = v => v == null ? 'Unknown' : number.format(v);
  const change = v => v == null ? 'Unknown' : (v>0?'+':'')+fmt(v);
  const area = x => fmt(x)+' ft²';
  const label = p => p.address || p.aliases[0] || 'Map–lot '+p.ml;
  const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\d]+/gu,' ').trim()
    .replace(/\bmass\b/g,'massachusetts').replace(/\bavenue\b/g,'ave').replace(/\bstreet\b/g,'st')
    .replace(/\broad\b/g,'rd').replace(/\bplace\b/g,'pl').replace(/\bsquare\b/g,'sq')
    .replace(/\bdrive\b/g,'dr').replace(/\bterrace\b/g,'ter').replace(/\bmount\b/g,'mt')
    .replace(/\bparkway\b/g,'pkwy').replace(/\bcourt\b/g,'ct').replace(/ cambridge( ma)?( 021\d\d)?$/,'');
  const colors = {none:'#f3db9f', few:'#99d7c4', some:'#3f9b8c', many:'#17526b', separate:'#b6afd4', hold:'#bdc6cb', unknown:'#cdd5dd'};
  const names = {none:'≤ 0', few:'+1 to 4', some:'+5 to 12', many:'+13 or more', separate:'Opt-in', hold:'Review', unknown:'Unknown'};
  const d = $('report'), input = $('query'), menu = $('suggestions');
  $('method').onclick = () => $('guide').showModal();
  const bytes = Uint8Array.from(atob(window.capacityCity), c => c.charCodeAt(0));
  window.capacityCity = null;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).json();
  const all = data.lots, lookup = new Map(all.map(p=>[p.loc,p]));
  for (const p of all) {
    p.gaps = {};
    p.other = [];
    p.terms = [label(p),p.ml,p.loc,p.gid,...p.aliases].map(norm);
  }
  for (const zone of [...new Set(all.map(p=>p.zone).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))) {
    $('zone').add(new Option(zone,zone));
  }
  const describe = p => label(p)+' · '+(p.plans.length ? fmt(p.value.homes)+' modeled homes' : 'Review needed');
  const map = window.createLotMap(data, select, label, names, {
    palette:colors, tooltip:describe,
    footprint:p=>p.value.plan && (p.value.plan.outline || p.plans[0].outline)
  });
  const tier = mode => document.querySelector('input[value="'+mode+'"]');
  const getSettings = () => ({size:+$('size').value, efficiency:+$('efficiency').value,
    conditional:tier('more').checked, crossing:includeCrossing, large:includeLarge});
  const stat = (title,value) => '<div><span>'+title+'</span><strong>'+value+'</strong></div>';
  const info = (key,value) => '<div><dt>'+key+'</dt><dd>'+value+'</dd></div>';
  const action = (key,caption) => '<button type="button" data-go="'+key+'">'+caption+'</button>';
  const example = id => action(id,esc(label(lookup.get(id)))+' →');
  const notes = p => p.holds.map(reason=>data.reasons[reason]);
  const warning = text => '<p class="warning">'+text+'</p>';
  const sizeLabel = p => p.flags===3 ? 'Inclusionary + active uses' : p.flags===2 ? 'Inclusionary housing required' :
    p.flags===1 ? 'Active ground floor' : 'Base height';
  let selected, includeCrossing=false, includeLarge=false, rows=all, page=0, ranked=[], active=-1, custom;

  function showList(open) {
    $('mapFrame').hidden = open;
    $('listing').hidden = !open;
    $('list').textContent = open ? 'Show map' : 'Parcel list';
    if (open) renderRows();
    else requestAnimationFrame(map.resize);
  }
  function renderRows() {
    const n=25, start=page*n, end=Math.min(start+n,rows.length);
    $('page').textContent=fmt(start+1)+'–'+fmt(end)+' of '+fmt(rows.length);
    $('prev').disabled=!page;
    $('next').disabled=end>=rows.length;
    $('rows').innerHTML=rows.slice(start,end).map(p=>{
      const v=p.value;
      return action(p.loc,'<span>'+esc(label(p))+'<small>'+esc(p.zone)+' · '+esc(p.ml)+'</small></span><span>'+
        (v.plan?fmt(v.homes)+' homes':'Needs review')+'<small>'+(v.included?change(v.delta)+' net':'Outside totals')+'</small></span>');
    }).join('');
  }

  function overview(settings) {
    const t=cap.total(rows);
    const coverage = rows.length ? 100*t.count/rows.length : 0;
    const heading = $('zone').value ? esc($('zone').value)+' parcels' : 'Across Cambridge';
    const cases = ['F_766939_2960510','F_756426_2969462','F_767688_2960762'];
    const groups = new Map();
    for (const p of rows) if (p.holds.length) groups.set(p.holds[0], (groups.get(p.holds[0])||0)+1);
    const desc = fmt(t.count)+' of '+fmt(rows.length)+' parcels included';
    $('live').textContent = desc+'. '+fmt(t.homes)+' modeled homes.';
    return '<h2>'+heading+'</h2><p class="muted">'+desc+'</p><div class="bar" aria-hidden="true"><i style="width:'+coverage+'%"></i></div>'+
      (t.count?'<div class="stats">'+stat('Homes today',fmt(t.listed))+stat('Modeled',fmt(t.homes))+stat('Net change',change(t.delta))+'</div>'+
      '<p>Replace every included building at once, with '+area(settings.size)+' per home. '+
      (settings.conditional?fmt(t.conditional)+' designs use conditional height.':'Only base heights are shown.')+
      ' Actual construction depends on site plans and approvals.</p>':warning('No designs in this selection. Change the district or inspect the review notes.'))+
      '<h3>Try a lot</h3><div class="examples">'+cases.map(example).join('')+'</div>'+
      '<h3>What counts?</h3><label class="include"><input type="checkbox" id="include" '+(settings.crossing?'checked':'')+'>'+
      '<span>Include '+fmt(rows.filter(p=>p.crossing && p.plans.length).length)+' lots with building overlaps</span></label>'+
      '<p class="muted">An existing footprint crosses a parcel line. Replacing just one building may require a larger site.</p>'+
      '<label class="include"><input type="checkbox" id="large" '+(settings.large?'checked':'')+'>'+
      '<span>Include '+fmt(rows.filter(p=>p.value.large).length)+' large sites</span></label>'+
      '<p class="muted">A design reaches 75,000 ft² of housing. Check project review and street access. A lot in both groups needs both boxes checked.</p>'+
      '<details><summary>'+fmt(t.held)+' parcels need individual review</summary><p>First reason per parcel. These lots have no modeled count.</p><dl>'+
      [...groups].sort((a,b)=>b[1]-a[1]).map(([key,count])=>info(esc(data.reasons[key]),fmt(count))).join('')+'</dl></details>'+
      (t.count?'<details><summary>How the totals add up</summary><dl>'+
      info('More homes on sites that gain',fmt(t.additions))+info('Fewer homes on sites that lose',fmt(t.losses))+
      info('Lots with known existing homes',fmt(t.paired))+info('Inclusionary screen triggered',fmt(t.inclusionary))+
      info('Active-use designs',fmt(t.active))+'</dl><p>Net change is calculated per parcel with a known count. Inclusionary housing stays in the total.</p></details>':'');
  }

  function schedule(p, settings) {
    const v=p.value, a=v.plan;
    if (!a) return warning('No estimate for this site. A missing estimate does not mean zero homes.')+
      '<ul>'+notes(p).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
    const floorCount=a.floors.length;
    const tiers=p.plans.map((t,i)=>'<button data-pick="'+i+'" aria-pressed="'+(i===v.index)+'"><b>'+t.stories+
      ' stories · '+t.height+' ft</b><span>'+fmt(v.options[i].homes)+' homes</span><small>'+sizeLabel(t)+(v.options[i].threshold && !(t.flags&2)?' · Inclusionary by size':'')+'</small></button>').join('');
    const conditions = [];
    if (v.inclusionary) {
      conditions.push('The '+(a.flags&2?'height condition':'project size')+' triggers the inclusionary screen. Reserve about <b>'+
        area(v.affordable)+'</b> of dwelling area for affordable homes (20%, §11.203). These homes count toward the total.');
    }
    if (a.active) conditions.push('Reserve '+area(a.active)+' for active uses, using 60% of the ground floor within 50 ft of a primary street.');
    if (a.court) conditions.push('The open area includes a '+area(a.court)+' private garden. Verify permeability, slope and access.');
    if (a.public) conditions.push('The open area includes '+area(a.public)+' with public access.');
    if (a.site) conditions.push('The first layout reached 25,000 ft². We keep at least 15% open for the §19.59 screen, even if that shrinks it below the threshold. Check §19.52 abutter and façade limits separately.');
    if (p.zone==='C-1' && (p.area>=5000)!==((p.land||p.area)>=5000)) conditions.push('GIS and land-use areas fall on opposite sides of 5,000 ft². Confirm area before assuming six stories.');
    if (p.near) conditions.push('Check the 50 ft band and the site’s April 27, 2026 frontage.');
    if (p.partial) conditions.push('At least one taller layout did not fit the modeled floor plates.');
    if (p.sliver) conditions.push('There is a small additional district contact. Verify the boundary.');
    return '<div class="stats">'+stat('Homes today',fmt(p.units))+stat('Modeled',fmt(v.homes))+stat('Net change',change(v.delta))+'</div>'+
      (v.large ? warning((v.residential>=75000?'This design':'A design on this lot')+' reaches 75,000 ft² of housing. Check Project Review Special Permit and traffic-study requirements under §§19.22–23, credits and mixed uses. '+(v.included?'Included by your settings.':'Outside the selected totals.')):'')+
      (p.crossing ? warning('A mapped building '+(p.crossing==='edge'?'edges across':'straddles')+' a parcel line. This design assumes the lot can be cleared separately. '+
        (v.included?'Included by your overlap setting.':'This lot is outside the selected totals.')):'')+
      '<div class="tiers">'+tiers+'</div>'+
      '<h3>Where the number comes from</h3><dl>'+
      info('Mapped lot',area(p.area))+info('Left open at ground level',area(a.open))+
      info('Ground floor',area(a.floors[0]))+info(floorCount+' floors combined',area(v.gross))+
      (a.active?info('Active uses','−'+area(a.active)):'')+info('For housing',area(v.residential))+
      info('Inside homes at '+settings.efficiency+'%',area(v.net))+'</dl>'+
      '<p class="math">'+area(v.net)+' ÷ '+area(settings.size)+' ≈ <b>'+fmt(v.homes)+' whole homes</b></p>'+
      '<p class="muted">Rounded down after subtracting walls, halls and services. Individual rooms and exits need a design.</p>'+
      '<details><summary>See all '+floorCount+' floors</summary><div class="floors">'+
      a.floors.map((ft,i)=>'<div><span>'+ (i+1)+'</span><i style="width:'+Math.max(1,100*ft/a.floors[0])+'%"></i><b>'+area(ft)+'</b></div>').reverse().join('')+
      '</div><p>Gross area before deductions. Walk shows the larger height and yard envelope.</p></details>'+
      '<h3>What this design depends on</h3><p>§ '+esc(p.section)+' · '+a.space+'% open space in this calculation. Cool Score target ≈ '+area(a.cool)+' of weighted cooling area. Check the site plan.</p>'+
      (conditions.length?'<ul>'+conditions.map(s=>'<li>'+s+'</li>').join('')+'</ul>':'')+
      '<p class="muted">Confirm zoning lots, access, prior approvals and environmental constraints. This is one design, not a legal maximum.</p>';
  }
  function detail(p,settings) {
    const loc=encodeURIComponent(p.loc);
    $('live').textContent=describe(p);
    return '<div class="crumb">'+action('back','← All parcels')+action('copy',location.protocol==='file:'?'Copy parcel ID':'Copy link')+'</div>'+
      '<h2>'+esc(label(p))+'</h2><p class="muted">'+esc(p.zones.join(' / ')||p.zone)+' · Map–lot '+esc(p.ml)+' · '+area(p.area)+'</p>'+
      '<div class="refs"><a href="'+root+'walk.html?envelope=compare#'+loc+'">Compare in 3D ↗</a><a href="'+root+'lots/#'+loc+'">Check zoning →</a></div>'+
      schedule(p,settings)+'<details><summary>Parcel record</summary><dl>'+info('Land use',esc(p.use || 'Unknown'))+info('GIS area',area(p.area))+
      info('City land-use area',p.land?area(p.land):'Unknown')+info('Mapped frontage',p.front==null?'Unknown':fmt(p.front)+' ft')+
      info('Overlay / plan',esc([...p.overlays,...p.pud].join(', ') || 'None mapped'))+'</dl><p class="muted">'+esc(p.loc)+'<br>'+esc(p.gid)+'</p></details>';
  }

  function refresh(keep=false) {
    const settings=getSettings();
    $('sq').value=area(settings.size);
    $('pct').value=settings.efficiency+'%';
    const zone=$('zone').value;
    rows=zone?all.filter(p=>p.zone===zone):all;
    for (const p of rows) {
      p.value=cap.evaluate(p,settings,p===selected?custom:undefined);
      p.result=p.value.status;
    }
    map.filter(rows);
    const scroll=d.scrollTop;
    const opened=keep?[...d.querySelectorAll('details[open]')].map(e=>e.querySelector('summary').textContent):[];
    d.innerHTML=selected?detail(selected,settings):overview(settings);
    for (const e of d.querySelectorAll('details')) e.open=opened.includes(e.querySelector('summary').textContent);
    d.scrollTop=keep?scroll:0;
    $('legend').innerHTML=selected?
      (selected.plans.length?'<span><i class="plan"></i>Proposed footprint</span>':'')+
      '<span><i style="background:#405b66"></i>Today</span><span><i style="background:#1268ae"></i>Street edge</span>':
      '<b>Net homes</b>'+Object.keys(colors).filter(k=>k!=='unknown' && (k!=='separate'||!includeCrossing||!includeLarge))
        .map(k=>'<span><i style="background:'+colors[k]+'"></i>'+names[k]+'</span>').join('');
    if (!$('listing').hidden) renderRows();
  }
  function sync(push=false) {
    const params=new URLSearchParams(), s=getSettings();
    if (s.size!==900) params.set('size',s.size);
    if (s.efficiency!==80) params.set('eff',s.efficiency);
    if (s.conditional) params.set('height','more');
    if (includeLarge) params.set('large','1');
    if (includeCrossing) params.set('overlaps','1');
    if ($('zone').value) params.set('zone',$('zone').value);
    if (selected && custom!=null) params.set('plan',custom);
    const url=new URL(location.href);
    url.search=params.toString();
    url.hash=selected?selected.loc:'';
    if (url.href!==location.href) history[push?'pushState':'replaceState'](null,'',url);
  }
  function select(p, push=true) {
    selected=p;
    custom=undefined;
    input.value='';
    closeMenu();
    if (p && p.zone!==$('zone').value) $('zone').value='';
    page=0;
    showList(false);
    refresh();
    map.show(p);
    sync(push);
    if (matchMedia('(max-width: 850px)').matches) {
      $('explore').scrollIntoView({block:'start'});
    }
    d.focus({preventScroll:true});
  }
  function fromURL() {
    const q=new URLSearchParams(location.search);
    $('size').value=q.get('size')||900;
    $('efficiency').value=q.get('eff')||80;
    tier(q.get('height')==='more'?'more':'base').checked=true;
    includeCrossing=q.get('overlaps')==='1';
    includeLarge=q.get('large')==='1';
    selected=lookup.get(location.hash.slice(1));
    $('zone').value=q.get('zone')||'';
    if ($('zone').selectedIndex<0 || (selected && selected.zone!==$('zone').value)) $('zone').value='';
    custom=selected && q.has('plan') && selected.plans[q.get('plan')] ? Number(q.get('plan')) : undefined;
    page=0;
    showList(false);
    refresh();
    map.show(selected);
  }
  function closeMenu() {
    active=-1;
    ranked=[];
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded','false');
    menu.hidden=true;
  }
  function search() {
    const key=norm(input.value);
    if (!key) return closeMenu();
    const best=[],prefix=[],other=[];
    for (const p of all) {
      if (p.terms.includes(key)) best.push(p);
      else if (p.terms.some(t=>t.startsWith(key))) prefix.push(p);
      else if (other.length<10 && p.terms.some(t=>t.includes(' '+key))) other.push(p);
    }
    ranked=[...best,...prefix,...other].slice(0,9);
    active=-1;
    menu.innerHTML=ranked.map((p,i)=>'<button type="button" id="hit'+i+'" role="option" data-go="'+p.loc+'" aria-selected="false" tabindex="-1">'+esc(label(p))+'<small>'+esc(p.ml+' · '+p.zone)+'</small></button>').join('')||'<p>No matching lot. Try a street name or map–lot.</p>';
    input.setAttribute('aria-expanded','true');
    input.removeAttribute('aria-activedescendant');
    menu.hidden=false;
  }
  function download() {
    const settings=getSettings();
    const fields=['parcel_globalid','loc_id','map_lot','address','zone','included','reason','crossing','large_site','listed_homes','modeled_homes','net_change',
      'size_net_ft2','efficiency_pct','height_mode','stories','height_limit_ft','lot_ft2','open_ft2','private_ft2','public_ft2',
      'floor_areas_ft2','gross_ft2','active_ft2','housing_gross_ft2','living_ft2','inclusionary','affordable_net_ft2','cool_target','section','link'];
    const records=rows.map(p=>{
      const v=p.value, plan=v.plan;
      return [p.gid,p.loc,p.ml,label(p),p.zone,v.included,notes(p).join(' ')||v.excluded.join(' / '),p.crossing,v.large,
        p.units,v.homes,v.delta,settings.size,settings.efficiency,settings.conditional?'include conditional':'base',plan?.stories,plan?.height,
        p.area,plan?.open,plan?.court,plan?.public,plan?.floors.join('|'),v.gross,plan?.active,v.residential,v.net,v.inclusionary,v.affordable,plan?.cool,p.section,
        (location.protocol==='file:'?'':location.origin+location.pathname)+'?size='+settings.size+'&eff='+settings.efficiency+'&height='+
        (settings.conditional?'more':'base')+'&overlaps='+Number(settings.crossing)+'&large='+Number(settings.large)+(plan?'&plan='+v.index:'')+'#'+p.loc];
    });
    const quote=x=>{
      if (typeof x==='string' && /^\s*[=+@\-\t\r]/.test(x)) x="'"+x;
      if (typeof x==='number') x=+x.toFixed(4);
      return '"'+String(x??'').replaceAll('"','""')+'"';
    };
    const text=[fields,...records].map(row=>row.map(quote).join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
    a.download='cambridge-capacity-'+(settings.conditional?'conditional':'base')+'.csv';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  input.oninput=search;
  input.onfocus=search;
  input.onkeydown=e=>{
    if (e.key==='Escape') {closeMenu();return;}
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    if (menu.hidden) search();
    if (!ranked.length) return;
    e.preventDefault();
    active=(active+(e.key==='ArrowDown'?1:active<0?0:-1)+ranked.length)%ranked.length;
    for (const [i,child] of [...menu.children].entries()) child.setAttribute('aria-selected',String(i===active));
    input.setAttribute('aria-activedescendant','hit'+active);
    $('hit'+active).scrollIntoView({block:'nearest'});
  };
  $('search').onsubmit=e=>{
    e.preventDefault();
    if (!ranked.length) search();
    if (ranked.length) select(ranked[Math.max(0,active)]);
  };
  document.addEventListener('focusin',e=>{if (!$('search').contains(e.target)) closeMenu()});
  document.addEventListener('pointerdown',e=>{if (!$('search').contains(e.target)) closeMenu()});
  document.addEventListener('click',async e=>{
    const b=e.target.closest('button');
    if (!b) return;
    const key=b.dataset.go;
    if (key==='back') select(null);
    else if (key==='copy') {
      const url=location.protocol==='file:'?selected.loc:location.href;
      try {await navigator.clipboard.writeText(url); b.textContent='Copied';}
      catch {window.prompt('Copy this value',url);}
    } else if (lookup.has(key)) select(lookup.get(key));
    else if (b.dataset.pick!=null) {
      const index=+b.dataset.pick;
      tier(index===0?'base':'more').checked=true;
      custom=index;
      refresh(true);sync();
      d.querySelector('[data-pick="'+index+'"]').focus({preventScroll:true});
    }
  });
  d.onchange=e=>{
    const id=e.target.id;
    if (id==='include'||id==='large') {
      if (id==='include') includeCrossing=e.target.checked;
      else includeLarge=e.target.checked;
      refresh(true);sync();
      $(id).focus({preventScroll:true});
    }
  };
  $('zone').onchange=()=>{
    selected=null;custom=undefined;page=0;refresh();map.show(null);sync();
  };
  $('options').oninput=e=>{
    if (e.target.name==='tier') custom=undefined;
    refresh(true);sync();
  };
  $('reset').onclick=()=>{
    $('size').value=900;$('efficiency').value=80;tier('base').checked=true;
    includeCrossing=false;includeLarge=false;custom=undefined;refresh(true);sync();
  };
  $('list').onclick=()=>showList($('listing').hidden);
  $('prev').onclick=()=>{page--;renderRows();$('rows').scrollTop=0};
  $('next').onclick=()=>{page++;renderRows();$('rows').scrollTop=0};
  $('csv').onclick=download;
  window.addEventListener('popstate',fromURL);
  window.addEventListener('hashchange',()=>{if (selected?.loc!==(location.hash.slice(1)||undefined)) fromURL()});
  $('search').querySelector('button').disabled=false;
  for (const id of ['query','options','zone','list','csv']) $(id).disabled=false;
  fromURL();
})().catch(error=>{
  console.error(error);
  document.getElementById('report').textContent='Could not open the map. Reload in a current browser with JavaScript and gzip decompression enabled.';
});
