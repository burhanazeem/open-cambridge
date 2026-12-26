'use strict';
const el = id => document.getElementById(id);
const svg = (parent, type, attrs, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg',type);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  if (text != null) node.textContent = text;
  parent.appendChild(node);
  return node;
};
const path = (parent,d,fill,stroke='none',width=.35) =>
  svg(parent,'path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round'});
function links(parent, items) {
  for (const [key,name] of items) {
    const a = document.createElement('a');
    a.href = BLOCK.refs[key] || key;
    a.textContent = name+' ↗';
    parent.appendChild(a);
  }
}
links(el('utility'),[['sewer_block','Sewer & GeoIndex'],['water_block','Water mains'],['river_2024','Drain profile']]);
links(el('undergroundSheets'),[
  ['river_p5','Symbols · 5'],['river_p6','Mapping quality · 6'],['river_p10','Gas notes · 10'],
  ['river_p40','West sheet · 40'],['river_p41','Power, fiber, TV, fire alarm and gas · 41'],
  ['river_p42','East sheet · 42'],['river_p48','Gas test pits · 48'],['river_p49','Other test pits · 49'],['river_p50','Test pits · 50'],['river_p145','Lighting · 145'],
  ['river_p146','Lighting · 146'],['river_p150','Duct details · 150'],['river_p159','Beacons · 159'],
  ['river_p78','Water · 78'],['river_p36','Inlet rims · 36'],['river_p65','West · 65'],
  ['river_p66','Sewer and drainage · 66'],['river_p67','East · 67'],['river_p70','Pleasant Place · 70'],
  ['river_p160','Beacons east · 160'],['river_p210','Call box · 210'],['river_p219','Irrigation notes · 219'],
  ['river_p223','Irrigation layout · 223'],['river_p227','Wire and trench · 227'],
  ['river_p228','Valves · 228'],['river_p229','Water supply · 229'],['river_2024','2024 drain revision']
]);
links(el('sheets'),[['river_p18','Baseline · 18'],['river_p89','Road · 89'],['river_p146','Lighting · 146'],['river_p159','Paint · 159'],['river_p177','Signs · 177']]);
links(el('past'),[['river_1895','c. 1895'],['river_1920','c. 1920'],['river_2021','2021 ZIP'],['river_p6','Survey notes']]);

const palette = {
  'SW-CONCRETE':'url(#concrete)', 'SW-BRICK':'url(#brick)', 'SW-BITMINOUS':'#a1a498',
  'TREE-WELL':'#8a8254', 'RD-TRAF-ISLAND':'#ded9bc',
};
const names = {
  road:'Road surface', walk:'Sidewalk', drive:'Driveway', curb:'Curb', path:'Footpath',
  porch:'Porch', steps:'Steps', building:'Building footprint', paint:'Paint',
  light:'Light', ramp:'Ramp', inlet:'Catch basin', pole:'Utility pole', hydrant:'Hydrant', tree:'Tree',
};
function record(node, kind, row, value) {
  const label = value==='TREE-WELL' ? 'Tree well' : names[kind];
  node.dataset.ref=kind+'-'+row;
  svg(node,'title',{},label+' · '+(row+1));
  node.addEventListener('click', () => {
    const [layer,date,source]=BLOCK.sources[kind];
    const field = {building:'Building ID',tree:'Trunk diameter (inches)',light:'Lamps',
      ramp:'Material code',inlet:'Water type',hydrant:'Lifecycle code'}[kind] || 'Type';
    describe('City GIS / '+date,label+' · row '+(row+1),
      layer+' · '+(value ? field+' '+value+'. ' : '')+'Row in the dated source. Check the layer date before comparing with the plan.',
      [[source,'City metadata'],...(kind==='building' && BLOCK.inspect[row+1]?
        [[BLOCK.inspect[row+1],'Open footprint']]:[])],node);
  });
}
const fills={road:'#657278',walk:'#e2dcc9',drive:'#b6b6a8',path:'#dcd7c5',
  porch:'#c7ab89',steps:'url(#steps)',building:'url(#roof)',curb:'none'};
for (const [kind,color] of Object.entries(fills)) {
  for(const [row,type,paths] of BLOCK.features[kind]) {
    const d=paths.join(' ');
    if (kind==='building') path(el('base'),d,'#4a554835').setAttribute('transform','translate(2 3)');
    const line={curb:'#f6eccc',road:'#4a5653',building:'#756f60'}[kind]||'#928875';
    const node=path(el('base'),d,palette[type]||color,line,kind==='curb'?.6:.33);
    record(node,kind,row,type);
  }
}
for (const [row,tag,lines] of BLOCK.features.paint) {
  const node=svg(el('gis'),'g',{});
  for(const d of lines) path(node,d,d.endsWith('Z')?'#fdfbf0':'none','#fdfbf0',d.endsWith('Z')?.06:.43);
  record(node,'paint',row,tag);
}

// Selected markings from TR-1.05, p. 159. Station 32+00 is x=50, 37+00 is x=550.
// These are hand readings in feet, not an installation survey or a trace of each post.
function design() {
  const g=el('design'), ivory='#fffdef';
  const line=(d,width=.36)=>path(g,d,'none',ivory,width);
  for(const [x,end] of [[0,92],[172,287],[324,370],[429,498],[508,518],[528,538],[573,600]]) {
    svg(g,'rect',{x,y:0,width:end-x,height:11,fill:'#b74538'});
  }
  for(const x of [261,438,581]) {
    const t=svg(g,'g',{transform:'translate('+x+' 5.5) rotate(-90)'});
    for(const [i,label] of ['BUS','ONLY'].entries()) svg(t,'text',{x:0,y:i*6-1,
      'text-anchor':'middle','font-size':5,textLength:8,'lengthAdjust':'spacingAndGlyphs',
      'font-weight':750,fill:ivory},label);
  }
  for(const x of [295,546]) {
    svg(g,'rect',{x,y:13,width:20,height:5,fill:'#187250'});
    for(const offset of [0,5]) line('M'+x+' '+(13+offset)+'h20',.4);
    const bike=svg(g,'g',{transform:'translate('+(x+5)+' 15.6)'});
    for(const cx of [-1.7,1.7])svg(bike,'circle',{cx,cy:.65,r:1.05,fill:'none',stroke:ivory,'stroke-width':.28});
    line('M'+(x+10)+' 15.5h6 m-2 -1.2 l2 1.2 -2 1.2',.5);
    path(bike,'M-1.7 .65L-.5 -1 .15 .65H-1.7M.15 .65L1.1 -.6 1.7 .65M1.1 -.6L.8 -1.4H.2M-1.1 -1H.1','none',ivory,.3);
  }
  line('M0 0H92M172 0H287M324 0H370M429 0H498M0 -10.5H92M172 -10.5H370M429 -10.5H503');
  line('M287 0H324M498 0H573').setAttribute('stroke-dasharray','3 5');
  for(const [x,y,n,angle] of [[122,0,7,-5],[166,0,7,5],[423,0,6,0],
    [145,-23,6,90],[399,-21,5,90],[304,22,5,90],[557,25,5,90],[290,32,3,66],[311,34,3,66]]) {
    const crossing=svg(g,'g',{transform:'translate('+x+' '+y+') rotate('+angle+')'});
    for(let i=0;i<n;i++)svg(crossing,'rect',{x:-5,y:(i-(n-1)/2)*4-1,width:10,height:2,fill:ivory});
  }
  for(const x of [94,372])for(let y=-9;y<=9;y+=2.3)path(g,'M'+x+' '+y+'l-3 1 3 1Z',ivory);
  for(const x of [503,523])path(g,'M'+(x-4)+' 3 q5 0 5 4 h-2 l3 3 3-3 h-2 q0-6-7-6Z',ivory);
  for(const x of [123,164,204,223,422])line('M'+(x-4)+' 12.8h8 M'+(x-4)+' 18h8',1.1);
  g.addEventListener('click',()=>describe('2022 / Design only','Crossings and bus lane',
    'Selected marking positions are approximate readings from TR-1.05. The 11 ft bus lane, transverse crossings and green bike crossings are overlaid on GIS pavement. Confirm the current layout in the field.',
    [['river_p159','Traffic plan'],['river_p89','Road design']]));
}
design();

for(const kind of ['ramp','inlet','pole','light','hydrant','tree']) {
  for(const [row,v,[x,y]] of BLOCK.features[kind]) {
    const g=svg(el(kind==='tree'?'trees':'points'),'g',{transform:'translate('+x+' '+y+')'});
    const circle=(cx,cy,r,fill,stroke='none')=>svg(g,'circle',{cx,cy,r,fill,stroke,'stroke-width':.3});
    if(kind==='tree') {
      const r=3.5+Math.min(7,Number(v)*.29);
      circle(1.3,1.9,r,'#27473736');
      g.setAttribute('opacity','.91');
      circle(0,0,r,'#749769','#416e55');
      circle(-.27*r,-.14*r,.68*r,'#98b478');
      circle(.35*r,.26*r,.48*r,'#638c5b');
      circle(-.28*r,-.40*r,.35*r,'#b9cb89');
      circle(0,0,.72,'#274737');
    }else if(kind==='inlet')path(g,'M-1.6 -1.2H1.6V1.2H-1.6Z','url(#grate)','#e2dfcb',.24);
    else if(kind==='ramp')path(g,'M-2 0L0 -2 2 0 0 2Z','#f3b734','#673e19');
    else if(kind==='hydrant'){
      circle(0,0,1.96,'#c43e28','#fffae1');
      path(g,'M-1.13 0H1.13M0 -1.13V1.13','none','white',.6);
    }else if(kind==='light'){circle(0,0,1.5,'#fff3b7','#454a41');circle(0,0,.57,'#625c46');}
    else circle(0,0,1.5,'#79432c','#fcf3da');
    record(g,kind,row,v);
  }
}

const crossings=[
  ['Block',300,'','The whole block'],
  ['Kinnaird',142,'D3-11','Two crossings frame Kinnaird. Check the River blade mounted with D3-11 and the stop and turn restrictions on the approaches.'],
  ['Cottage',308,'D3-12','Compare the bike crossing and bus lane with the sidewalk edge at Cottage. Check the transition to Pleasant on the south side.'],
  ['Pleasant',404,'D3-13','Pleasant meets River from both sides, offset along the block. Compare the signed approaches and the crossing beside the bus lane.'],
  ['William',556,'D3-14','The design shows a bike crossing, a street-name assembly and turn markings. Check the current installation approaching William.'],
];
let current=0, mode='gis', selected;
function describe(eyebrow,title,description,refs,node) {
  selected?.classList.remove('picked');
  selected=node;
  selected?.classList.add('picked');
  const status=el('status');
  status.replaceChildren();
  for(const [tag,text] of [['div',eyebrow],['h2',title],['p',description]]){
    const p=document.createElement(tag); p.textContent=text;
    if(tag==='div')p.className='micro';
    status.appendChild(p);
  }
  const nav=document.createElement('nav');nav.setAttribute('aria-label','Selected record sources');
  links(nav,refs);status.appendChild(nav);
}
function feedback(){
  if(current) {
    const [name,,code,note]=crossings[current];
    describe('Sign schedule / Design only',name+' Street · '+code,
      note+' The schedule calls for a 30 × 9 inch blade. Labels mark the general approach. Post locations still need verification.',
      [['river_p159','Placements · 159'],['river_p177','Sign faces · 177']]);
  } else if(mode==='gis'){
    describe('Map / Mixed source dates','Inspect the block',
      'Choose a crossing or select a feature on the map. The crop contains 99 paint records, 12 ramp points, 17 catch basins and 5 active hydrants. Compare the markings with the project drawing.',
      [['river_p41','Earlier survey · 41'],['river_p159','Marking plan · 159']]);
  } else {
    describe('Design / 2022','What changed in the plan?',
      'The design adds a red bus lane and bike crossings. This reconstruction replaces GIS paint only. The curbs and trees underneath come from different dates. Compare the two views before treating a feature as built.',
      [['river_p159','Signing & paint · 159'],['river_p177','Sign schedule · 177']]);
  }
}
function frame(){
  const plan=el('plan');
  plan.classList.toggle('overview',current===0);
  const ratio=plan.clientWidth/plan.clientHeight;
  const width=current?Math.min(255,Math.max(155,ratio*115)):600;
  const height=width/ratio, x=Math.min(600-width, Math.max(0,crossings[current][1]-width/2));
  plan.setAttribute('viewBox',[x,-height/2,width,height].join(' '));
  const feet=current?25:100;
  el('feet').textContent=feet+' ft';
  el('bar').style.width=plan.clientWidth*feet/width+'px';
  const size=current?Math.max(3.5,width*12/plan.clientWidth):Math.min(13,Math.max(5.7,width*13/plan.clientWidth));
  el('blades').replaceChildren();
  crossings.slice(1).forEach(([name,x,code],i)=>{
    if(current && current!==i+1)return;
    const sign=svg(el('blades'),'g',{class:'mark',transform:'translate('+x+' '+(i%2?1:-1)*(current?Math.min(39,height*.31):47)+')'});
    const text=name+' St', w=(text.length*.56+1.7)*size;
    svg(sign,'rect',{x:-w/2,y:-.9*size,rx:size*.28,width:w,height:1.8*size,fill:'#16474a',stroke:'#fcfbea','stroke-width':.45});
    svg(sign,'text',{'text-anchor':'middle',y:size*.34,fill:'white','font-size':size,'font-weight':600},text);
    svg(sign,'title',{},code+' · design reference');
    sign.addEventListener('click',()=>go(i+1));
  });
  el('streetnames').replaceChildren();
  const txt=(str,x,y,angle)=>svg(el('streetnames'),'text',{x,y,transform:'rotate('+angle+' '+x+' '+y+')',
    'font-size':size*.92,'font-weight':650,'letter-spacing':.45,'text-anchor':'middle',fill:'#20393c',
    stroke:'#fffcf1','stroke-width':size*.3,'paint-order':'stroke'},str);
  if(current){
    txt('RIVER ST  →',x+width*(current===3?.26:.7),-5,0);
  }else if(plan.clientWidth>530){
    txt('RIVER ST  →',225,-4,0);
    txt('PLEASANT ST',231,54,-24.68);
    txt('RIVER ST  →',483,-4,0);
  }
}
function go(index){
  current=index;
  Array.from(el('views').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  feedback();frame();
}
for(const [i,[name]] of crossings.entries()){
  const b=document.createElement('button');b.textContent=name;
  b.addEventListener('click',()=>go(i));el('views').appendChild(b);
}
function refresh(){
  const design=mode==='design';
  for(const [id,show] of Object.entries({design,gis:!design,points:el('objects').checked,trees:el('canopy').checked,blades:el('labels').checked})){
    el(id).classList.toggle('inactive',!show);
  }
  el('stamp').textContent=design?'Design overlay · 2022 · approximate':'City GIS · multiple dates';
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  const items=[['#d69d80','Brick'],['#e5deca','Concrete'],['#657278','Road']];
  if(design)items.push(['#b74538','Bus lane'],['#187250','Bike crossing']);
  else items.push(['#fdfbf0','GIS paint']);
  if(el('objects').checked)items.push(['#f3b734','Ramp'],['#c43e28','Hydrant',1],['#233c44','Catch basin'],['#fff3b7','Lamp',1],['#79432c','Pole',1]);
  if(el('canopy').checked)items.push(['#749769','Tree',1]);
  if(el('labels').checked)items.push(['#16474a','Design sign index']);
  el('legend').replaceChildren();
  for(const [color,name,dot] of items){
    const span=document.createElement('span'),key=document.createElement('i');
    key.style.setProperty('--c',color);if(dot)key.className='dot';
    span.append(key,name);el('legend').appendChild(span);
  }
  feedback();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;refresh()});
document.querySelectorAll('input').forEach(b=>b.onchange=refresh);
new ResizeObserver(frame).observe(el('plan'));
go(0);refresh();
