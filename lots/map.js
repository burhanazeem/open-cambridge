/* North-up in decifeet. The renderer never feeds a measurement back into the screen. */
window.createLotMap = function createLotMap(data, onSelect, nameFor, status, options) {
  'use strict';
  options = options || {};
  const byId = id => document.getElementById(id);
  const canvas = byId('map'), ctx = canvas.getContext('2d'), tooltip = byId('hover');
  const palette = options.palette || {flag:'#df704a',review:'#e6c487',match:'#419889',outside:'#a8b8bf'};
  const city = [79822,75394,339309,261035];
  const all = data.lots;
  const limits = rings => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const ring of rings) for (let i = 0; i < ring.length; i += 2) {
      x0 = Math.min(x0,ring[i]); y0 = Math.min(y0,ring[i+1]);
      x1 = Math.max(x1,ring[i]); y1 = Math.max(y1,ring[i+1]);
    }
    return [x0,y0,x1,y1];
  };
  function path(rings, close=true) {
    const p = new Path2D();
    for (const r of rings) {
      if (!r.length) continue;
      p.moveTo(r[0],r[1]);
      for (let i=2; i<r.length; i+=2) p.lineTo(r[i],r[i+1]);
      if (close) p.closePath();
    }
    return p;
  }
  for (const lot of all) {
    lot.bounds = limits(lot.shape);
    lot.outline = path(lot.shape);
  }
  const water = path(data.water.flat());
  const roads = data.streets.map(([name, coords, major]) => {
    const a = coords[0], b = coords[1], u = coords.at(-2), v = coords.at(-1);
    const length = Math.hypot(u-a, v-b);
    return {name, major, length, x:(a+u)/2, y:(b+v)/2, angle:Math.atan2(v-b, u-a)};
  }).sort((a,b)=>b.major-a.major || b.length-a.length);
  let showBand=false, showGround=false;
  let width, height, ratio, selected = null, focus = '', matches = new Set(all);
  let cx, cy, zoom, minZoom, auto = true, scheduled = false;
  const screen = (x,y) => [(x-cx)*zoom + width/2,(y-cy)*zoom + height/2];
  const world = (x,y) => [(x-width/2)/zoom+cx,(y-height/2)/zoom+cy];
  function update() {
    if (!scheduled) requestAnimationFrame(draw);
    scheduled = true;
  }
  function fit(lot=null) {
    const [x0,y0,x1,y1] = lot ? lot.bounds : city;
    cx = (x0+x1)/2; cy = (y0+y1)/2;
    zoom = Math.min(.6, Math.min(width/(x1-x0),height/(y1-y0)) * (lot ? .58 : .94));
    auto = true;
    update();
  }
  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    ratio = Math.min(2, devicePixelRatio || 1);
    width = box.width; height = box.height;
    canvas.width = width*ratio; canvas.height = height*ratio;
    minZoom = Math.min(width/(city[2]-city[0]),height/(city[3]-city[1]))*.94;
    if (auto) fit(selected);
    update();
  }
  function zoomAt(factor, x = width/2, y = height/2) {
    const [a,b] = world(x,y);
    zoom = Math.min(3,Math.max(minZoom, zoom*factor));
    cx = a-(x-width/2)/zoom; cy = b-(y-height/2)/zoom;
    auto = false;
    if (zoom === minZoom) fit();
    update();
  }
  function label(text, x, y, color, size=12, rotation=0) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(rotation);
    ctx.font = '650 '+size+'px -apple-system,BlinkMacSystemFont,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#fffef6'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.strokeText(text,0,0); ctx.fillStyle = color;
    ctx.fillText(text,0,0); ctx.restore();
  }
  function streetNames(measures) {
    function safe(name,x,y,angle) {
      const half=name.length*3.45, cs=Math.cos(angle), sn=Math.sin(angle);
      const w=Math.abs(cs)*half+9, h=Math.abs(sn)*half+9;
      if (x<w || x>width-w || y<h || y>height-h || (x+w>width-52 && y-h<147) ||
          (x-w<125 && y-h<46) || (x-w<110 && y+h>height-44)) return false;
      // Avoid a street label touching a distance label at any orientation.
      return !measures.some(([,u,v])=>{
        const d=Math.max(-half,Math.min(half,(u-x)*cs+(v-y)*sn));
        return Math.abs(x+d*cs-u)<48 && Math.abs(y+d*sn-v)<19;
      });
    }
    if (zoom < .023) {
      const places = [['Harvard Sq',191320,186080],['Central Sq',232340,212720],
        ['Porter Sq',194500,135500],['Kendall Sq',271600,219300],['Fresh Pond',128600,166700]];
      for (const [text,x,y] of places) label(text,...screen(x,y),'#234455',width<510 ? 10 : 13);
      return;
    }
    const used = new Set(), occupied = [];
    if (selected) {
      // Project the name onto the selected street line, even on long blocks.
      const edges=selected.lines.filter(([k])=>k==='front');
      const length=([,v])=>Math.hypot(v[2]-v[0],v[3]-v[1]);
      edges.sort((a,b)=>length(b)-length(a));
      for (const name of Object.keys(selected.faces)) {
        const e=edges.find(([,v,n])=>n===name);
        if (!e) continue;
        const [a,b,u,v]=e[1];
        const angle=Math.atan2(v-b,u-a);
        const [mx,my]=screen((a+u)/2,(b+v)/2);
        const cs=Math.cos(angle), sn=Math.sin(angle);
        for (const shift of [0,-30,30,-60,60,-90,90]) {
          const x=mx-41*sn+shift*cs, y=my+41*cs+shift*sn;
          if (!safe(name,x,y,angle) || occupied.some(([a,b])=>Math.hypot(a-x,b-y)<75)) continue;
          label(name,x,y,'#475c64',12,angle+(Math.abs(angle)>Math.PI/2?Math.PI:0));
          used.add(name);occupied.push([x,y]);
          break;
        }
      }
    }
    for (const r of roads) {
      const [x,y] = screen(r.x,r.y);
      if (x < 35 || x>width-35 || y<17 || y>height-15 || used.has(r.name)) continue;
      if (!safe(r.name,x,y,r.angle) || r.length*zoom < r.name.length*6 || occupied.some(([a,b])=>Math.hypot(a-x,b-y)<105)) continue;
      label(r.name,x,y,'#475c64',zoom>.1 ? 13 : 11, r.angle + (Math.abs(r.angle)>Math.PI/2 ? Math.PI : 0));
      used.add(r.name); occupied.push([x,y]);
    }
  }
  function measurements() {
    if (!selected || zoom < .025) return [];
    const labels = [];
    for (const [key,r] of Object.entries(selected.gaps)) {
      if (focus && key !== focus) continue;
      const [x,y] = screen(r[0],r[1]), [a,b] = screen(r[2],r[3]);
      const text = key[0].toUpperCase()+key.slice(1)+' · '+String(selected.displayYards[key]).replace('Under ', '<');
      const color = '#143342';
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(a,b); ctx.stroke();
      for (const [u,v] of [[x,y],[a,b]]) {
        ctx.beginPath();ctx.arc(u,v,3.4,0,2*Math.PI);
        ctx.fillStyle = color;ctx.fill();ctx.strokeStyle = 'white';ctx.lineWidth = 1.2;ctx.stroke();
      }
      let lx = Math.min(width-55,Math.max(55,(x+a)/2));
      let ly = (y+b)/2-15;
      // Place the labels on the far side of their dimension line on small lots.
      if (Math.abs(a-x)>Math.abs(b-y)) {
        lx=Math.max(55,Math.min(width-55,a+Math.sign(a-x)*49));
        ly=b+(b<y?-9:9);
      } else ly=(b<y?b-17:b+17);
      if (lx>width-106 && ly<154) lx=width-107;
      if (lx<125 && ly<50) ly=58;
      while (labels.some(([,u,v])=>Math.abs(u-lx)<110 && Math.abs(v-ly)<20)) ly+=21;
      if (x>=0 && y>=0 && x<width && y<height) labels.push([text,lx,ly,color]);
    }
    for (const args of labels) label(...args,12);
    return labels;
  }
  function draw() {
    scheduled = false;
    if (!width || !height) return;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    const [x0,y0] = world(0,0), [x1,y1] = world(width,height);
    ctx.save();ctx.scale(zoom,zoom);ctx.translate(-x0,-y0);
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#c4e2ec'; ctx.fill(water,'evenodd');
    const local = zoom > .042;
    for (const p of all) {
      const [a,b,c,d] = p.bounds;
      if (a>x1 || b>y1 || c<x0 || d<y0) continue;
      const match = matches.has(p);
      ctx.globalAlpha = !match ? .14 : selected && selected!==p && local ? .32 : 1;
      ctx.fillStyle = local && p === selected && options.footprint ? '#aadacc' : match ? palette[p.result] : '#93a1a4';
      ctx.fill(p.outline,'evenodd');
      if (zoom > .004) {
        ctx.strokeStyle = local ? '#677574' : '#fffcf2';
        ctx.lineWidth = (local ? .85 : .6)/zoom; ctx.stroke(p.outline);
      }
      if (local) {
        ctx.fillStyle = '#405b66';
        if (p.bodies.length) ctx.fill(p.wallPath ||= path(p.bodies),'evenodd');
        ctx.fillStyle = '#77888c';
        if (p.other.length) ctx.fill(p.otherPath ||= path(p.other),'evenodd');
      }
    }
    ctx.globalAlpha = 1;
    if (selected) {
      const p = selected;
      ctx.strokeStyle = 'white';ctx.lineWidth = 6/zoom;ctx.stroke(p.outline);
      ctx.strokeStyle = '#152e41';ctx.lineWidth = 3/zoom;ctx.stroke(p.outline);
      if (zoom >= .025) {
        if (options.footprint) {
          const rings=options.footprint(p);
          if (rings) {
            const plan=path(rings);
            ctx.fillStyle='#fff5c4';ctx.fill(plan,'evenodd');
            if (p.bodies.length) {
              ctx.fillStyle='#405b66';ctx.fill(p.wallPath ||= path(p.bodies),'evenodd');
            }
            ctx.strokeStyle='#fff9d2';ctx.lineWidth=4/zoom;ctx.stroke(plan);
            ctx.strokeStyle='#9a4610';ctx.lineWidth=2/zoom;ctx.stroke(plan);
          }
        }
        if (showGround && p.example) {
          const rect=p.rectPath ||= path(p.example[2]);
          ctx.fillStyle='#adf3c9';ctx.fill(rect);
          ctx.strokeStyle='#046344';ctx.lineWidth=2.5/zoom;ctx.stroke(rect);
        }
        if (p.district_shapes) {
          if (showBand && p.band_shapes?.length) {
            const band=p.bandPath ||= path(p.band_shapes);
            ctx.fillStyle='#ffc134bf';ctx.fill(band,'evenodd');
            ctx.strokeStyle='#9c5808';ctx.lineWidth=2/zoom;ctx.stroke(band);
          }
          ctx.setLineDash([6/zoom,4/zoom]);ctx.strokeStyle='#5d3289';ctx.lineWidth=2.5/zoom;
          for (const [,rings] of p.district_shapes) ctx.stroke(path(rings));
          ctx.setLineDash([]);
        }
        for (const [kind,line] of p.lines) {
          if (kind !== 'front' && focus !== kind) continue;
          ctx.strokeStyle = focus === kind ? '#dc3525' : '#1268ae';
          ctx.lineWidth = 4/zoom;ctx.stroke(path([line],false));
        }
      }
    }
    ctx.restore();
    streetNames(measurements());
    if (selected && zoom>=.025 && selected.district_shapes) {
      for (const [zone,rings] of selected.district_shapes) {
        const [a,b,c,d] = limits(rings);
        if (Math.min(c-a,d-b)*zoom>25) label(zone,...screen((a+c)/2,(b+d)/2),'#54277c',13);
      }
    }
    const feet = [1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(f=>f*zoom*10<103).pop()||1;
    byId('scale').style.width = (feet*zoom*10)+'px';
    byId('scale').textContent = feet.toLocaleString('en-US')+' ft';
  }
  function hit(x,y) {
    const [a,b] = world(x,y);
    ctx.save();ctx.resetTransform();
    let found;
    for (const lot of all) {
      const [x0,y0,x1,y1] = lot.bounds;
      if (a<x0||b<y0||a>x1||b>y1||!matches.has(lot)) continue;
      if (ctx.isPointInPath(lot.outline,a,b,'evenodd')) {found=lot;break;}
    }
    ctx.restore();
    return found;
  }
  const pointers = new Map();
  let down, dragged;
  const position = e => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX-b.left,e.clientY-b.top];
  };
  function pinch() {
    const [[x,y],[a,b]] = [...pointers.values()];
    return [(x+a)/2,(y+b)/2,Math.max(1,Math.hypot(x-a,y-b))];
  }
  canvas.onpointerdown = e => {
    if (e.button!==0) return;
    tooltip.hidden = true;
    canvas.setPointerCapture(e.pointerId);
    down = position(e);pointers.set(e.pointerId, down);
    dragged = pointers.size>1;
  };
  canvas.onpointermove = e => {
    const [x,y] = position(e);
    if (pointers.has(e.pointerId)) {
      const [a,b] = pointers.get(e.pointerId);
      const old = pointers.size===2 && pinch();
      pointers.set(e.pointerId,[x,y]);
      if (old) {
        const [u,v,d] = pinch();
        zoomAt(d/old[2],u,v);
      } else if (dragged || Math.hypot(x-down[0],y-down[1])>4) {
        canvas.classList.add('drag');dragged=true;auto=false;
        cx -= (x-a)/zoom;cy -= (y-b)/zoom;update();
      }
    } else if (e.pointerType==='mouse') {
      const p = hit(x,y);
      tooltip.hidden = !p;
      if (!p) return;
      tooltip.textContent = options.tooltip ? options.tooltip(p) : nameFor(p)+' · '+status[p.result];
      tooltip.style.left = Math.max(5,Math.min(width-tooltip.offsetWidth-6,x+14))+'px';
      tooltip.style.top = Math.max(5,y-tooltip.offsetHeight-14)+'px';
    }
  };
  canvas.onpointerup = e => {
    if (pointers.has(e.pointerId) && !dragged) {
      const lot = hit(...position(e));
      if (lot) onSelect(lot);
      else if (zoom<.025) zoomAt(2.5,...position(e));
    }
    pointers.delete(e.pointerId); canvas.classList.remove('drag');
  };
  canvas.onpointercancel = e => {pointers.delete(e.pointerId);dragged=true;canvas.classList.remove('drag')};
  canvas.onpointerleave = () => {tooltip.hidden=true};
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();tooltip.hidden=true;
    zoomAt(Math.exp(-Math.max(-1, Math.min(1,e.deltaY*.003))),...position(e));
  },{passive:false});
  canvas.onkeydown = e => {
    const deltas = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if (Object.hasOwn(deltas,e.key)) {
      auto=false;
      const [a,b] = deltas[e.key];
      cx+=a*60/zoom;cy+=b*60/zoom;update();
    } else if (['+','=','-'].includes(e.key)) zoomAt(e.key==='-'?.55:1.8);
    else if (e.key==='Home') fit();
    else if (e.key==='Enter') {
      const lot = hit(width/2,height/2);
      if (lot) onSelect(lot);
    } else return;
    e.preventDefault();
  };
  byId('plus').onclick=()=>zoomAt(2);byId('minus').onclick=()=>zoomAt(.5);
  byId('home').onclick=()=>fit();
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {
    printView() {
      // Preserve the reader's camera and focus while printing the whole lot.
      if (!selected || !width || !height) return null;
      const saved = [cx,cy,zoom,auto,focus];
      fit(selected);
      focus='';
      draw();
      const copy = document.createElement('canvas');
      copy.width=canvas.width; copy.height=canvas.height;
      copy.getContext('2d').drawImage(canvas,0,0);
      [cx,cy,zoom,auto,focus]=saved;
      update();
      return copy;
    },
    band(show) {showBand=show;fit(selected)},
    rectangle(show) {showGround=show;fit(selected)},
    show(lot,key='') {if (lot!==selected) {showBand=false;showGround=false;}selected=lot; focus=key; tooltip.hidden=true; fit(lot)},
    filter(list) {matches=new Set(list);update()},
    resize
  };
};
