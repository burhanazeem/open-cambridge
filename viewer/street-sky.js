export const streetSkyGLSL = `
// streetSky: shared daylight sky + window reflection lookup. Linear RGB in/out. Y up, world space.
float oc_hash(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float oc_noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);
 float a=oc_hash(i),b=oc_hash(i+vec2(1.0,0.0)),c=oc_hash(i+vec2(0.0,1.0)),d=oc_hash(i+vec2(1.0,1.0));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float oc_lum(vec3 c){return dot(c,vec3(0.2126,0.7152,0.0722));}
vec3 streetSky(vec3 dir,vec3 sunDir,vec3 high,vec3 low){
 dir=normalize(dir);sunDir=normalize(sunDir);
 float h=dir.y;float g=max(dot(dir,sunDir),0.0);float sunUp=clamp(sunDir.y,0.0,1.0);
 vec3 col=mix(low,high,pow(clamp(h,0.0,1.0),0.45));
 col=mix(col,low*0.55,(1.0-smoothstep(-0.25,0.0,h)));
 float haze=exp(-abs(h)*9.0);
 vec3 hazeCol=mix(low,vec3(oc_lum(low)),0.35)*1.08;
 col=mix(col,hazeCol,haze*0.55);
 col+=low*(pow(g,8.0)*0.35+pow(g,64.0)*0.8)*(0.4+0.6*sunUp);
 vec2 uv=clamp(dir.xz/(max(h,0.0)+0.18),vec2(-40.0),vec2(40.0));
 float n=oc_noise(uv*1.3)*0.55+oc_noise(uv*2.9+vec2(17.0,3.0))*0.30+oc_noise(uv*6.1+vec2(-5.0,11.0))*0.15;
 float c1=smoothstep(0.52,0.78,n);
 float c2=smoothstep(0.60,0.85,oc_noise(uv*0.6+vec2(41.0,-9.0)))*0.5;
 float cov=clamp(c1+c2*(1.0-c1),0.0,1.0)*smoothstep(0.02,0.12,h)*(1.0-haze*0.6);
 float lm=max(max(low.r,low.g),low.b);
 vec3 cloudLit=mix(low,vec3(lm),0.6)*1.05*(0.75+0.25*sunUp)+low*pow(g,4.0)*0.32;
 vec3 cloudShade=mix(low,high,0.3)*0.7;
 col=mix(col,mix(cloudShade,cloudLit,smoothstep(0.55,0.85,n)),cov*0.85);
 return max(col,vec3(0.0));
}
// Mobile fallback: gradient, haze, sun rim, one broad cloud layer (one noise call).
vec3 streetSkyLite(vec3 dir,vec3 sunDir,vec3 high,vec3 low){
 dir=normalize(dir);sunDir=normalize(sunDir);
 float h=dir.y;float g=max(dot(dir,sunDir),0.0);float sunUp=clamp(sunDir.y,0.0,1.0);
 vec3 col=mix(low,high,sqrt(clamp(h,0.0,1.0)));
 col=mix(col,low*0.55,(1.0-smoothstep(-0.25,0.0,h)));
 float haze=exp(-abs(h)*9.0);
 col=mix(col,low*1.05,haze*0.5);
 col+=low*pow(g,8.0)*0.35*(0.4+0.6*sunUp);
 vec2 uv=clamp(dir.xz/(max(h,0.0)+0.18),vec2(-12.0),vec2(12.0));
 float cov=smoothstep(0.55,0.8,oc_noise(uv*1.1))*smoothstep(0.02,0.12,h)*0.6;
 col=mix(col,vec3(1.0),cov);
 return max(col,vec3(0.0));
}
// Dome-only depth and misty halo (OC188). streetSky and streetSkyLite above are unchanged,
// so window reflections keep their look. Same cloud field and projection as streetSky.
float oc_cloudDensity(vec2 uv){return oc_noise(uv*1.3)*0.55+oc_noise(uv*2.9+vec2(17.0,3.0))*0.30+oc_noise(uv*6.1+vec2(-5.0,11.0))*0.15;}
vec3 streetSkyDepth(vec3 dir,vec3 sunDir,vec3 high,vec3 low,vec3 halo,float mist,bool lite){
 vec3 col=lite?streetSkyLite(dir,sunDir,high,low):streetSky(dir,sunDir,high,low);
 dir=normalize(dir);sunDir=normalize(sunDir);
 float h=dir.y;float g=max(dot(dir,sunDir),0.0);
 if(!lite){
  vec2 uv=clamp(dir.xz/(max(h,0.0)+0.18),vec2(-40.0),vec2(40.0));
  float n=oc_cloudDensity(uv);
  vec2 toSun=sunDir.xz/max(length(sunDir.xz),1e-3);
  float shade=clamp((oc_cloudDensity(uv+toSun*0.22)-n)*4.0,-1.0,1.0);
  float cov=smoothstep(0.52,0.78,n)*smoothstep(0.02,0.12,h)*(1.0-exp(-abs(h)*9.0)*0.6);
  col*=1.0-cov*(0.10*smoothstep(0.55,0.9,n)+0.14*max(shade,0.0));
  col+=low*cov*0.18*max(-shade,0.0)*(0.5+0.5*g);
 }
 float lobe=pow(g,mix(48.0,10.0,mist))*0.30+pow(g,3.0)*0.10;
 col+=halo*mist*lobe*mix(0.2,1.0,smoothstep(0.0,0.10,h));
 return max(col,vec3(0.0));
}
`;

// Live dome only. Reuse the daylight noise, with one moving field for both
// coverage and shading. Keep the star coordinates fixed in world space.
// The building worker only needs geometry. Let esbuild omit this interpolated shader.
export const liveSkyGLSL = /* @__PURE__ */ (() => `
varying vec3 ray;
uniform vec3 towardSun, towardMoon, high, low, halo, horizon;
uniform float cloudBias, nightFactor, mist, dusk, veil;
uniform vec2 cloudShift;
uniform bool lite, lateNight;
${streetSkyGLSL}
void main(){
  vec3 dir = normalize(ray);
  float h = max(0.,dir.y);
  float g = max(0.,dot(dir,towardSun));
  float daylight = 1. - nightFactor;
  float sun = daylight * (1. - smoothstep(.08,.47,cloudBias)) * (1. - dusk);
  vec3 sky = mix(low,high,sqrt(h));
  #ifdef USE_CAMBRIDGE_SKY
    sky = clearSky(sky, dir, towardSun, .78);
  #endif
  // Project onto the same 800 m deck as the wind. A rounded denominator
  // limits aliasing at the horizon without stretching the whole sky.
  float altitude = clamp(cameraPosition.y / 2625., 0., .85);
  vec2 uv = dir.xz * (1. - altitude) / sqrt(h*h + .016) + cameraPosition.xz / 2625. - cloudShift;
  float n = 0.;
  if (cloudBias > -.5) n = lite ? oc_noise(uv*1.1) : oc_cloudDensity(uv);
  float density = smoothstep(.40,.64,n + cloudBias);
  float cover = density * smoothstep(.015,.16,h);
  if (lateNight) {
    // A low band of city light dies out below the stars. Leave a clear
    // opening in the thin cloud deck around the fixed moon.
    sky = mix(high,low,exp(-5.4*h));
    sky += vec3(.044,.018,.007) * smoothstep(.3,.95,g) * exp(-14.*h);
    sky = mix(horizon,sky,smoothstep(0.,.085,h));
    cover *= 1. - smoothstep(.94,.995,g);
  }
  float rim = 4. * density * (1. - density);
  float sunset = sun * (1. - smoothstep(.05,.34,towardSun.y));
  vec3 shade = mix(high,low,.58)*.76;
  vec3 lit = mix(low,vec3(1.),(.46 - .24*dusk)*daylight*(1.-.72*sunset));
  vec3 cloud = mix(shade,lit,smoothstep(.32,.84,n));
  // Thin edges catch the sun. Low light washes the undersides in peach.
  float facing = g*g;
  cloud += halo * sun * facing*facing * (.12 + .48*rim);
  float underside = (1. - smoothstep(.36,.8,n)) * (1. - .65*h);
  cloud += vec3(1.,.34,.12) * sunset * (.12 + .54*facing) * (underside + .35*rim);
  sky = mix(sky,cloud,cover * .94);
  sky += sun * halo * ((.35 + mist*.21)*pow(g,4.) + 1.3*pow(g,90.)) * (1. - .82*cover);
  sky += sun * (1.-cover) * vec3(1.,.9,.63) * smoothstep(.99990,.99997,g);

  if (nightFactor > 0. && cloudBias < .45 && veil < 1.) {
    float clearSky = nightFactor * (1.-cover) * (1.-veil);
    vec2 grid = dir.xz * (96. / (1. + h));
    float seed = oc_hash(floor(grid));
    vec2 point = fract(grid) - .2 - .6*fract(seed*vec2(73.,289.));
    float radius = clamp(length(fwidth(grid)),.025,.18);
    float bright = smoothstep(.995,1.,seed);
    float r = length(point)/radius;
    float star = 1. - smoothstep(.1,.76 + .48*bright,r);
    float light = smoothstep(.93,.99,seed) * (.19 + .81*bright);
    float glint = .08 * bright * (1.-smoothstep(.5,2.4,r));
    sky += mix(vec3(.58,.73,1.),vec3(1.,.93,.78),bright)
         * (star*light + glint) * smoothstep(.09,.42,h) * clearSky;

    // Chord distance keeps the disc round across the dome, including the seam.
    float d = length(dir-towardMoon);
    float aa = max(.0004,.6*fwidth(d));
    float disc = 1. - smoothstep(.018-aa,.018+aa,d);
    float glow = .12/(1. + 850.*d*d) + .038/(1. + 60.*d*d);
    sky += vec3(.61,.76,1.) * glow * clearSky;
    vec3 pearl = mix(vec3(1.,.96,.81),vec3(.69,.78,.94),smoothstep(.004,.02,d));
    if (lateNight) {
      sky += halo * (.046/(1. + 32.*d*d) + .18/(1. + 2700.*d*d));
      if (disc > 0. && !lite) {
        // Soft lunar maria in a tangent plane. Only shade the small disc.
        vec3 right = normalize(cross(towardMoon,vec3(0.,1.,0.)));
        vec2 face = vec2(dot(dir,right),dot(dir,cross(right,towardMoon))) / .018;
        float maria = .72*oc_noise(face*2.6 + 7.3) + .28*oc_noise(face*6.4);
        pearl *= 1. - .26*smoothstep(.43,.73,maria);
      }
    }
    sky = mix(sky,pearl,disc*clearSky);
  }
  sky = mix(horizon,sky,smoothstep(0.,.09,h) * (1. - veil*(1. - smoothstep(0.,.48,h))));
  gl_FragColor = vec4(sky,1.);
  #include <colorspace_fragment>
  // Break up wide gradient bands without a separate noise texture.
  gl_FragColor.rgb += (fract(dot(gl_FragCoord.xy,vec2(.75488,.56984))) - .5) / 255.;
}
`)();
