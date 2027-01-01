// MIT, adapted from Boston Drive, copyright (c) 2026 acoh64 and Boston Drive contributors.
// https://github.com/acoh64/Boston-Drive/tree/29f2db1478470846ac07c582601fb9fd8493440e
// glazing/interior.js (ray projection), daylight/curtain.js (height-field trace),
// and cityFinish.js (glass response). See BOSTON-DRIVE-LICENSE.
// The room artwork is original to this viewer.
import { summerPreview } from "./summer-preview.mjs";
import { summerUniforms, summerStreet } from "./summer-coating.mjs";
import { streetSkyGLSL } from "./street-sky.js";
import { glassBlock, glassBlockGLSL } from "./glass-blocks.mjs";
import { smokedBlinds, screenedGlass, screenedGlassGLSL } from "./screened-glass.mjs";
import { roomAtlas } from "./avenue-rooms.mjs";

// Keep room contents consistent across a shop, but let the glazing vary.
// These are illustrative categories only, not evidence of a tenant or use.
export function displaySeed(label, seed) {
  const text = String(label || "");
  const cafe =
    /caf[ée]|caff|cà phê|coffee|dunkin|bakery|pizza|kitchen|tavern|restaurant|grill|matcha|subs|lounge|chicken/i;
  const local =
    /phoenix|monkfish|chipotle|viale|spices|dosa|clover|donkey|lamb|zuzu|chila|veggie|middle east|jaho|si cara|asmara|mcdonald|life alive/i;
  let style = 0;
  if (/florist|flowers/i.test(text)) style = 1;
  else if (/bank|advisors|citizens|santander|optometry|t-mobile|^\d+$/i.test(text)) style = 3;
  else if (cafe.test(text) || local.test(text)) style = 2;
  return (style + Math.max(0, Math.min(0.9999, seed))) / 4;
}

const vertexShader = `
  #include <fog_pars_vertex>
  attribute vec4 room;
  attribute float wallBase;
  flat varying vec4 pane;
  varying vec2 localUV;
  flat varying float floorY;
  varying vec3 point, outward;
  void main() {
    pane = room;
    floorY = wallBase;
    localUV = uv;
    point = position;
    outward = normal;
    vec4 mvPosition = viewMatrix * vec4(point, 1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const projection = `
 uniform sampler2D bwInterior;
 vec4 bwWall(float index,vec2 point,float level){
  vec2 origin=vec2(mod(index,4.),floor(index*.25));
  vec2 box=vec2(point.x,1.-point.y);
  vec2 pad=exp2(ceil(level))/vec2(textureSize(bwInterior,0))*vec2(4.,12.);
  return textureLod(bwInterior,(origin+clamp(box,pad,1.-pad))/vec2(4.,12.),level);
 }
 float bwLine(float x,float width,float blur){
  return 1.-smoothstep(width-blur,width+blur,abs(x));
 }

 // at, size and the ray into the reveal are in metres. Walk the ray
 // from the far wall through the furniture and sill. The camera may
 // see a side wall or the ceiling before it can see the far wall.
 vec3 bwHome(vec2 at,vec2 size,vec3 eye,float id,float office,float shop,
  float power,float cover,vec3 tint,float pixel,float night){
  vec2 slope=eye.xy/max(.126,eye.z);
  float rnd=fract(id*37.673+.22);
  float books=fract(id*9.846+.88);
  float style=shop>.5?12.+floor(id*4.):office>.5?8.+floor(id*4.):floor(id*8.);
  float lobby=step(14.5,style);
  bool extra=pane.w>=6.;
  bool publicRoom=pane.w>=8.;
  float scene=publicRoom ? 44.+floor(id*2.) : (extra ? style+24. : style);
  bool door=pane.w==3.||pane.w==7.||pane.w==9.;
  vec2 halfRoom=size+vec2(.872+.443*rnd+.913*office,.55-.36*shop);
  float deep=3.38+1.258*rnd+1.788*office;
  // The shop's wall, lighting and displays span mullions. Project them in a
  // common frame along the frontage, even where the door has a lower sill.
  float origin=0.;
  if(shop>.5){
   origin=dot(point.xz,vec2(outward.z,-outward.x))*(1200./3937.)-at.x;
   float height=publicRoom?localUV.y*size.y*2.:(point.y-floorY)*(1200./3937.);
   halfRoom=vec2(16.,max(1.,.5*(height-at.y+size.y+.22)));
   at.y=height-halfRoom.y;
   deep=4.71+1.92*lobby;
  }
  vec2 reach=(halfRoom-sign(slope)*at)/max(abs(slope),vec2(.0001));
  float d=min(deep,min(reach.x,reach.y));
  vec2 hit=at+slope*d;
  #ifdef COMPACT_GLASS
   float mip=clamp(log2(max(.6,pixel*38.*(1.+.24*length(slope)))),.0,2.4);
  #else
   float mip=clamp(log2(max(.6,pixel*76.*(1.+.24*length(slope)))),.0,3.6);
  #endif
  vec2 wall=hit*.5/halfRoom+.5;
  if(shop>.5)wall.x=fract((origin+hit.x)/(5.68+2.38*lobby));
  else if(rnd<.5)wall.x=1.-wall.x;
  float ceiling=0.;
  vec3 lit=vec3(0.);
  vec3 body;
  if(d>=deep-.0001){
   body=bwWall(scene,wall,mip).rgb;
  }else if(reach.x<reach.y){
   vec2 side=vec2(d/deep,wall.y);
   if(hit.x<0.)side.x=1.-side.x;
   float sideWall=style>=8.||mod(style,2.)<.67?style:mod(style+5.,8.);
   vec3 image=bwWall(sideWall,side,mip).rgb;
   body=mix(vec3(.654,.551,.45),image,.823)*.682;
  }else if(hit.y>0.){
   ceiling=1.;
   // Ceiling can lights and suspended office grids.
   vec2 lamp=vec2(origin+hit.x,d);
   vec2 spacing=vec2(1.224,.612);
   vec2 grid=(.5-abs(fract(lamp/spacing)-.5))*spacing;
   float edge=min(grid.x,grid.y);
   float seam=bwLine(edge,.008,pixel*1.81);
   float drop=max(office,shop);
   body=mix(vec3(.553,.505,.427),vec3(.593,.645,.632),office);
   body*=1.-.46*drop*seam;
   vec2 shift=lamp+vec2(.292-rnd*(1.-shop),.0);
   vec2 panel=abs(fract(shift/vec2(2.448,1.836)+.5)-.5)*vec2(2.448,1.836);
   float led=(1.-smoothstep(.227-pixel,.24+pixel,max(panel.x*.43,panel.y)));
   float spot=length(vec2(hit.x+.487-rnd,d-1.791));
   float disk=bwLine(spot,.183,pixel+.017);
   float trim=bwLine(spot,.216,pixel+.021);
   if(drop<.5){
    body*=1.-.667*trim;
    body+=vec3(.42)*exp(-spot*spot*1.56);
   }
   float lampOn=mix(disk,led,drop);
   lit=tint*power*(2.48-.88*shop)*lampOn;
   body+=vec3(.31)*lampOn;
  }else{
   vec2 boards=abs(fract((vec2(hit.x,d)*vec2(7.4,.56)))-.5);
   body=mix(vec3(.166,.076,.039),vec3(.171,.184,.169),office);
   body*=1.-.42*step(.44,max(boards.x,boards.y));
  }
  float shadow=1.-.34*exp(-d*1.91);
  vec2 corner=halfRoom-abs(hit);
  float join=ceiling>.5?min(corner.x,deep-d):d>=deep-.0001?min(corner.x,corner.y):min(deep-d,corner.y);
  body*=shadow*(.64+.36*smoothstep(.0,.36,join));
  float frame=.81+.151*cos((origin+hit.x-.45+rnd*(1.-shop))*1.91);
  body*=frame+.082*wall.y;

  float middle=mix(deep*(.237+.203*rnd),style==13. ? .45 : 1.18+1.17*lobby,shop);
  if(d>middle&&!door){
   vec2 crossAt=(at+slope*middle)*.5/halfRoom+.5;
   if(shop>.5)crossAt.x=fract((origin+at.x+slope.x*middle)/(3.93+2.38*lobby));
   else if(books<.5)crossAt.x=1.-crossAt.x;
   vec4 object=bwWall(publicRoom?scene+2.:style+(extra?28.:16.),crossAt,mip);
   if(office+shop<.1&&books>.761)object=bwWall(16.+floor(books*6.671),crossAt,mip);
   vec2 margin=min(crossAt,1.-crossAt);
   float mask=object.a*smoothstep(.0,.13,d-middle)*smoothstep(.0,.045,min(margin.x,margin.y));
   body=mix(body,object.rgb*.73,mask);
   float glow=smoothstep(.78,1.,object.r)*smoothstep(.42,.85,object.g);
   lit=mix(lit,tint*power*glow*(1.84-.44*shop),mask);
  }
  float sunlit=(.099+.048*office+.045*shop)*(1.-.93*night);
  vec3 roomColor=body*(vec3(.91,.97,1.)*sunlit+tint*(.761+.082*shop)*power)+lit;
  float sharp=1.-smoothstep(.021,.126,pixel);
  vec2 front=at+slope*.135;
  vec2 local=front/size;
  float cutoff=cover<.21?1.11:cover>.916?-.96:1.-(.97+.73*office)*pow(fract(cover*3.442),1.37);
  float blind=smoothstep(cutoff-.013,cutoff+.018,local.y)*(1.-shop);
  float hem=1.-smoothstep(.0,.026,abs(cutoff-local.y));
  float stripes=.056+.21*step(.39,rnd);
  float folds=1.-stripes*(1.-smoothstep(.006,.023,pixel))*(.5+.5*cos(front.y*194.));
  float curtain=(1.-step(.64,rnd))*(1.-max(office,shop));
  float edge=smoothstep(.73+.139*local.y,.761+.139*local.y,abs(local.x+sin(local.y*7.)*.031))*curtain;
  float ripple=.50+.48*sin(front.x*56.+local.y*1.32);
  float pleats=mix(folds*(1.-.43*hem),.77+.36*ripple*sharp,edge);
  float veil=max(blind,edge);
  vec3 linen=mix(vec3(.46,.485,.476),vec3(.803,.717,.592),rnd);
  vec3 cloth=linen*pleats*((.195+office*(.13*rnd-.086))*(1.-.91*night)+power*.534*tint);
  roomColor=mix(roomColor,cloth,.922*veil);
  if(rnd>.789+.151*office&&shop<.5){
   float tray=32.+(rnd>.972&&office<.5?3.:floor(fract(rnd*13.81)*3.));
   float wide=min(.731+.356*books,size.x*(1.004+.82*books));
   vec2 p=at+slope*.074;
   vec2 xy=vec2((p.x+sign(id-.5)*size.x*.261)/wide+.5,(p.y+size.y)/(wide*.731));
   if(all(greaterThan(xy,vec2(0.)))&&all(lessThan(xy,vec2(1.)))){
    vec4 pot=bwWall(tray,xy,min(3.61,mip+.76));
    roomColor=mix(roomColor,pot.rgb*(.31*(1.-night)+power*tint*.206),pot.a);
   }
  }
  return roomColor;
 }
`;

// Take geometrically spaced steps, then bisect the first crossing. The field
// is in local survey feet. Its silhouettes follow the block, while the window
// pattern on a reflected wall is only an illustration. No extra scene pass.
export const mirror = `
  uniform sampler2D roof;
  uniform vec2 fieldCenter;
  uniform float fieldSpan;
  vec2 roofUV(vec3 p) { return (p.xz - fieldCenter) / fieldSpan + .5; }
  float roofY(vec2 coord) { return textureLod(roof,coord,0.).r*400.; }

  vec3 reflectedBlock(vec3 p, vec3 r, float h, float distanceFt, float pixel) {
    // Approximate the opposite frontage with a grid parallel to the host.
    // Its direction and occupancy stay fixed when the camera turns.
    float x = dot(p.xz,vec2(outward.z,-outward.x));
    vec2 q = vec2(x/7.1,p.y/11.7);
    vec2 cell = floor(q);
    float unit = oc_hash(cell);
    vec2 slot = abs(fract(q)-.5);
    float paneMask = 1.-smoothstep(.298,.395,max(slot.x,slot.y));
    float blur = smoothstep(.05,.4,pixel*(1.+distanceFt*.014));
    float glass = mix(paneMask,.54,blur);
    vec3 masonry = mix(vec3(.29,.15,.107),vec3(.354,.363,.399),smoothstep(50.,126.,h));
    vec3 tint = mix(vec3(.045,.066,.084),vec3(.23,.32,.43),clamp(r.y+.36,0.,1.));
    vec3 wall = mix(masonry,tint*(.57+unit*.63),glass);
    wall *= .45+.66*max(.0,dot(-r,towardSun));
    wall *= mix(.46,1.,smoothstep(2.,40.,p.y));
    wall *= 1.-.88*dark;
    wall += glass*vec3(.35,.235,.131)*mix(step(.80,unit),.2,blur)*dark;
    return wall;
  }
  vec3 cityMirror(vec3 p, vec3 n, vec3 r, float pixel) {
    #ifdef COMPACT_GLASS
      vec3 sky = streetSkyLite(r,towardSun,high,low);
    #else
      vec3 sky = streetSky(r,towardSun,high,low);
    #endif
    sky *= 1.-.42*dark;
    float glint = pow(clamp(dot(r,towardSun),0.,1.),1110.);
    sky += vec3(2.4,1.86,1.18)*glint*(1.-dark)*(1.-smoothstep(.07,.48,cloudBias));
    float road = smoothstep(.026,.17,-r.y);
    vec3 ground = mix(vec3(.043,.045,.051),vec3(.145,.152,.158),road)*(1.-.85*dark);
    vec3 air = mix(ground,sky,smoothstep(.005,.12,r.y));
    vec2 edge = abs(roofUV(p)-.5);
    float reach = 1.-smoothstep(.35,.49,max(edge.x,edge.y));
    if(reach<.001 || r.y>.94 || pixel>.44) return air;
    // Start one texel or more away from the pane to avoid sampling its own roof.
    float texel = fieldSpan / float(textureSize(roof,0).x);
    vec3 origin = p + n*max(3.,1.55*texel);
    float d = 5., behind = 0.;
    #ifdef COMPACT_GLASS
      const int steps = 7, refine = 2;
      const float spacing = 1.59;
    #else
      const int steps = 12, refine = 4;
      const float spacing = 1.36;
    #endif
    for(int i=0;i<steps;i++) {
      vec3 probe = origin + r*d;
      vec2 coord = roofUV(probe);
      if(any(greaterThan(abs(coord-.5),vec2(.499))) || probe.y>400. || probe.y<.5) break;
      float h = roofY(coord);
      if(h>probe.y+.8) {
        for(int j=0;j<refine;j++) {
          float mid = (d+behind)*.5;
          vec3 hit = origin+r*mid;
          if(roofY(roofUV(hit))>hit.y+.8) d=mid;
          else behind=mid;
        }
        vec3 city = reflectedBlock(origin+r*d,r,h,d,pixel);
        return mix(air,city,reach*(1.-smoothstep(160.,430.,d))*(1.-smoothstep(.15,.44,pixel)));
      }
      behind=d;
      d=d*spacing+3.;
    }
    return air;
  }
`;

const fragmentShader = `
  #include <fog_pars_fragment>
  flat varying vec4 pane;
  varying vec2 localUV;
  flat varying float floorY;
  varying vec3 point, outward;
  uniform vec3 high, low, towardSun;
  uniform float nightFactor, dusk, cloudBias;
  uniform bool lateNight;
  float dark;
  ${streetSkyGLSL}
  ${projection}
  ${mirror}
  ${summerPreview ? summerStreet() : ""}
  ${glassBlockGLSL}
  ${screenedGlassGLSL}
  void main() {
    vec3 eye = normalize(point-cameraPosition);
    vec3 n = normalize(outward);
    vec3 tangent = vec3(n.z,0.,-n.x);
    vec3 ray = vec3(dot(eye,tangent),eye.y,-dot(eye,n));
    #ifdef RAKED_GLASS
    // Use the pane's own up direction for the view into the room.
    if(n.y!=0.) {
      tangent = normalize(tangent);
      ray.xy = vec2(dot(eye,tangent),dot(eye,cross(n,tangent)));
    }
    #endif
    vec3 reflected = reflect(eye,n);
    float id = clamp(pane.z,0.,.99999);
    float variation = fract(id*17.38+.43);
    reflected.y += (variation-.5)*.011;
    float smoked = step(3.5,pane.w)-step(5.5,pane.w);
    float shop = step(1.5,pane.w)-smoked;
    float office = step(.5,pane.w)-shop;
    float door = pane.w==3.||pane.w==7.||pane.w==9.?1.:0.;
    float lobby = shop*step(.75,id);
    vec2 size = max(vec2(.03),pane.xy*(600./3937.));
    vec2 at = (localUV*2.-1.)*size;
    float pixel = max(.0003,length(fwidth(at))*.7071);
    float twilight = (1.-smoothstep(.06,.33,towardSun.y))*.58;
    dark = max(nightFactor,max(twilight,dusk*.78));

    #ifdef SCREENED_GLASS
    if (pane.w==${screenedGlass}.||pane.w==${smokedBlinds}.) {
      gl_FragColor = vec4(screenedPane(pane.w==${smokedBlinds}.,n,reflected,ray,at,size,id,pixel),1.);
    } else {
    #endif
    #ifdef BLOCK_GLASS
    if (pane.w==${glassBlock}.) {
      gl_FragColor = vec4(blockLight(eye,n,tangent,id,pixel),1.);
    } else {
    #endif
    #ifdef CLEAR_ATRIUM
    // Draw the reflected street over an actual modeled staircase.
    // Only outward faces of this convex corner receive the clear coating.
    vec3 view = cityMirror(point-vec3(0.,floorY,0.),n,normalize(reflected),pixel);
    float opacity = mix(.14+.061*variation,.78,pow(1.-clamp(ray.z,0.,1.),2.8));
    vec3 glass = view*vec3(.62,.86,.99)+vec3(.012,.035,.048)*(1.-dark);
    gl_FragColor = vec4(glass,opacity);
    #else
    // Commercial displays are illuminated even in daylight. Upper rooms
    // stay quieter, with separate blinds and a stable night occupancy seed.
    float lit = step(lateNight ? .81 : .64,fract(id*13.274+.517));
    float power = mix((.04+.12*office+.72*dark)*lit*(.54+.43*variation),
                      (.21+.13*variation+.15*dark)*(1.-.36*door)*(1.-.46*lobby),shop);
    if (lateNight && shop>.5 && fract(id*7.31+.12)<.57) power *= .14;
    vec3 tint = mix(vec3(1.,.65,.37),vec3(.74,.85,1.),office*(.31+.64*variation)+.53*lobby);
    vec3 inside = vec3(.027,.032,.036)*(1.-dark*.9)+tint*.19*power;
    if(pixel<.19) {
      float shade = fract(id*11.49+.596);
      vec3 rooms = bwHome(at,size,ray,id,office,shop,power,shade,tint,pixel,dark);
      inside = mix(rooms,inside,smoothstep(.10,.19,pixel));
    }
    vec3 view = cityMirror(point-vec3(0.,floorY,0.),n,normalize(reflected),pixel);
    ${summerPreview ? "view=summerAvenue(view,point-vec3(0.,floorY,0.),normalize(reflected),n,1.-dark,pixel);" : ""}
    float glancing = 1.-clamp(ray.z,.0,1.);
    float fresnel = .151+.13*office+.035*variation+.135*shop+.09*lobby;
    float coating = mix(fresnel,.88,pow(glancing,2.65));
    vec3 coat = mix(vec3(.69,.78,.88),vec3(.54,.65,.73),office*variation);
    // The continuous band at 675 Mass Ave reads as nearly black below
    // the buff fins. Keep a faint bronze reflection and hints of lights.
    inside *= 1.-.82*smoked;
    coat *= mix(vec3(1.),vec3(.32,.275,.24),smoked);
    // Cool coated curtain walls. Reflections sample the same roof field
    // and sky as other windows, with less light from the room behind.
    if(pane.w==5.) {
      coat = mix(vec3(.46,.64,.73),vec3(.59,.74,.82),variation);
      coating = mix(.61,.94,pow(glancing,2.2));
      inside += vec3(.028,.049,.068)*(1.-dark);
    }
    vec3 glass = mix(inside,view*coat,coating);
    vec2 reveal = size-abs(at);
    float edge = min(reveal.x,reveal.y);
    float depth = smoothstep(.0,.13+pixel,edge);
    float bead = 1.-smoothstep(.012-pixel,.025+pixel,edge);
    glass *= .63+.37*depth;
    glass = mix(glass,vec3(.015,.019,.023),bead*(1.-smoothstep(.025,.086,pixel)));
    gl_FragColor = vec4(glass,1.);
    #endif
    #ifdef BLOCK_GLASS
    }
    #endif
    #ifdef SCREENED_GLASS
    }
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

// The geometry is a batch of world-space quads. Its room attribute
// stores width and height in feet, a stable [0,1] seed, and a pane class
// (0 home, 1 office, 2 shop, 3 door, 4 smoked office, 5 reflective curtain wall,
// 6 additional street display, 7 matching door, 8 library / gallery, 9 its door,
// 10 translucent glass block).
// The caller owns the shared roof field.
export function avenueGlass(T, sky, field, mobile = false, clear = false, finishes = {}) {
  const atlas = clear ? null : roomAtlas(T, mobile);
  const material = new T.ShaderMaterial({
    name: "Mass Ave • room and street glazing",
    side: clear ? T.FrontSide : T.DoubleSide,
    transparent: clear,
    depthWrite: !clear,
    fog: true,
    defines: { ...(mobile && { COMPACT_GLASS: 1 }), ...(clear && { CLEAR_ATRIUM: 1 }), ...finishes },
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...(summerPreview && summerUniforms),
      high: sky.high,
      low: sky.low,
      towardSun: sky.towardSun,
      nightFactor: sky.nightFactor,
      lateNight: sky.lateNight ?? { value: false },
      dusk: sky.dusk,
      cloudBias: sky.cloudBias,
      bwInterior: { value: atlas?.map ?? null },
      roof: { value: field.texture },
      fieldCenter: { value: field.center },
      fieldSpan: { value: field.span },
    },
    vertexShader,
    fragmentShader,
  });
  // Terrain seats the pane vertices in world space. The room and the
  // shared reflection field remain relative to the foot of the building.
  material.userData.architecture = true;
  material.defaultAttributeValues.wallBase = [0];
  if (atlas) material.addEventListener("dispose", atlas.release);
  return material;
}
