/* Open Cambridge · Every Lot. All searches and calculations stay in this tab. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const statuses = {flag:'Possible mismatch',review:'Needs review',match:'No mismatch found',outside:'Other land'};
  const reasons = {front:'Front yard',side:'Side yard',rear:'Rear yard',height:'Building height',stories:'Story count',
                   use:'Principal use',frontage:'Street frontage',spacing:'Building spacing',far:'Floor area ratio',open:'Open ground',permeable:'Permeable area'};
  const colors = Object.keys(statuses);
  const recordKeys = new Set(['planning-board','bza','development-log','article-22']);
  const rulePages = [23,27,49,53,87,117,161,173,179,183,193,223,231,335,361,373,379,445,447,477,585,597,619];
  const anchors = ['PR','DE','ZODI','USRE','DEST','OFSTPALORENICULACOTHTR','SIIL','NO','PRAD','APVASPPE','SPRE',
    'PLUNDE','PLUNDEDI','MIUSDEDIKECE','CAREDEDI','NOPOREOFBUDI','SPBUOFINDI','','PRRE','OVDI','TRDERIRE','SUDEDE','STURAG'];
  const ordinance = page => {
    const number = rulePages.filter(p=>p<=page).length;
    return 'https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART'+number+'.000'+anchors[number-1];
  };
  const esc = value => String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const link = (href,label) => '<a target="_blank" rel="noopener" href="'+esc(href)+'">'+esc(label)+' ↗</a>';
  const count = value => Math.round(value).toLocaleString('en-US');
  const lotName = p => p.address || p.aliases[0] || (p.ml && p.ml!=='-'?'Map–lot '+p.ml:p.loc);
  const lotTag = p => p.zones.join(' / ')+' · '+(p.ml==='-'?p.loc:p.ml);
  const badge = result => '<span class="badge" data-result="'+result+'">'+statuses[result]+'</span>';
  const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\d]+/gu,' ').trim()
    .replace(/\bmass\b/g,'massachusetts').replace(/\bavenue\b/g,'ave').replace(/\bstreet\b/g,'st')
    .replace(/\broad\b/g,'rd').replace(/\bplace\b/g,'pl').replace(/\bsquare\b/g,'sq')
    .replace(/\bdrive\b/g,'dr').replace(/\bterrace\b/g,'ter').replace(/\bmount\b/g,'mt')
    .replace(/\bparkway\b/g,'pkwy').replace(/\bcourt\b/g,'ct').replace(/ cambridge( ma)?( 021\d\d)?$/,'');
  const option = (value,text) => new Option(text,value);
  const small = () => matchMedia('(max-width:850px)').matches;
  const panel = $('report'), query = $('query'), menu = $('suggestions');
  const root = location.protocol==='file:' ? 'https://burhanazeem.github.io/open-cambridge/' : '../';
  let data, lots, locs, map, results, selected, filter='', page=0, suggestions=[], active=-1;
  let searched=null, searchText='', returnList=false;
  const rowSize=40;
  const checks = p => p.checks.map(values=>Object.fromEntries(data.keys.map((k,i)=>[k,data.strings[values[i]]])));
  const flags = p => p.checks.filter(c=>data.strings[c[2]]==='flag').map(c=>data.strings[c[0]]);
  const lotButton = (p,title='',description='') => '<button class="case" data-lot="'+esc(p.loc)+'"><span>'+
     esc(title||lotName(p))+'<small>'+esc(description||lotTag(p))+'</small></span><span aria-hidden="true">→</span></button>';

  function citySummary() {
    const rows = lots.filter(accept);
    const counts = colors.map(k=>rows.filter(x=>x.result===k).length);
    const filtered = $('zone').value || $('reason').value || filter || searched;
    const searchLabel = searched?'<button class="link clear" data-action="clear">Clear “'+esc(searchText)+'” ×</button>':'';
    const stats = colors.map((k,i)=>'<button class="counter" data-result="'+k+'" aria-pressed="'+(filter===k)+'"><i></i>'+
       statuses[k]+'<b>'+count(counts[i])+'</b></button>').join('');
    const bar = colors.map((k,i)=>counts[i]?'<span data-result="'+k+'" style="flex:'+counts[i]+'"></span>':'').join('');
    const samples = [
      ['F_761436_2955031','Three yard measurements fall short'],
      ['F_755629_2969907','Why a side yard under five feet can fit'],
      ['F_767688_2960762','One building lot, two districts']
    ].map(([id,text])=>lotButton(locs.get(id),'',text)).join('');
    panel.innerHTML = '<div class="eyebrow">'+(filtered?'Current selection':'Cambridge, MA')+'</div>'+
      '<h2>'+count(results.length)+' '+(results.length===1?'parcel':'parcels')+'</h2>'+
      searchLabel+'<p class="sub">'+(results.length?'Choose a lot to see its measurements, zoning rules and possible exceptions.':'No parcels match these filters. Try another district or reset the map.')+'</p>'+
      (filter?'<p class="tip">Showing '+statuses[filter].toLowerCase()+'. Choose a different result below or click the same one to clear it.</p>':'')+
      '<div class="distribution" aria-hidden="true">'+bar+'</div>'+stats+
      '<p class="tip">A mismatch means the mapped building may fall short under today’s rules. Lawful existing buildings can be protected.</p>'+
      '<div class="cases"><h3>'+(filtered?'In this selection':'Start with an example')+'</h3>'+
      (filtered?results.slice(0,4).map(p=>lotButton(p)).join(''):samples)+'</div>'+
      '<div class="actions"><button data-action="list">Browse the list →</button><button data-action="csv">Export CSV ↓</button></div>';
    panel.scrollTop=0;
  }

  function group(title,rows,type,open=false) {
    if (!rows.length) return '';
    const pieces=rows.map(r=>{
      const yard = selected.gaps[r.key];
      const actual = r.actual?'<span>'+esc(r.actual)+'</span>':'';
      const required = r.required?'<span>'+esc(r.required)+'</span>':'';
      const source = r.url && r.url.startsWith('https://') ? link(r.url,recordKeys.has(r.key)?'Open record':['existing','rebuild'].includes(r.key)?'State law':'Source') : '';
      const cite = recordKeys.has(r.key) ? esc(r.cite)+' ' : link(ordinance(r.page),r.cite+' · p. '+r.page);
      return '<section class="rule" data-key="'+esc(r.key)+'"><h3>'+esc(r.label)+'</h3>'+
        '<div class="pair">'+actual+required+'</div><p>'+esc(r.detail)+'</p>'+cite+source+
        (yard?'<button class="link" data-measure="'+r.key+'">Show this distance on the map</button>':'')+'</section>';
    });
    return '<details class="group" data-result="'+type+'"'+(open?' open':'')+'><summary>'+esc(title)+' · '+rows.length+
           '</summary>'+pieces.join('')+'</details>';
  }

  function evidence(p) {
    const rows = p.rows.map(([i,id,kind,share])=>'<li>'+link(root+'baseline.html#lot='+p.loc+'&row='+i+'&dates=1',
      'Row '+i+' · '+id)+'<br>'+esc(kind)+' · '+share+'% of outline on parcel</li>').join('');
    const neighbors = p.neighbors.map(([id,d])=>lotButton(locs.get(id),'',d.toFixed(1)+' ft to this street')).join('');
    let html='<details class="sources"><summary>Measurements and sources</summary><p>Parcel '+esc(p.ml)+' · '+
      esc(p.loc)+'</p><code>'+esc(p.gid)+'</code>';
    if (p.aliases.length) html+='<p>Also listed as '+esc(p.aliases.join(', '))+'</p>';
    if (p.overlays.length || p.pud.length) html+='<p>Overlay and plan labels — '+esc([...new Set([...p.overlays,...p.pud])].join(' · '))+'</p>';
    html+='<p>'+esc(p.use||'Use unknown')+' · CDD '+esc(p.code||'unknown')+
      '<br>'+count(p.area)+' ft² mapped'+(p.land?' · '+count(p.land)+' ft² land record':'')+'<br>'+
      count(p.footprint)+' ft² mapped footprint · '+p.open_pct.toFixed(1)+'% unbuilt</p>'+
      '<p>Peak '+(p.height?p.height+' ft':'unavailable')+' · Assessor stories '+(p.stories||'unknown')+
      (p.year?' · Built '+p.year:'')+'</p>';
    if (rows) html+='<h3>Building records</h3><ul>'+rows+'</ul>';
    if (neighbors) html+='<h3>Adjacent front yards</h3>'+neighbors;
    return html+'<p>'+link(root+'data/parcel-district-intersections.csv','District intersections')+'<br>'+
      link('https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_landusefy2027','FY2027 land use')+'<br>'+
      link('https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_buildings','Building outlines')+
      '</p></details>';
  }

  function lotReport(p) {
    const items=checks(p);
    const concerns=items.filter(c=>c.status==='flag');
    const unresolved=items.filter(c=>c.status==='review');
    const differences=unresolved.filter(c=>p.verify.includes(c.key));
    const passed=items.filter(c=>c.status==='pass');
    const records=items.filter(c=>recordKeys.has(c.key));
    const other=items.filter(c=>c.status==='info' && !recordKeys.has(c.key) && !['cool','rectangle'].includes(c.key));
    const rectangle=items.find(c=>c.key==='rectangle');
    const planExample=rectangle?'<div class="ground"><h3>'+esc(rectangle.label)+' · '+esc(rectangle.actual)+'</h3><p>'+
      esc(rectangle.required)+' for the private-space test</p><p>'+esc(rectangle.detail)+'</p>'+
      '<button class="link" data-action="ground" aria-pressed="false">Show this rectangle on the map</button> · '+
      link(ordinance(rectangle.page),rectangle.cite)+'</div>':'';
    const cool=items.find(c=>c.key==='cool');
    const intro={
      flag:concerns.length+' possible '+(concerns.length===1?'mismatch':'mismatches')+' for new construction. Check exceptions, permits and any protected existing conditions.',
      match:'No mismatch in the mapped checks. '+unresolved.length+' other checks need evidence. This is not a determination of legal status.',
      review:'The map cannot settle this lot. Check '+unresolved.slice(0,2).map(r=>r.label.toLowerCase()).join(' and ')+' before drawing conclusions.',
      outside:'This feature is outside the building-lot screen.'
    };
    const nearby = p.loc==='F_755629_2969907'?'F_755631_2969872':p.loc==='F_755631_2969872'?'F_755629_2969907':'';
    panel.innerHTML='<div class="subhead"><button class="link" data-action="back">← All results</button>'+badge(p.result)+'</div>'+
      '<h2>'+esc(lotName(p))+'</h2><p class="sub">'+esc(p.use||p.kind||'Unclassified')+' · Map–lot '+esc(p.ml)+'</p>'+
      '<div class="summary"><div><small>District</small><b>'+esc(p.zone)+(p.zones.length>1?' + '+(p.zones.length-1):'')+'</b></div>'+
      '<div><small>Lot area</small><b>'+count(p.area)+' ft²</b></div><div><small>Homes listed</small><b>'+esc(p.units??'Unknown')+'</b></div></div>'+
      '<p class="scope">'+esc(intro[p.result])+'</p>'+
      (concerns.length>1?'<div class="shortfalls">'+concerns.map(r=>'<button class="link" data-check="'+r.key+'">'+
        esc(r.label)+'<span>'+esc(r.actual)+' / '+esc(r.required)+'</span></button>').join('')+'</div>':'')+
      (differences.length?'<p class="tip">These measurements differ from a reference limit. Verify the lot, rule and exceptions before counting a mismatch.</p>'+
        '<div class="shortfalls">'+differences.map(r=>'<button class="link" data-check="'+r.key+'">'+esc(r.label)+'<span>'+
        esc(r.actual)+' / '+esc(r.required)+'</span></button>').join('')+'</div>':'')+
      (cool?'<button class="link try" data-action="plan">Try a project or check an exception ↓</button>':'')+
      (p.lines.length?'<div class="tip">Blue edges face a street. Dark shapes mark main buildings.'+(p.district_shapes?' Purple dashes show district boundaries.':'')+'</div>':'')+
      (nearby?lotButton(locs.get(nearby),'Compare '+lotName(locs.get(nearby)),'Same block, different side-yard result'):'')+
      (p.band_shapes?.length?'<button class="link" data-action="band" aria-pressed="false">Show the 25 ft band</button>':'')+
      group('Possible mismatches',concerns,'flag',true)+
      group('Needs verification',unresolved,'review',p.result==='review' || p.result==='outside')+
      group('Fits the checked rule',passed,'pass',p.result==='match')+
      group('Permit and project records',records,'info')+
      (cool?'<section id="tools" tabindex="-1"><h3>Test a plan</h3><p class="tip">Use measurements from your plans. These worksheets stay in this tab and reset when you change lots. They leave the map results unchanged.</p><div id="yards"></div><div id="existing"></div>'+planExample+'<div id="space"></div><div class="rule"><h3>Cool Score</h3><div class="pair"><span>'+esc(cool.required)+'</span></div><p>'+esc(cool.detail)+'</p>'+
        link(ordinance(cool.page),cool.cite)+' '+link(cool.url,'City guidance')+'</div><div id="cool"></div><div id="more"><h3>More site rules</h3><div id="permits"></div><div id="rental"></div><div id="signs"></div><div id="garden"></div><div id="energy"></div></div></section>':'')+
      group('Other rules and project triggers',other,'info')+evidence(p)+
      '<div class="actions">'+link(root+'baseline.html#lot='+p.loc,'Atlas')+link(root+'walk.html#'+p.loc,'Walk')+
      '<button data-action="copy">Copy '+(location.protocol==='file:'?'parcel ID':'link')+'</button><button data-action="print">Print</button></div>'+
      '<p class="tip">December 2026 GIS · November 2026 ordinance. Confirm current rules with Inspectional Services.</p>';
    if (cool) {
      const facts = {lotArea:p.area, openPercent:p.target, zone:p.zones.length===1?p.zone:"", units:p.units, stories:p.stories, footprint:p.footprint};
      window.CoolScore.mount($('cool'), facts);
      window.SiteReview.mount($('cool'), p, data.projectRules);
      window.OpenSpace.mount($('space'), facts);
      window.ExistingReview.mount($('existing'), p);
      window.YardTest.mount($('yards'), p, data.base);
      window.RecordReview.mount($('permits'),p);
      window.RentalReview.mount($('rental'),p);
      window.SignReview.mount($('signs'),p);
      window.GardenReview.mount($('garden'),p);
      window.EnergyReview.mount($('energy'),p,data.base);
    }
    panel.scrollTop=0;
  }

  function toggleList(show) {
    $('listing').hidden=!show;
    $('mapFrame').hidden=show;
    $('listTab').setAttribute('aria-pressed',show);
    $('mapTab').setAttribute('aria-pressed',!show);
    if (show) renderList();
    else map.resize();
  }
  function renderList() {
    const pages=Math.max(1,Math.ceil(results.length/rowSize));
    $('listCount').textContent=count(results.length)+' parcels';
    $('rows').innerHTML=results.slice(page*rowSize,(page+1)*rowSize).map(p=>{
      const warnings=p.issues.map(x=>reasons[x]||x).join(', ')+
        (p.verify.length?(p.issues.length?' · ':'')+'Verify '+p.verify.map(x=>reasons[x].toLowerCase()).join(', '):'');
      return '<button class="listrow" data-lot="'+p.loc+'"><span>'+esc(lotName(p))+'<small>'+esc(lotTag(p))+
        (warnings?' · '+esc(warnings):'')+'</small></span>'+badge(p.result)+'</button>';
    }).join('')||'<p>No matches. Reset the filters to see the city.</p>';
    $('which').textContent=(page+1)+' / '+pages;
    $('prev').disabled=page===0; $('next').disabled=page+1===pages;
    $('listing').scrollTop=0;
  }
  function accept(p) {
    const z=$('zone').value, reason=$('reason').value;
    return (!searched || searched.has(p)) && (!z || p.zones.includes(z)) && (!reason || (reason==='split'?p.zones.length>1:
      reason==='verify'?p.verify.length>0:reason.startsWith('verify-')?p.verify.includes(reason.slice(7)):p.issues.includes(reason)));
  }
  function applyFilters() {
    results=lots.filter(p=>accept(p) && (!filter || p.result===filter));
    page=0;
    map.filter(results);
    $('mapCount').textContent=count(results.length)+' parcels';
    document.querySelectorAll('.legend button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.result===filter));
    if (!$('listing').hidden) renderList();
  }
  function closeMenu() {
    menu.hidden=true;query.setAttribute('aria-expanded','false');query.removeAttribute('aria-activedescendant');
    active=-1;
  }
  function setSelection(p, updateHash=true) {
    closeMenu();
    if (p && !results.includes(p)) {
      searched=null;searchText='';
      $('zone').value=$('reason').value=filter='';applyFilters();
    }
    if(p&&!selected) returnList=!$('listing').hidden;
    selected=p;
    if (p) toggleList(false);
    map.show(p);
    query.value=p?lotName(p):searchText;
    if (p) lotReport(p);else citySummary();
    const hash=p?'#'+p.loc:'';
    if (updateHash && location.hash!==hash) {
      try { history.pushState(null,'',location.href.split('#')[0]+hash); }
      catch {location.hash=hash}
    }
    $('notice').textContent=p?lotName(p)+' · '+statuses[p.result]:count(results.length)+' parcels';
    if (p && small()) $('workspace').scrollIntoView({block:'start'});
    if (p) panel.focus({preventScroll:true});
  }
  function reset() {
    searched=null;searchText='';returnList=false;
    $('zone').value=$('reason').value=filter='';applyFilters();setSelection(null);
  }

  function rank(s) {
    const q=norm(s);
    if (!q) return [];
    const hits=[];
    for (const p of lots) {
      let best=99;
      let text='';
      for (const [name,key] of p.terms) {
        const score=key===q ? 0 : key.startsWith(q+' ') ? 1 : key.startsWith(q) ? 2 : key.includes(' '+q)?3:key.includes(q)?4:99;
        if (score<best) {best=score;text=name}
      }
      if (best<99) hits.push({p,best,text});
    }
    return hits.sort((a,b)=>a.best-b.best || a.p.order-b.p.order);
  }
  function showHits(hits) {
    searchText=query.value.trim();
    searched=new Set(hits.map(h=>h.p));
    $('zone').value=$('reason').value=filter='';
    applyFilters();
    setSelection(null);
    toggleList(true);
    $('listTab').focus({preventScroll:true});
    if (small()) $('workspace').scrollIntoView({block:'start'});
  }
  function suggest() {
    active=-1;
    if (!query.value.trim()) {closeMenu();return}
    const hits=rank(query.value);
    suggestions=hits.slice(0,9);
    menu.innerHTML=suggestions.map(({p,text},i)=>'<div id="s'+i+'" role="option" aria-selected="false" data-index="'+i+'">'+
      esc(text)+'<small>'+(text!==lotName(p)?esc(lotName(p))+' · ':'')+esc(lotTag(p))+'</small></div>').join('') ||
      '<div aria-disabled="true" role="option">No match. Try a street name or map–lot.</div>';
    if (hits.length>1) {
      const i=suggestions.length;
      suggestions.push({all:hits});
      menu.insertAdjacentHTML('beforeend','<div id="s'+i+'" class="allhits" role="option" aria-selected="false" data-index="'+i+'">See all '+count(hits.length)+' results →</div>');
    }
    menu.hidden=false;
    query.setAttribute('aria-expanded','true');
    query.removeAttribute('aria-activedescendant');
    $('notice').textContent=count(hits.length)+' citywide matches';
  }
  function readHash() {
    const id=location.hash.slice(1).replace(/^lot=/,'').split('&')[0];
    const p=locs.get(id);
    setSelection(p||null,false);
    if (id && !p) {
      panel.insertAdjacentHTML('afterbegin','<p role="alert">Parcel not found. Try an address.</p>');
    }
  }
  function saveCsv() {
    const quote=s=>'"'+String(s??'').replaceAll('"','""')+'"';
    const records=[['GlobalID','location','map_lot','address','districts','mapped_sqft','result','possible_mismatches','unresolved_differences','to_verify','passed','scope']];
    for (const p of results) {
      const list=checks(p);
      const labels=status=>list.filter(c=>c.status===status).map(c=>status==='flag'?
        c.label+' · '+c.actual+' vs '+c.required+' ('+c.cite+')':c.label).join(' | ');
      records.push([p.gid,p.loc,p.ml,p.address,p.zones.join(' / '),p.area,statuses[p.result],labels('flag'),
        list.filter(c=>p.verify.includes(c.key)).map(c=>c.label+' · '+c.actual+' vs '+c.required+' ('+c.cite+')').join(' | '),labels('review'),labels('pass'),
        'New-work screen · November 2026 zoning · December 2026 GIS']);
    }
    const csv=records.map(row=>row.map(quote).join(',')).join('\r\n');
    const a=document.createElement('a');
    a.download='Cambridge-Every-Lot.csv';
    a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }
  function useTable() {
    const z=$('useZone').value, s=$('activity').value, corridor=data.corridors?.[z];
    const [page,row]=data.uses[s];
    if (data.special[z]) {
      const [title,detail,cite,anchor]=data.special[z][s];
      $('useResult').innerHTML='<h3>'+esc(data.strings[title])+'</h3><p>'+esc(z)+' · '+esc(data.names[s])+'</p>'+
        '<p>'+esc(data.strings[detail])+'</p><p>Check the governing plan, conditions and all incorporated table notes.</p>'+
        link(ordinance(anchor),data.strings[cite]+' · p. '+anchor);
      window.SpecialUse.mount($('useResult'),z,s);
      window.Transportation.mount($('useResult'),data.transport,z,s);
      return;
    }
    const raw={Y:'Yes',N:'No',S:'SP',P:'PB'}[row[data.columns[z]]];
    const [answer,ni]=data.useCases[z]?.[s] || [raw,-1];
    const label={Yes:'Listed by right',No:'Listed as excluded',SP:'Board of Zoning Appeal special permit',
      PB:'Planning Board special permit',Review:'Check the conditions'};
    const note=data.strings[ni];
    const anchor=corridor?corridor[1]+(answer==='PB'?1:0):page;
    $('useResult').innerHTML='<h3>'+esc(label[answer]||'Check the district rules')+'</h3>'+
      '<p>'+esc(z)+' · '+esc(data.names[s])+'</p>'+(note?'<p>'+esc(note)+'</p>':'')+
      link(ordinance(anchor),'§'+(corridor?corridor[0]:s)+' · p. '+anchor)+
      (corridor?'':'<p>'+link(ordinance(69),'§4.40 footnotes')+'</p>');
    window.SpecialUse.mount($('useResult'),z,s);
    window.Transportation.mount($('useResult'),data.transport,z,s);
  }
  function coverage() {
    const labels=['Scope','Definitions','District boundaries','Allowed uses','Building and lot dimensions',
      'Parking, bikes and loading','Signs and lighting','Existing buildings and uses','Occupancy and enforcement',
      'Appeals, variances and special permits','Special regulations','Planned developments','Planned districts',
      'Kendall Center','Cambridgeport','North Point','Special and corridor districts','Traffic and construction',
      'Project review','Overlay districts','Development rights','Sustainable design','Urban agriculture'];
    labels.forEach((title,i)=>$('article').add(option(i,(i+1)+' · '+title)));
    const render=()=>{
      const n=Number($('article').value);
      const [pages,scope,missing]=data.articles[n];
      $('articleInfo').innerHTML='<h3>Included in the tool</h3><p>'+esc(scope)+'</p>'+
        '<h3>Needs separate review</h3><p>'+esc(missing)+'</p>'+
        link(ordinance(rulePages[n]),'Article '+(n+1)+' · pp. '+pages);
    };
    $('article').value='4';
    $('article').onchange=render;
    render();
    $('articles').hidden=false;
  }
  function init() {
    lots=data.lots;
    coverage();
    const collator=new Intl.Collator('en-US',{numeric:true});
    lots.sort((a,b)=>collator.compare(lotName(a),lotName(b)));
    lots.forEach((p,i)=>{
      p.order=i;
      p.issues=flags(p);
      p.terms=[...new Set([p.address,...p.aliases,p.ml,p.loc,p.gid])].filter(s=>s&&s!=='-').map(s=>[s,norm(s)]);
    });
    locs=new Map(lots.map(p=>[p.loc,p]));
    map=window.createLotMap(data,p=>setSelection(p),lotName,statuses);
    for (const z of [...new Set(lots.flatMap(p=>p.zones))].sort(collator.compare)) {
      $('zone').add(option(z,z));
      if (Object.hasOwn(data.columns,z)||data.corridors?.[z]||data.special[z]) $('useZone').add(option(z,z));
    }
    for (const [s,name] of Object.entries(data.names)) $('activity').add(option(s,name+' · §'+s));
    $('activity').value='4.31.g';
    for (const [k,label] of Object.entries(reasons)) {
      const total=lots.filter(p=>p.issues.includes(k)).length;
      if (total) $('reason').add(option(k,label+' · '+count(total)));
    }
    $('reason').add(option('split','Split districts'));
    const group=document.createElement('optgroup');
    group.label='Unresolved differences';
    group.appendChild(option('verify','All to verify · '+count(lots.filter(p=>p.verify.length).length)));
    for (const [k,label] of Object.entries(reasons)) {
      const total=lots.filter(p=>p.verify.includes(k)).length;
      if (total) group.appendChild(option('verify-'+k,'Verify '+label.toLowerCase()+' · '+count(total)));
    }
    $('reason').appendChild(group);
    $('useZone').onchange=$('activity').onchange=useTable;
    $('uses').onclick=()=>{
      const z=selected?.zone||$('zone').value;
      $('useZone').value=z||'C-1';
      $('useContext').textContent=(!z?'Choose a district for the use schedule.':
        selected?.zones.length>1?'The selected parcel crosses districts. Check each portion separately.':
        selected?.overlays.length||selected?.pud.length?'This parcel also has overlay or plan records. Check the lot report for changes.':'');
      useTable(); $('useDialog').showModal();
    };
    $('zone').onchange=$('reason').onchange=()=>{filter='';applyFilters();setSelection(null)};
    $('reset').onclick=reset;
    $('mapTab').onclick=()=>toggleList(false);
    $('listTab').onclick=()=>toggleList(true);
    $('prev').onclick=()=>{page--;renderList()};
    $('next').onclick=()=>{page++;renderList()};
    $('download').onclick=saveCsv;
    query.oninput=suggest;
    query.onfocus=()=>query.select();
    query.onkeydown=e=>{
      if (e.key==='Escape') {closeMenu();return}
      if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
      e.preventDefault();
      if (menu.hidden) suggest();
      if (!suggestions.length || menu.hidden) return;
      active=active<0?(e.key==='ArrowDown'?0:suggestions.length-1):
         (active+(e.key==='ArrowDown'?1:-1)+suggestions.length)%suggestions.length;
      for (const el of menu.children) el.setAttribute('aria-selected',el.id==='s'+active);
      query.setAttribute('aria-activedescendant','s'+active);
      $('s'+active).scrollIntoView({block:'nearest'});
    };
    $('search').onsubmit=e=>{
      e.preventDefault();
      const chosen=!menu.hidden && active>=0 && suggestions[active];
      if(chosen) return chosen.all?showHits(chosen.all):setSelection(chosen.p);
      const hits=rank(query.value);
      if (hits.length>1 && hits[1].best===hits[0].best && !/^\s*\d+\s/.test(query.value)) showHits(hits);
      else if (hits.length) setSelection(hits[0].p);
      else if (query.value.trim()) suggest();
      else reset();
    };
    document.addEventListener('click',async e=>{
      const el=e.target.closest('button,[data-index]');
      if (!e.target.closest('#search')) closeMenu();
      if (!el) return;
      const d=el.dataset;
      if (d.index!==undefined) {
        const hit=suggestions[Number(d.index)];
        if(hit.all) showHits(hit.all); else setSelection(hit.p);
      }
      else if (d.lot) setSelection(locs.get(d.lot));
      else if (d.result) {
        filter=filter===d.result?'':d.result;
        if (filter && filter!=='flag' && Object.hasOwn(reasons,$('reason').value)) $('reason').value='';
        applyFilters();setSelection(null);
      } else if (d.action==='ground') {
        const show=el.getAttribute('aria-pressed')!=='true';
        el.setAttribute('aria-pressed',show);
        el.textContent=show?'Hide the rectangle':'Show this rectangle on the map';
        toggleList(false);map.rectangle(show);
        if(small()) $('mapFrame').scrollIntoView({block:'center'});
      } else if (d.action==='band') {
        const show=el.getAttribute('aria-pressed')!=='true';
        el.setAttribute('aria-pressed',show);
        el.textContent=show?'Hide the 25 ft band':'Show the 25 ft band';
        toggleList(false);map.band(show);
        if(small()) $('mapFrame').scrollIntoView({block:'center'});
      } else if (d.check) {
        const card=panel.querySelector('.rule[data-key="'+d.check+'"]');
        card.closest('details').open=true;
        card.scrollIntoView({block:'nearest'});
        card.querySelector('a')?.focus({preventScroll:true});
      } else if (d.action==='plan') {
        $('tools').focus({preventScroll:true});
        $('tools').scrollIntoView({block:'start'});
      } else if (d.measure) {
        const was=el.parentElement.hasAttribute('data-focus');
        for (const x of panel.querySelectorAll('[data-measure]')) {
          x.textContent='Show this distance on the map';x.parentElement.removeAttribute('data-focus');
        }
        if (!was) {el.parentElement.setAttribute('data-focus','');el.textContent='Show all yard distances'}
        toggleList(false);map.show(selected,was?'':d.measure);
        if (small()) $('mapFrame').scrollIntoView({block:'center'});
      } else if (d.action==='back') {
        setSelection(null);
        if(returnList) toggleList(true);
        returnList=false;
        if(small()) $('workspace').scrollIntoView({block:'start'});
      } else if (d.action==='clear') {
        searched=null;searchText='';applyFilters();setSelection(null);
      } else if (d.action==='list') {toggleList(true);$('listing').scrollIntoView({block:'nearest'})}
      else if (d.action==='csv') saveCsv();
      else if (d.action==='print') window.print();
      else if (d.action==='copy') {
        const text=location.protocol==='file:'?selected.loc:location.href;
        try {await navigator.clipboard.writeText(text);el.textContent='Copied'}
        catch {el.textContent=text;el.style.overflowWrap='anywhere'}
      }
    });
    window.addEventListener('hashchange',readHash);
    window.addEventListener('beforeprint',()=>{
      const printView=map.printView();
      if(printView && !$('printMap')) {
        printView.id='printMap';
        printView.setAttribute('aria-label','North-up parcel and principal building outlines');
        panel.querySelector('.scope').after(printView);
      }
      for (const d of panel.querySelectorAll('details.group:not([open]),details.sources:not([open])')) {
        d.dataset.print=''; d.open=true;
      }
    });
    window.addEventListener('afterprint',()=>{
      $('printMap')?.remove();
      for (const d of panel.querySelectorAll('[data-print]')) {d.open=false;delete d.dataset.print}
    });
    query.disabled=false;document.querySelector('#search button').disabled=false;
    $('uses').disabled=false;
    applyFilters();readHash();
  }
  $('uses').disabled=true;
  $('method').onclick=()=>$('guide').showModal();
  async function start() {
    const binary=atob(window.everyLotData);
    const bytes=new Uint8Array(binary.length);
    for (let i=0;i<bytes.length;i++) bytes[i]=binary.charCodeAt(i);
    window.everyLotData=null;
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    data=await new Response(stream).json();
    init();
  }
  start().catch(err=>{
    console.error(err);
    panel.innerHTML='<h2>Couldn’t open the map</h2><p role="alert">Use a recent browser and make sure the parcel data is included. You can also open the <a href="'+root+'data/cambridge-parcels-fy2027.csv">source inventory</a>.</p>';
  });
})();
