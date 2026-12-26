// Survey units here are local feet. Only the projected UVs rotate. The
// corners, holes, slope and picking triangles remain those of the walk.
import { pavingGLSL, pavingGrain } from "./paving-grain.mjs";
import covers from "../walk/paving-covers.json" with { type: "json" };

const directions = new WeakMap();
export function slabAxis(ring) {
  if (directions.has(ring)) return directions.get(ring);
  // Vote for the dominant pair of perpendicular directions using a
  // fourth-angle mean. Opposite edges and the short returns reinforce
  // the long edges. A rounded corner cannot steer an entire slab field.
  let a = 0,
    b = 0;
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length;
    const x = ring[j] - ring[i],
      y = ring[j + 1] - ring[i + 1];
    const l2 = x * x + y * y;
    if (!l2) continue;
    const s = x * x - y * y,
      t = 2 * x * y;
    a += (s * s - t * t) / l2;
    b += (2 * s * t) / l2;
  }
  const angle = Math.atan2(b, a) / 4;
  const axis = [Math.cos(angle), Math.sin(angle)];
  directions.set(ring, axis);
  return axis;
}

// A lid is a 32-sided fan. This preserves the round silhouette even in a
// cutaway mode that replaces the detailed materials with transparent ones.
// The grid records only the center, not the ironwork or its dimensions.
export function roadCovers(append, x, y, radius = 445) {
  for (const [a, b, , river] of covers) {
    const east = a / 10,
      north = b / 10;
    if (x == null ? !river : (x - east) ** 2 + (y - north) ** 2 > radius ** 2) continue;
    append(east, north);
  }
}
export function coverFan(x, y, emit, indices) {
  const start = emit(x, y, 0, 0);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    const u = Math.cos(a),
      v = Math.sin(a);
    emit(x + 1.38 * u, y + 1.38 * v, u, v);
    indices.push(start, start + i + 1, start + ((i + 1) % 32) + 1);
  }
}

export const stoneGLSL = `
vec3 pvConcrete(vec2 p, vec2 grid) {
  vec2 f = fract(grid);
  vec2 dist = min(f,1.-f)*5.;
  float joint = min(dist.x,dist.y);
  float aa = clamp(length(fwidth(p))*.39,.007,.19);
  float near = 1.-smoothstep(.07,.51,length(fwidth(p)));
  vec4 sand = texture2D(pvBed,p*.109);
  vec4 haze = texture2D(pvBed,p*.019);
  vec4 bloom = texture2D(pvBed,p*.0037);
  float slab = pvHash(floor(grid));
  vec3 tone = mix(vec3(.439,.428,.400),vec3(.604,.555,.474),.16+.73*slab);
  float age = .34*(bloom.b-.5) + .28*(haze.b-.5);
  float broom = texture2D(pvBed,grid*vec2(.016,.39)).g-.5;
  joint += .018*(sand.g-.5) + .008*(haze.g-.5);
  float edge = 1.-smoothstep(.105,.155+aa,joint);
  float cut = 1.-smoothstep(.011,.024+aa,joint);
  float lip = smoothstep(.015,.038+aa,joint)*(1.-smoothstep(.049,.078+aa,joint));
  float cracks = haze.a*smoothstep(.53,.93,bloom.b+slab*.27);
  tone *= 1.+age+.31*(sand.r-.475)+near*(broom*.124 - cracks*.54);
  tone *= 1. + near*(edge*.061 + lip*.126 - cut*.75);
  return tone;
}
vec3 pvClay(vec2 p,vec2 feet) {
  // Running bond. A small dark recess, a lightly rolled lip and slightly
  // rounded corners keep individual pavers readable in grazing light.
  vec2 q=feet*vec2(1.5,3.);
  q.x+=.5*floor(q.y);
  vec2 side=(.5-abs(fract(q)-.5))*vec2(.667,.333);
  float gap = min(side.x,side.y);
  float aa = clamp(length(fwidth(p))*.36,.002,.067);
  vec4 grit = texture2D(pvBed,p*.07);
  float brick=pvHash(floor(q));
  float stain = texture2D(pvBed,p*.0062).b-.5;
  gap -= .008*grit.g + .008*(1.-smoothstep(.0,.031,max(side.x,side.y)));
  float mortar=1.-smoothstep(.001,.013+aa,gap);
  float roll=1.-smoothstep(.003,.035+aa,gap);
  vec3 tone = mix(vec3(.222,.071,.046),vec3(.445,.186,.099),brick);
  tone = mix(tone*(1.+.165*roll),vec3(.106,.074,.059),mortar);
  tone = mix(tone,vec3(.314,.119,.074),smoothstep(.08,.42,length(fwidth(p))));
  return tone*(1.+.39*(grit.r-.47)+.51*stain);
}
vec3 pvGranite(vec3 base,vec2 p,float s,float height) {
  float aa = clamp(fwidth(s)*.48,.006,.36);
  vec4 mineral=texture2D(pvBed,p*.13+vec2(.0,height*.19));
  float edge = abs(fract(s/6.85)-.5)*6.85;
  float joint = 1.-smoothstep(.012,.051+aa,edge + .018*(mineral.g-.5));
  float stain = texture2D(pvBed,p*.029).b;
  float tone = pvHash(vec2(floor(s/6.85+.5),71.));
  float runoff = 1.-smoothstep(.03,.31,height);
  return base * (1.+.72*(mineral.r-.47)+.23*(mineral.g-.5)+.22*(tone-.5)+.24*(stain-.5))
              * (1.-.53*runoff) * (1.-.69*joint*(1.-smoothstep(.1,.42,aa)));
}
vec3 pvIron(vec2 p,vec2 q) {
  float r = length(q), aa = clamp(fwidth(r)*.61,.004,.15);
  vec4 grit = texture2D(pvBed,p*.112);
  float rot = pvHash(floor(p-q*1.38+.01));
  vec2 tile = mat2(.8,-.6,.6,.8)*q*9.;
  vec2 f = abs(fract(tile)-.5);
  float waffle = smoothstep(.225,.36+aa,max(f.x,f.y));
  float band = 1.-smoothstep(.026,.036+aa,abs(r-.59));
  float keyhole = 1.-smoothstep(.037,.049+aa,length(vec2(abs(q.x)-.51,q.y)));
  float fine = 1.-smoothstep(.017,.105,length(fwidth(q)));
  vec3 iron = mix(vec3(.063,.064,.064),vec3(.089,.065,.049),rot);
  iron *= 1.+fine*(.59*waffle-.33+band*.79-keyhole*.81)+.29*(grit.g-.5);
  float seat=1.-smoothstep(.014,.028+aa,abs(r-.726));
  float rim=1.-smoothstep(.018,.025+aa,abs(r-.78));
  iron *= 1.+rim*.77 - seat*.93;
  vec3 seal=mix(vec3(.044,.038,.034),vec3(.090,.083,.078),smoothstep(.88,1.,r))*(.59+grit.r);
  return mix(iron,seal,smoothstep(.827,.864+aa,r+.056*(grit.g-.5)));
}
`;

// Surface tags in the otherwise unused UVs of the solid batch keep paint,
// granite and iron in one draw call. Water uses the untagged path.
export function streetStone(shader) {
  shader.uniforms.pvBed = { value: pavingGrain() };
  shader.vertexShader =
    "varying vec2 pvTag;\n" +
    shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\npvTag=uv;");
  shader.fragmentShader =
    "varying vec2 pvTag;\n" +
    pavingGLSL +
    stoneGLSL +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec3 surface = cameraPosition - vViewPosition * mat3(viewMatrix);
      if(pvTag.y>=2.9 && pvTag.y<=5.1)
        diffuseColor.rgb = pvIron(surface.xz,vec2(pvTag.x,4.-pvTag.y));
      else if(pvTag.y<-.5) diffuseColor.rgb = pvGranite(diffuseColor.rgb,surface.xz,pvTag.x,pvTag.y+1.);
      else if(abs(pvTag.y-1.)<.08) diffuseColor.rgb = pvGranite(diffuseColor.rgb,surface.xz,pvTag.x,surface.y);
      else if(abs(pvTag.y-2.)<.08 || (surface.y>.012 && surface.y<.04)) diffuseColor.rgb = pvPaint(diffuseColor.rgb,surface.xz);
    `,
    );
}

export function sidewalkStone(shader) {
  shader.uniforms.pvBed = { value: pavingGrain() };
  // A constant tag per polygon survives the cut along the terrain lattice.
  // Untagged paths and other studies use the previous finish.
  shader.vertexShader = "attribute float pavingType; varying float pvKind;\n" +
    shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\npvKind=pavingType;");
  shader.fragmentShader =
    "varying float pvKind;\n" + pavingGLSL +
    stoneGLSL +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec3 pAve = cameraPosition - vViewPosition * mat3(viewMatrix);
      vec2 ave = pAve.xz - vec2(2187.6,4507.);
      vec2 st = mat2(-.782,.623,-.623,-.782) * ave;
      float clay = (1.-smoothstep(56.,91.,abs(st.y))) *
          smoothstep(-1110.,-920.,st.x)*(1.-smoothstep(510.,590.,st.x));
      // The MIT study has a thin band of red clay, except across Lobby 7.
      vec2 mit = pAve.xz - vec2(5008.,6873.);
      vec2 campus = mat2(.41,.912,.912,-.41) * mit;
      if (abs(campus.x)<255. && abs(campus.y)<62.) {
        float border = abs(abs(campus.y)-35.8);
        clay = (1.-smoothstep(2.84,2.96,border)) * smoothstep(22.,23.,abs(campus.x));
        st = campus;
      }
      // Mapped concrete and brick take precedence over the old corridor
      // estimate, except for the narrow hand-drawn Lobby 7 edging.
      if(pvKind>.5 && !(abs(campus.x)<255. && abs(campus.y)<62. && clay>0.)) {
        clay = float(pvKind>1.5 && pvKind<2.5);
        st = vMapUv*5.;
      }
      if(pvKind>2.5) {
        vec4 grit = texture2D(pvBed,pAve.xz*.092);
        vec4 dust = texture2D(pvBed,pAve.xz*.017);
        if(pvKind>3.5) {
          // Open planting beds sit just above the grass infill.
          vec3 earth=mix(vec3(.061,.032,.017),vec3(.18,.108,.052),dust.b);
          diffuseColor.rgb=pvDebris(earth*(.24+grit.r+grit.g*.64),pAve.xz,1.,length(fwidth(pAve.xz)));
        } else {
          vec3 asphalt=mix(vec3(.083,.084,.085),vec3(.196,.179,.157),dust.b);
          diffuseColor.rgb=asphalt*(.42+grit.r+grit.g*.24)*(1.-.56*dust.a);
        }
      } else {
        vec3 concrete = pvConcrete(pAve.xz,vMapUv);
        diffuseColor.rgb = mix(concrete,pvClay(pAve.xz,st),clay);
      }
    `,
    );
}
