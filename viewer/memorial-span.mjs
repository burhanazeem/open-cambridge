// Illustrated finishes at the two cross decks. Inputs are local feet and
// the long axis of the panel. Reuse the road tile for stone, runoff and paint.
export const bridgeFinish = `
vec3 spanColor(vec3 base, vec3 xyz, float kind, float bearing, bool deck){
  vec2 e=vec2(cos(bearing),-sin(bearing));
  vec2 p=vec2(dot(xyz.xz,e),deck?dot(xyz.xz,vec2(-e.y,e.x)):xyz.y);
  // Adjacent parallel girders weather independently.
  float stripe=dot(xyz.xz,vec2(-e.y,e.x));
  vec2 localUV=p+vec2(kind>12.5 && kind<13.5?floor((stripe+3.35)/6.)*13.7:0.,0.);
  vec4 aggregate=texture2D(pvBed,localUV*.082);
  vec4 scale=texture2D(pvBed,localUV*.009);
  vec4 run=texture2D(pvBed,localUV*vec2(.033,.002));
  float stain=smoothstep(.535,.79,run.b+.13*(aggregate.g-.5));
  float wet=1.-smoothstep(-4.09,-1.34,xyz.y+(scale.b-.5)*1.41);
  float grain=.54*(aggregate.r-.47)+.43*(aggregate.b-.5);
  float aa=clamp(length(fwidth(p))*.39,.005,.21);
  if(kind<12.5){
    float row=floor((p.y+.41)/1.84);
    float width=3.24+2.13*pvHash(vec2(row,3.14));
    vec2 block=vec2(p.x/width+mod(row,2.)*.435,(p.y+.41)/1.84);
    vec2 cut=(.5-abs(fract(block)-.5))*vec2(width,1.84);
    float joint=min(cut.x,cut.y)+.083*(aggregate.g-.5);
    float line=1.-smoothstep(.019,.073+aa,joint);
    float facet=1.-smoothstep(.044,.154+aa,joint);
    float widthShade=pvHash(floor(block));
    vec3 stone=mix(vec3(.79,.80,.79),vec3(1.16,1.15,1.11),widthShade);
    float relief=facet*mix(-.19,.29,step(.5,fract(block.y)))-.39*line;
    base*=stone*(1.+grain+.57*(scale.b-.5)-.18*stain+relief*(1.-smoothstep(.091,.21,aa)));
    base*=mix(vec3(1.),vec3(.33,.395,.381),wet);
  }else if(kind<13.5){
    float dust=smoothstep(.52,.68,run.g+scale.b*.23-.09);
    base*=1.+.64*grain+.45*(scale.b-.5)-.22*stain;
    base=mix(base,vec3(.154,.061,.027),dust*stain*.31);
  }else{
    float panel=abs(fract(p.x/8.)-.5)*8.;
    float split=1.-smoothstep(.018,.052+aa,panel);
    base*=1.+grain+.39*(scale.b-.5)-.30*stain-.38*split-.34*wet;
  }
  return max(vec3(.003),base);
}
`;

// Paired bottom flanges, transverse stiffeners, and the shadow line under
// the coping. Everything sits above the existing underside of the deck.
export function spanDetails(box, left, width, depth) {
  const far = left + width;
  for (let j = -depth / 2; j <= depth / 2; j += 6) {
    box(left, j - 0.24, 0, width, 1.03, 0.14, 0x344140, 13);
    box(left, j - 0.16, 0.88, width, 0.87, 0.13, 0x263234, 13);
    if (j > -depth / 2 && j < depth / 2 - 6) continue;
    for (let x = left + 2; x < far; x += 8) box(x, j - 0.14, 0.11, 0.145, 0.84, 0.79, 0x546664, 13);
  }
  for (const sign of [-1, 1]) {
    const l = (sign * depth) / 2;
    box(left, l - 0.62, 3.12, width, 1.25, 0.24, 0x494542, 14);
    box(left, l - 0.74, 6.39, width, 1.48, 0.24, 0x695e53, 14);
    for (let u = left + 2; u < far; u += 16) {
      box(u, l - 0.14, 1.1, 0.18, 0.27, 2.15, 0x625b51, 14);
    }
  }
}
