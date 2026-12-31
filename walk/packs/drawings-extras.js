/*! Part of Walk. The notice for code from Boston Drive is in walk/app.js. */
import{Fd as E,Rd as Y,Vd as F,rc as A}from"./core.js?v=f97135cf2d56";var P=`
  #ifdef SCREENED_GLASS
  vec3 screenedPane(bool tinted,vec3 n,vec3 reflected,vec3 ray,vec2 at,vec2 size,float id,float pixel) {
    // The coarse reflection map assigns the height of the pavilion to
    // the whole lot. Advance the ray past its lower terrace before tracing.
    vec3 r = normalize(reflected);
    vec3 startPoint = point-vec3(0.,floorY,0.)+r*(tinted?0.:13.2/max(.39,ray.z));
    vec3 view = cityMirror(startPoint,n,r,pixel);
    float glancing = 1.-clamp(ray.z,0.,1.);
    float bounce = mix(.218,.6,pow(glancing,2.82));
    // Project a ray onto the blind about four inches behind the pane.
    // Extend the bound beyond grazing angles to avoid whipping the pattern.
    vec2 screen = at+ray.xy*.105/max(.19,ray.z);
    float openness = fract(id*31.16+.59);
    float down = step(.25,openness);
    float y = screen.y/(tinted?.07:.054);
    float detail = 1.-smoothstep(.004,.041,pixel);
    float blade = smoothstep(.15,.31,fract(y))*(1.-smoothstep(.82,.96,fract(y)));
    if (tinted) {
      // The lower office has gray slats behind dark glass. Filter the
      // narrow gaps in the distance without drawing a mesh per blade.
      vec3 body = vec3(.033,.035,.032)*(.32+.68*(1.-dark));
      body *= .84+detail*(blade-.62)*1.19;
      return mix(body,view*vec3(.42,.44,.46),bounce);
    }
    float shade = .79+detail*(blade-.62)*.84;
    float depth = clamp((screen.y+size.y)/(2.*size.y),0.,1.);
    vec3 skyLight = vec3(.075,.113,.124)*(.55+.45*depth);
    skyLight *= mix(.52,.90+.25*openness,down);
    float warm = smoothstep(.09,.72,dark);
    vec3 glow = mix(vec3(.45,.304,.14),vec3(1.26,.873,.401),depth);
    glow *= .74+.3*openness+.1*down;
    vec3 inside = mix(skyLight,glow,warm)*mix(1.,shade,down);
    // Narrow shadow along the two vertical beads, softened in the distance.
    float edge = size.x-abs(at.x);
    inside *= .58+.42*smoothstep(.0,.047+pixel,edge);
    return mix(inside,view*vec3(.481,.681,.702),bounce);
  }
  #endif
`;var $=`
  #ifdef BLOCK_GLASS
  vec3 blockLight(vec3 eye,vec3 n,vec3 tangent,float id,float pixel) {
    vec2 steps = max(vec2(1.),floor(pane.xy*1.5+.5));
    vec2 wall = localUV*steps;
    vec2 tile = floor(wall);
    vec2 q = fract(wall)-.5;
    float cell = oc_hash(tile+vec2(id*57.3,id*97.1));
    float edge = .5-max(abs(q.x),abs(q.y));
    float width = max(.004,pixel*2.53);
    float detail = 1.-smoothstep(.072,.36,width);
    float joint = 1.-smoothstep(.027-width,.027+width,edge);
    float groove = smoothstep(.018,.07,edge)*(1.-smoothstep(.06,.16,edge));
    float ripple = sin(q.x*17.+cell*4.)*cos(q.y*15.+cell*2.);
    vec2 tilt = (q*(.15+.77*groove)+vec2(cell-.5,ripple)*.051)*detail;
    vec3 normal = normalize(n+tangent*tilt.x+vec3(0.,tilt.y,0.));
    vec3 bounce = reflect(eye,normal);
    vec3 view = cityMirror(point-vec3(0.,floorY,0.),n,bounce,pixel);
    float daylight = (1.-dark*.89)*(.71+.29*max(0.,dot(normal,towardSun)));
    float watts = (.9+.1*id)*dark;
    vec3 body = vec3(.054,.083,.062)*daylight+vec3(.183,.156,.094)*watts;
    body *= 1.+detail*(.26*(cell-.5)+.084*ripple-.59*groove);
    float glancing = 1.-clamp(dot(-eye,normal),0.,1.);
    vec3 glass = body+view*vec3(.52,.66,.59)*(.17+.58*pow(glancing,3.));
    float shine = max(0.,dot(normal,normalize(vec3(-.44,.62,.35)+n)));
    glass += vec3(.24,.33,.29)*detail*groove*(.22+.78*shine)*(daylight+.18*watts);
    vec3 mortar = vec3(.276,.265,.212)*(daylight+.33*watts);
    return mix(glass,mortar,mix(.091,joint,detail));
  }
  #endif
`;function O({c:r,draw:n,box:o,oval:s,table:f,frame:d,pot:g,pendant:v,lightPool:u,rnd:a,pick:w,shelf:z}){let S="#bc8c46",m="#51382e",y="#f1deb8",h="#232628",b=["#bf634a","#d2bb74","#295554","#eaddc2","#8898a3"];function k(e,t){let i=r.createLinearGradient(0,0,0,160);i.addColorStop(0,"#312e2a"),i.addColorStop(.38,e),i.addColorStop(1,t),o(0,0,256,160,i),o(0,100,256,60,t),o(0,99,256,5,m);for(let l=1;l<256;l+=18)o(l,103,2,57,"#17161646");o(0,152,256,8,h)}function C(e,t){for(let i of[-1,1]){let l=e+i*31;o(l-3,t-7,6,52,m),o(l-9,t-7,18,23,m),o(l-10,t+13,20,5,"#97603f")}o(e-3,t,6,45,h),o(e-24,t,48,5,"#b5804d");for(let i of[e-13,e+7])o(i,t-7,7,7,y),s(i+4,t-7,3.6,1.1,"#493122"),s(i+7,t-4,1.8,2.1,y)}n(36,()=>{k("#c3af87","#625646");for(let e of[5,89,173]){o(e,26,77,97,m),o(e+3,29,71,90,"#967752");for(let t=e+6;t<e+74;t+=6)for(let i=32;i<119;i+=6)o(t,i,1.4,1.4,"#583d30");for(let t=e+8;t<e+69;t+=14){let i=39+9*a();o(t,i,4,36,w(b)),o(t-2,i,8,19,"#3b4141"),o(t,i+27,4,9,"#e59242"),s(t+1,i+60,5,6,h),s(t+1,i+60,3,4,"#a58155")}u(e+39,22,45)}}),n(40,()=>{f(23,123,210);for(let e=0;e<12;e++){let t=25+17*e,i=e%4?21:29;o(t,123-i,15,i,w(b)),o(t+2,129-i,11,5,y),o(t,121-i,15,3,h)}v(42,28)}),n(37,()=>{k("#efdbc4","#a78e6a"),o(9,24,238,4,h);for(let e=0;e<13;e++){let t=11+e*18;if(o(t,29,15,56+25*a(),w(b)),o(t+1,34,2,48,"#fff9e333"),o(t+13,29,2,55,"#00000033"),e%2===0)for(let i=0;i<6;i++)o(t,41+i*8,14,1.5,y)}u(87,17,66),u(194,28,51)}),n(41,()=>{for(let e of[35,132,204])f(e-25,125,51),g(e,124,1+a()*.65,!0);v(83,44),v(169,32)}),n(38,()=>{k("#d4a06b","#795442"),o(18,34,87,62,m),o(22,38,79,54,"#25302b");for(let e=0;e<6;e++)o(27,43+e*8,20+a()*29,1.32,y),o(83,43+e*8,10,1.32,y);for(let e=0;e<2;e++){o(119,46+e*22,126,4,m);for(let t=0;t<12;t++){let i=37+e*22;o(122+t*10,i,6,9,t%4?y:S),o(122+t*10,i-2,7,2,h)}}o(30,107,201,47,"#915335"),o(23,101,216,7,"#b2936d"),o(112,78,68,23,"#969795"),o(114,82,64,13,"#414442");for(let e of[126,142,158])s(e,85,3,3,S);o(188,91,23,10,h),o(193,73,15,18,"#642f24");for(let e of[59,133,206])u(e,21,58)}),n(42,()=>{for(let e of[52,140,221])C(e,108),v(e,30+9*a())}),n(39,()=>{k("#925434","#49291b");for(let e of[14,98,182]){o(e,16,60,89,m),o(e+4,21,52,82,"#342421");for(let t=0;t<3;t++){let i=46+t*26;o(e+4,i,52,2,S);for(let l=0;l<7;l++){let c=e+7+l*7,p=9+a()*8,x=w(["#744734","#414b34","#92742f","#7f3524"]);o(c,i-p,5,p,x),o(c+1.5,i-p-4,2,4,x),o(c,i-p+3,5,5,y)}}u(e+32,26,27)}d(75,36,22),o(0,111,256,8,"#c29156"),o(0,119,256,36,m),o(0,146,256,3,S)}),n(43,()=>{for(let e of[38,125,214])o(e-3,113,6,47,h),s(e,113,19,6,"#772f25"),o(e-15,84,30,14,m),o(e-15,94,4,20,m),o(e+11,94,4,20,m),v(e+13,49),s(e+13,44,17,9,"#295643")}),n(44,()=>{k("#c4b99e","#988563");for(let e of[5,88,171])z(e,42,79,5,!1),o(e-1,35,81,6,"#ac7845"),o(e+14,36,36,4,"#e8ddc9"),u(e+35,26,30);o(0,144,256,9,"#6c4832")}),n(46,()=>{f(16,119,217);for(let e of[48,161])o(e,127,3,33,h),o(e+33,127,3,33,h),o(e-1,111,39,27,"#376464"),o(e,112,36,17,"#588788"),o(e+33,76,3,42,S),o(e+18,75,31,7,h),o(e+20,81,27,3,"#fff4c4"),o(e+47,115,21,3,b[1]),o(e+48,110,25,4,b[2]),u(e+32,89,15)}),n(45,()=>{k("#d1cbbd","#c7bcab");for(let e of[16,98,187])d(e,50,51),u(e+25,38,36)}),n(47,()=>{o(25,108,38,52,y),o(55,108,8,52,"#cabca7"),s(44,94,9,15,"#99553b"),s(42,74,5,12,"#bb754e"),o(124,125,105,5,h);for(let e of[128,222])o(e,130,3,30,h);for(let e of[132,166,199])o(e,100,25,25,b[3]),o(e+4,104,17,15,w(b))})}var U=new Map;function V(r,n){let o=n?.5:1,s=U.get(o);if(!s){let d=document.createElement("canvas");d.width=1024*o,d.height=1920*o;let g=d.getContext("2d");g.scale(o,o),W(g);let v=new r.CanvasTexture(d);v.flipY=!1,v.colorSpace=r.SRGBColorSpace,v.name="Mass Ave \u2022 illustrative room elevations",s={map:v,users:0},U.set(o,s)}s.users++;let f=!1;return{map:s.map,release(){f||(f=!0,--s.users||(U.delete(o),s.map.dispose()))}}}function W(r){let n=1521,o=()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296,s=e=>e[Math.floor(o()*e.length)],f="#232529",d="#684436",g="#fae2ae",v="#c1934d",u=["#913a2e","#8aa991","#ebc774","#30595f","#cdc7b4","#df7958","#6a6d7f"];function a(e,t,i,l,c){r.fillStyle=c,r.fillRect(e,t,i,l)}function w(e,t,i,l,c,p=0){r.fillStyle=c,r.beginPath(),r.ellipse(e,t,i,l,p,0,2*Math.PI),r.fill()}function z(e,t,i){let l=r.createRadialGradient(e,t,0,e,t,i);l.addColorStop(0,"#fff6cacc"),l.addColorStop(.4,"#ffd28b44"),l.addColorStop(1,"#f6b96800"),a(e-i,t-i,2*i,2*i,l)}function S(e,t){a(e-.8,0,1.6,t,f),z(e,t+3,29),w(e,t,8,8,"#fff7d7"),a(e-4,t-11,8,5,v)}function m(e,t,i,l=!1){r.save(),r.translate(e,t),r.scale(i,i);for(let c=0;c<11;c++){let p=(c-5)*.19+o()*.12,x=12+24*o();r.save(),r.translate(0,-11),r.rotate(p),a(-.65,-x,1.3,x,"#354537"),w(0,-x,3.5,10,s(["#809348","#1a473c","#37785a"])),l&&c%2&&(w(0,-x-6,5,5,s(["#ce5086","#fc8061","#ffeac6"])),w(0,-x-6,1.8,1.8,"#fcb65b")),r.restore()}a(-9,-14,18,14,"#ae583c"),a(-10,-15,20,4,"#e28d61"),a(5,-11,4,11,"#733e31"),r.restore()}function y(e,t,i,l,c){a(e,t,i,l*21+3,f);for(let p=0;p<l;p++){let x=t+21*(p+1);for(let L=e+4;L<e+i-9;L+=c?11:5){let B=8+o()*10;a(L,x-B,c?8:4,B,s(u)),a(L,x-B+1.5,c?8:4,c?4:1,g)}a(e+2,x,i-4,3,d),a(e+2,x,i-4,1,v)}}function h(e,t,i){a(e+2,t+3,i,53,"#00000040"),a(e,t,i,53,f),a(e+2,t+2,i-4,49,"#f2e9d8"),a(e+6,t+6,i-12,41,s(u)),w(e+i/2,t+22,11,11,g);for(let l=0;l<3;l++)a(e+6,t+30+l*5,i-12,5,s(u))}function b(e,t,i){a(e,t,i,6,d),a(e,t,i,2,"#b1794d");for(let l of[5,i-9])a(e+l,t+6,4,160-t,f)}function k(){a(0,1,256,10,"#554f48"),a(0,10,256,2,"#ece7d7"),a(35,15,169,145,"#2b3034");for(let e of[38,79,120,161]){a(e,18,39,136,"#556269"),a(e,18,3,136,"#768185"),a(e+4,23,35,1,"#fff3d7"),a(e,69,39,57,"#b2bcbd77");for(let t of[61,65,131])a(e,t,39,2,"#e9ede774")}a(82,35,76,121,"#27292b"),a(89,40,62,116,"#4c4a44"),a(105,53,34,99,"#363c40"),a(108,55,28,95,"#626c72"),a(114,43,17,2,g),a(0,151,256,9,"#5e5b56"),z(20,37,49),z(233,41,57),m(225,156,1.58)}function C(e,t){r.save(),r.translate(e%4*256,Math.floor(e/4)*160),r.beginPath(),r.rect(0,0,256,160),r.clip(),t(),r.restore()}for(let e=0;e<16;e++){let t=e>=8&&e<12,i=e>=12;C(e,()=>{let l=r.createLinearGradient(0,0,0,160);if(l.addColorStop(0,"#817261"),l.addColorStop(.23,t?"#e6e8eb":"#f4deb8"),l.addColorStop(1,s(["#897965","#878878","#968882"])),a(0,0,256,160,l),a(0,151,256,9,d),e===15)k();else if(i){for(let p of[8,177])y(p,29,71,6,e%2);a(85,31,86,66,"#263733");for(let p=0;p<6;p++)a(90,38+p*9,20+30*o(),2,g),a(151,38+p*9,12,2,g);b(77,116,101),a(102,101,34,16,f);for(let p of[42,128,212])z(p,29,57)}else t&&e%2?k():(e%2?y(10,20,59,6,!1):h(16,31,48),t?(a(95,36,138,56,"#707579"),a(97,38,134,52,"#ced3d4"),a(107,87,10,3,d)):(h(80,26,86),e%3?h(182,31,55):y(181,25,62,6,!1))),t||(a(75,103,89,43,s(u)),a(69,125,103,21,d),a(75,122,89,17,"#be9369"),w(92,115,13,12,g),m(200,159,1.6)),z(110,25,75);let c=r.createLinearGradient(0,0,256,0);c.addColorStop(0,"#2319138a"),c.addColorStop(.4,"#47362900"),c.addColorStop(1,"#23191363"),a(0,0,256,160,c)}),C(16+e,()=>{if(i){if(e!==15)for(let l of[50,206])S(l,23+10*(e%2));if(e===12&&y(27,99,205,3,!0),e===13){b(17,114,222);for(let l of[39,101,159,211])m(l,114,.95,!0)}if(e===14){b(35,107,184);for(let l of[56,108,160,192])a(l-6,91,12,16,g),a(l-7,89,14,3,d),a(l-6,97,12,7,"#246351")}if(e===15){a(35,150,4,10,f),a(101,150,4,10,f),a(31,133,79,18,"#55423a"),a(32,124,77,14,"#71625c"),a(30,138,81,5,"#85726b"),a(177,154,26,6,f),a(189,100,3,57,"#898580");for(let l=0;l<3;l++){let c=91+l*14;a(180,c,19,14,"#cccbc6"),a(181,c+1,9,5,"#752b31"),a(180,c+10,19,4,"#817d78")}}}else{if(t?e%2===0:e%2){b(26,112,193);for(let l of[59,137])a(l,74,52,31,f),a(l+21,104,8,8,f),a(l+3,77,46,25,s(["#56737e","#b8dde1","#283238"]))}m(e%2?224:51,159,1.2+.5*o()),t||S(176,48)}})}for(let e=0;e<4;e++)C(32+e,()=>{m(132,160,2+o()*.75,e%2),e>1&&m(60,160,1.3,!0)});O({c:r,draw:C,box:a,oval:w,table:b,frame:h,pot:m,pendant:S,lightPool:z,rnd:o,pick:s,shelf:y})}function Ae(r,n){let o=String(r||""),s=/caf[ée]|caff|cà phê|coffee|dunkin|bakery|pizza|kitchen|tavern|restaurant|grill|matcha|subs|lounge|chicken/i,f=/phoenix|monkfish|chipotle|viale|spices|dosa|clover|donkey|lamb|zuzu|chila|veggie|middle east|jaho|si cara|asmara|mcdonald|life alive/i,d=0;return/florist|flowers/i.test(o)?d=1:/bank|advisors|citizens|santander|optometry|t-mobile|^\d+$/i.test(o)?d=3:(s.test(o)||f.test(o))&&(d=2),(d+Math.max(0,Math.min(.9999,n)))/4}var T=`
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
`,I=`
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
`,K=`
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
`,H=`
  #include <fog_pars_fragment>
  flat varying vec4 pane;
  varying vec2 localUV;
  flat varying float floorY;
  varying vec3 point, outward;
  uniform vec3 high, low, towardSun;
  uniform float nightFactor, dusk, cloudBias;
  uniform bool lateNight;
  float dark;
  ${E}
  ${I}
  ${K}
  ${A?F():""}
  ${$}
  ${P}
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
    if (pane.w==${11}.||pane.w==${12}.) {
      gl_FragColor = vec4(screenedPane(pane.w==${12}.,n,reflected,ray,at,size,id,pixel),1.);
    } else {
    #endif
    #ifdef BLOCK_GLASS
    if (pane.w==${10}.) {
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
    ${A?"view=summerAvenue(view,point-vec3(0.,floorY,0.),normalize(reflected),n,1.-dark,pixel);":""}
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
`;function _e(r,n,o,s=!1,f=!1,d={}){let g=f?null:V(r,s),v=new r.ShaderMaterial({name:"Mass Ave \u2022 room and street glazing",side:f?r.FrontSide:r.DoubleSide,transparent:f,depthWrite:!f,fog:!0,defines:{...s&&{COMPACT_GLASS:1},...f&&{CLEAR_ATRIUM:1},...d},uniforms:{...r.UniformsUtils.clone(r.UniformsLib.fog),...A&&Y,high:n.high,low:n.low,towardSun:n.towardSun,nightFactor:n.nightFactor,lateNight:n.lateNight??{value:!1},dusk:n.dusk,cloudBias:n.cloudBias,bwInterior:{value:g?.map??null},roof:{value:o.texture},fieldCenter:{value:o.center},fieldSpan:{value:o.span}},vertexShader:T,fragmentShader:H});return v.userData.architecture=!0,v.defaultAttributeValues.wallBase=[0],g&&v.addEventListener("dispose",g.release),v}export{Ae as a,K as b,_e as c};
