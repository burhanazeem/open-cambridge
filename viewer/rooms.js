import { InstancedBufferAttribute, BufferAttribute, Vector3 } from "three";

// Interior mapping. Every pane opens onto a small procedural room in feet: x along the wall,
// y above the floor, z into the building. The eye ray is intersected with the room box and a few
// upright planes of furniture, so the interior slides behind the frame as you walk past.
// Rooms are illustrations. They say nothing about how a particular building is used or furnished.
//   room = (width, height, seed, kind)   kind 0 home, 1 shop, 2 office, negative none
//   pane = (centre x, centre y, width, height) in the same room coordinates
export const HOME = 0, SHOP = 1, OFFICE = 2, NO_ROOM = -1;

export const diceGLSL = `
float ocHash(float n){ return fract(sin(n*12.9898+4.1414)*43758.5453); }
// Four fixed choices per room, worked out once per window wherever possible.
vec4 ocDice(float seed){ return vec4(ocHash(seed),ocHash(seed+1.7),ocHash(seed+3.1),ocHash(seed+5.3)); }
`;
// The building worker only needs geometry. Let esbuild omit this interpolated shader.
export const roomGLSL = /* @__PURE__ */ (() => `
${diceGLSL}
uniform float ocDay, ocGlow;
uniform bool ocLateNight;
float ocHash2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ocBox(vec2 p, vec2 a, vec2 b, float s){
  vec2 q = smoothstep(a-s,a+s,p)*(1.-smoothstep(b-s,b+s,p));
  return q.x*q.y;
}
vec3 ocGoods(float n){
  return n<.22 ? vec3(.52,.17,.09) : n<.42 ? vec3(.66,.56,.38) : n<.58 ? vec3(.17,.27,.18)
    : n<.74 ? vec3(.62,.39,.11) : n<.88 ? vec3(.12,.21,.30) : vec3(.70,.66,.58);
}
vec3 ocRoom(vec2 p, vec3 d, vec4 room, vec4 pane, vec4 dice, vec3 sunIn, bool lite){
  float W = room.x*.5, H = room.y, seed = room.z;
  bool shop = room.w>.5 && room.w<1.5, office = room.w>1.5;
  float a = dice.x, b = dice.y, c = dice.z, e = dice.w;
  float D = shop ? 13.+3.*a : 9.5+3.*a;
  // One screen pixel in feet at the glass. Fine detail dissolves before it can shimmer.
  float px = length(d)*.0011, soft = px+.015, far = smoothstep(.08,.34,px);
  d = vec3(abs(d.x)<1e-3 ? 1e-3 : d.x, abs(d.y)<1e-3 ? 1e-3 : d.y, max(abs(d.z),1e-2));
  p = vec2(clamp(p.x,.02-W,W-.02),clamp(p.y,.02,H-.02));
  float tx = ((d.x>0. ? W : -W)-p.x)/d.x, ty = ((d.y>0. ? H : 0.)-p.y)/d.y, tz = D/d.z;
  float t = min(tx,min(ty,tz));
  vec3 q = vec3(p,0.)+d*t;
  bool back = t==tz, flat_ = t==ty;
  vec3 paint = shop
    ? (a<.3 ? vec3(.60,.50,.35) : a<.55 ? vec3(.33,.28,.19) : a<.78 ? vec3(.50,.25,.15) : vec3(.27,.27,.30))
    : (a<.26 ? vec3(.62,.51,.35) : a<.46 ? vec3(.44,.43,.32) : a<.62 ? vec3(.28,.37,.45) : a<.8 ? vec3(.58,.33,.23) : vec3(.62,.56,.46));
  if (office) paint = mix(vec3(.50,.48,.43),vec3(.34,.41,.45),step(.5,a));
  vec3 col, glowing = vec3(0.);
  // Keep a subset of the evening lamps on, with the same choice for both sashes.
  float threshold = shop ? .06 : office ? .60-.25*ocGlow : .72-.36*ocGlow;
  if (ocLateNight) threshold = shop ? .56 : office ? .86 : .78;
  float lit = step(threshold, b);
  if (flat_) {
    if (d.y>0.) {
      col = vec3(.60,.56,.48);
      if (shop || office) {
        float strip = 1.-smoothstep(.10,.16+soft,abs(fract(q.z/3.6+.2)-.5)*3.6);
        strip *= 1.-smoothstep(.38,.40+soft,abs(fract(q.x/5.+.5)-.5));
        glowing = vec3(1.,.86,.62)*strip*lit*(.32+.5*ocGlow);
      }
    } else {
      float board = fract(q.x*1.35);
      col = (shop ? vec3(.30,.19,.11) : vec3(.36,.20,.10))*mix(.84+.16*smoothstep(.0,.09,board)*(1.-smoothstep(.93,1.,board)),.96,far);
      if (!shop) { vec2 r = (q.xz-vec2(0.,D*.45))/vec2(W*.72,D*.3); col = mix(col,ocGoods(c)*.8,step(dot(r,r),1.)); }
    }
  } else {
    float s = back ? q.x : q.z;
    col = paint*(back ? 1. : .78);
    if (shop) {
      // Stocked shelves run around the room. Shapes only, no labels.
      // Small stock, broad stock, or a cafe wall with a long board above panelling.
      float stock = floor(e*3.);
      vec2 unit = stock<1. ? vec2(.62,1.3) : vec2(1.45,1.9);
      vec2 g = vec2(s,q.y-.5)/unit, id = floor(g), f = fract(g);
      float n = ocHash2(id+seed), stocked = step(.5,q.y)*step(q.y,.5+unit.y*floor((min(H-2.9,8.)-.5)/unit.y));
      float item = step(f.y,.34+.46*n)*step(.10,f.x)*step(f.x,.90)*step(.14,ocHash2(id+seed+9.));
      vec3 shelf = mix(paint*.40,mix(ocGoods(fract(n*2.3+c)),paint,.22)*(.78+.3*n),item);
      if (stock>1.) {
        stocked = 0.;
        col = mix(col,vec3(.24,.14,.08)*(.8+.2*step(.08,fract(s/1.6))),step(q.y,3.6));
        col = mix(col,vec3(.045,.05,.045),(back ? 1. : 0.)*ocBox(vec2(s,q.y),vec2(-W*.62,4.6),vec2(W*.62,7.3),soft));
        float line = step(.45,fract(q.y*2.6))*step(abs(s),W*.54)*step(4.9,q.y)*step(q.y,7.)*step(.3,ocHash2(floor(vec2(s*1.7,q.y*2.6))+seed));
        col = mix(col,vec3(.46,.42,.34),(back ? .6 : 0.)*line*(1.-far));
      }
      shelf = mix(shelf,vec3(.42,.27,.15),step(.93,f.y));
      col = mix(col,mix(shelf,vec3(.34,.25,.16),far),stocked);
    } else {
      col = mix(col,mix(paint*.62,vec3(.66,.61,.52),.55),step(q.y,.55)); // baseboard
      if (back && !office) {
        float px0 = (c-.5)*W;
        col = mix(col,vec3(.62,.55,.42),ocBox(q.xy,vec2(px0-1.25,4.5),vec2(px0+1.25,6.7),soft));
        col = mix(col,ocGoods(e)*.8,ocBox(q.xy,vec2(px0-1.02,4.73),vec2(px0+1.02,6.47),soft));
      } else if (!back) {
        // An inner doorway on the side wall is the strongest cue as it swings past.
        col = mix(col,vec3(.60,.54,.44),ocBox(vec2(q.z,q.y),vec2(D*.52,0.),vec2(D*.52+3.4,7.1),soft));
        col = mix(col,vec3(.06,.05,.05),ocBox(vec2(q.z,q.y),vec2(D*.52+.3,0.),vec2(D*.52+3.1,6.8),soft));
      }
    }
  }
  // Soft contact shade where the walls, floor and ceiling meet.
  vec3 gap = vec3(W-abs(q.x),min(q.y,H-q.y),D-q.z);
  float corner = gap.x+gap.y+gap.z-max(gap.x,max(gap.y,gap.z))-min(gap.x,min(gap.y,gap.z));
  col *= .42+.58*smoothstep(0.,1.9,corner);

  vec3 hit = q;
  // Past roughly 110 feet the furniture is only a few pixels across, so it is left out.
  if (!lite && px<.12) {
    if (shop) {
      // A long counter, then pendants nearer the glass.
      float z1 = 5.4+1.6*c, t1 = z1/d.z;
      vec2 r = p+d.xy*t1;
      float side = c<.5 ? -1. : 1.;
      float x = r.x*side;
      float body = ocBox(vec2(x,r.y),vec2(-W*.15,-1.),vec2(W*.86,3.25),soft);
      vec2 g = vec2(floor(x/.85),0.);
      float n = ocHash2(g+seed);
      float ware = step(3.2,r.y)*step(r.y,3.35+1.1*n)*step(.14,fract(x/.85))*step(-W*.1,x)*step(x,W*.8)*(1.-far)*step(.25,n);
      if (t1<t && body+ware>.01) {
        vec3 front = mix(vec3(.26,.15,.08),vec3(.60,.50,.36),smoothstep(2.98,3.04,r.y));
        front *= .8+.2*step(.06,fract(x/1.9));
        col = mix(col,ware>.5 ? ocGoods(fract(n*5.1)) : front,max(body,ware));
        hit = mix(hit,vec3(r,z1),step(.5,max(body,ware)));
      }
      float z2 = 3.1, t2 = z2/d.z;
      r = p+d.xy*t2;
      float cell = clamp(floor(r.x/3.3+.5),-floor((W-.7)/3.3),floor((W-.7)/3.3));
      vec2 l = vec2(r.x-cell*3.3,r.y-min(H-2.5,7.15));
      if (t2<t && r.y<H) {
        float cord = (1.-smoothstep(.02,.03+soft,abs(l.x)))*step(.2,l.y)*(1.-far);
        col *= 1.-.7*cord;
        float shade = ocBox(vec2(abs(l.x)+max(l.y,0.)*.75,l.y),vec2(-1.,-.26),vec2(.52,.3),soft);
        col = mix(col,vec3(.10,.09,.08),shade*step(-.12,l.y));
        glowing = mix(glowing,vec3(1.,.80,.50)*(.62+.75*ocGlow)*lit,shade*(1.-step(-.12,l.y)));
        glowing += vec3(1.,.58,.24)*lit*(.05+.16*ocGlow)*exp(-1.5*length(l+vec2(0.,.2)));
      }
    } else {
      // Sofa or desk line, with a lamp standing beside it.
      float z1 = D*.62, t1 = z1/d.z;
      vec2 r = p+d.xy*t1;
      float sx = (e-.5)*W*.7, lx = sx+(c<.5 ? -1. : 1.)*min(W*.55,3.1);
      if (t1<t) {
        float seat = max(ocBox(r,vec2(sx-2.5,-1.),vec2(sx+2.5,office ? 2.5 : 2.75),.05+soft),
                         office ? ocBox(r,vec2(sx-.9,2.4),vec2(sx+.9,3.9),soft) : ocBox(r,vec2(sx-2.95,-1.),vec2(sx+2.95,1.95),.1+soft));
        col = mix(col,office ? vec3(.22,.20,.18) : ocGoods(fract(c*3.7))*.62,seat);
        hit = mix(hit,vec3(r,z1),step(.5,seat));
        if (!office) {
          float pole = ocBox(r,vec2(lx-.05,0.),vec2(lx+.05,4.9),soft*.6);
          col = mix(col,vec3(.08,.06,.05),pole*(1.-far));
          vec2 l = r-vec2(lx,5.25);
          float shade = ocBox(vec2(abs(l.x)+l.y*.32,l.y),vec2(-2.,-.55),vec2(.72,.55),soft);
          col = mix(col,vec3(.62,.52,.36),shade);
          glowing = mix(glowing,vec3(1.,.70,.36)*(.42+.85*ocGlow)*lit,shade*lit);
          glowing += vec3(1.,.55,.22)*lit*(.03+.2*ocGlow)*exp(-.75*length(l));
        }
      }
    }
  }
  // Daylight dies away from the window. Lamps carry the depth of the room after dusk.
  float reach = exp(-hit.z*(shop ? .12 : .19));
  vec3 lampAt = shop ? vec3(clamp(hit.x,1.-W,W-1.),min(H-2.5,7.),clamp(hit.z,2.5,9.)) : vec3((e-.5)*W*.7+(c<.5 ? -1. : 1.)*min(W*.55,3.1),office ? H-.6 : 5.6,D*.56);
  vec3 away = hit-lampAt;
  float lamp = 1./(1.+(office ? .03 : shop ? .055 : .085)*dot(away,away));
  vec3 light = ocDay*vec3(.80,.96,1.08)*(.03+.24*reach)*(office ? .44 : shop ? 1. : .66)*(flat_ && d.y>0. ? .42 : 1.)
    + vec3(1.,.52,.20)*lit*lamp*(shop ? .56+1.75*ocGlow*ocGlow : .10+1.7*ocGlow)
    + vec3(.10,.13,.20)*ocGlow*.12
    + sunIn*reach*(flat_ && d.y<0. ? .5 : .13);
  col = col*light+glowing;

  // Fabric hangs a few inches behind the glass and moves only slightly against the room.
  if (!shop) {
    vec2 r = p+d.xy*(.28/d.z);
    vec3 cloth = office ? vec3(.42,.44,.43) : mix(vec3(.74,.60,.40),vec3(.50,.34,.26),step(.7,c));
    vec3 clothLight = ocDay*vec3(.13,.145,.155)+sunIn*.27+vec3(1.,.50,.18)*lit*ocGlow*.62;
    if (office ? e<.3 : e<.45) {
      float hem = office ? H*mix(.60,.80,c) : mix(4.7,7.4,fract(e*9.7));
      float slat = mix(.88+.12*smoothstep(.0,.35,fract(r.y*4.2)),.95,far);
      float drop = smoothstep(hem-soft,hem+soft,r.y);
      col = mix(col,cloth*clothLight*slat*(1.-.45*(1.-smoothstep(0.,.14,abs(r.y-hem-.07)))),drop*.96);
    } else if (!office && !lite) {
      float u = abs(r.x-pane.x)/(pane.z*.5), edge = .70+.05*sin(r.y*.55+seed);
      float fold = mix(.70+.30*sin(r.x*21.+seed*9.),.7,far);
      col = mix(col,cloth*clothLight*(.72+.40*fold),smoothstep(edge-.02-soft,edge+soft,u)*.97);
    }
  }
  // The sash and head throw a shadow on the glass, setting the pane back into the wall.
  float top = pane.y+pane.w*.5-p.y, jamb = pane.z*.5-abs(p.x-pane.x);
  col *= mix(.34,1.,smoothstep(0.,.62,top))*mix(.55,1.,smoothstep(0.,.24,jamb));
  // Bright lamplight keeps its amber instead of clipping to yellow.
  return col/(1.+.42*max(col.r,max(col.g,col.b)));
}
// Glass stays clear when faced head on. Sky arrives only as the view turns along the wall.
vec3 ocGlass(vec3 inside, vec3 n, vec3 eye, vec3 sun, vec3 high, vec3 low){
  float F = pow(1.-max(dot(n,eye),0.),4.);
  inside *= vec3(.86,.98,.95);
  // Below about 45 degrees the sky is worth under one step in 255. Skip looking it up.
  if (F<.008) return mix(inside,low*.3,.018);
  vec3 ray = reflect(-eye,n);
  vec3 sky = streetSkyLite(ray,sun,high,low)*mix(.20,.92,smoothstep(-.02,.26,ray.y));
  return mix(inside,sky,.018+.42*F);
}
`)();

// Rooms for a batched mesh of upright quads, four corners per pane in UV order. The window is
// centred in a room somewhat wider than the glass, with a sill at ordinary height.
export function paneRooms(position, kind = HOME) {
  const n = position.count, room = new Float32Array(4 * n), pane = new Float32Array(4 * n);
  const p = [0, 1, 2, 3].map(() => new Vector3());
  for (let i = 0; i + 3 < n; i += 4) {
    p.forEach((v, k) => v.fromBufferAttribute(position, i + k));
    const w = p[0].distanceTo(p[1]), h = p[1].distanceTo(p[2]);
    const upright = Math.abs(p[1].y - p[2].y) > 0.9 * h && Math.abs(p[0].y - p[1].y) < 0.1 && w > 0.2 && h > 0.2;
    const tall = h > 7.5, sill = tall ? 0.4 : Math.max(0.6, Math.min(2.5, 8.3 - h));
    const seed = Math.abs(Math.sin(p[0].x * 0.731 + p[0].z * 1.37 + p[0].y * 0.217)) * 61;
    for (let k = i; k < i + 4; k++) {
      room.set(upright ? [Math.max(w * 1.25, w + 4.2), Math.max(9, sill + h + 0.9), seed, kind] : [0, 0, 0, NO_ROOM], 4 * k);
      pane.set([0, sill + h / 2, w, h], 4 * k);
    }
  }
  return { room: new BufferAttribute(room, 4), pane: new BufferAttribute(pane, 4) };
}
// One room and pane record per instance, already in room coordinates.
export function instanceRooms(rooms, panes) {
  return { room: new InstancedBufferAttribute(new Float32Array(rooms.flat()), 4),
    pane: new InstancedBufferAttribute(new Float32Array(panes.flat()), 4) };
}
