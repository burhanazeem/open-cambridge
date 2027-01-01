/*! Part of Walk. The notice for code from Boston Drive is in walk/app.js. */
import{Gd as I,Sd as O,Wd as P,sc as E}from"./core.js?v=a87f5a8d06a9";var L=[[8688.3,-1689.5,8711.9,-1653.6],[8726.1,-1723.3,8747,-1690.4],[8765.6,-1754.3,8786,-1722.3],[8802.6,-1789.5,8823.4,-1756.8],[8844.6,-1816,8862.9,-1787.3],[8884.4,-1846.9,8902.3,-1819],[8923,-1880,8940.8,-1851.6],[8963.1,-1909.7,8982.9,-1878.4],[9004.2,-1938.2,9024.5,-1906],[9045.8,-1965.9,9067.3,-1932.1],[9085.9,-1996.1,9108.9,-1959.8],[9127.5,-2023.8,9152.2,-1985],[9169.1,-2051.5,9195.5,-2010.1],[9211.3,-2078.3,9238.7,-2035.3],[9256.2,-2109.4,9281.7,-2059.5],[9301.6,-2139.6,9324.6,-2085.2],[9342.2,-2169,9369.1,-2108.4],[9386.3,-2196,9412.8,-2133.4],[9426.8,-2222.9,9456.5,-2157.3],[9463.6,-2245.2,9498.5,-2182.2],[9494.5,-2266,9537.4,-2207.9],[9527.1,-2290.4,9577.5,-2236.3],[9560.7,-2315.8,9617,-2266.2],[9591.8,-2341.4,9656.9,-2298.5],[9627.9,-2374.5,9694.8,-2334.4],[9665.4,-2409.8,9731,-2371.4],[9699.4,-2446.3,9765.6,-2411.1],[9734,-2485.9,9797,-2447.1],[9770.1,-2525.3,9822.2,-2477],[9803.4,-2562.6,9853.2,-2516.4],[9837.4,-2599.3,9885,-2555.1],[9872.9,-2634.6,9917.6,-2593.1],[9912.1,-2670.1,9945.6,-2621.5],[9952,-2702.1,9980.6,-2656.3],[9992.8,-2731.1,10018.2,-2690.4],[10034.1,-2759.3,10056.9,-2722.8],[10075.8,-2786.5,10097.3,-2752.8],[10117,-2813.7,10138.7,-2781.2],[10159.2,-2840.6,10180.8,-2808.2],[10201.3,-2867.5,10223,-2835.1],[10243.4,-2894.5,10265.7,-2861.2],[10285.6,-2921.4,10307.2,-2889],[10327.7,-2948.4,10349.4,-2915.9],[10369.8,-2975.3,10391.5,-2942.9],[10411.2,-3003.1,10433.1,-2970.9],[10452.3,-3031.4,10473.9,-3e3],[10494.6,-3058.1,10515,-3028.4],[10536.3,-3085.6,10557.3,-3055.2],[10577.5,-3114,10597.4,-3085.2],[10618.7,-3142.3,10638.5,-3113.5]],N=[45.6,45,44.2,43.3,42.6,42,41.4,41,40.8,40.5,40.3,40.2],K=l=>{let s=Math.max(0,Math.min(L.length-1,l)),t=Math.min(L.length-2,Math.floor(s)),n=c=>N[c]??40.1;return n(t)+(n(t+1)-n(t))*(s-t)},H=.6;function C(l,s){let t=Math.max(0,Math.min(L.length-1,l)),n=Math.min(L.length-2,Math.floor(t)),c=t-n,[f,m,d,w]=L[n].map((v,b)=>v+(L[n+1][b]-v)*c),o=Math.hypot(d-f,w-m),h=[(d-f)/o,(w-m)/o];return s<0||Object.is(s,-0)?[d+h[0]*s,w+h[1]*s]:[f+h[0]*s,m+h[1]*s]}var ae=l=>Math.hypot(C(l,-0)[0]-C(l,0)[0],C(l,-0)[1]-C(l,0)[1]);function ie(l,s=0){let t=C(Math.max(0,l-.3),s),n=C(Math.min(L.length-1,l+.3),s),c=Math.hypot(n[0]-t[0],n[1]-t[1]);return[(n[0]-t[0])/c,(n[1]-t[1])/c]}var $=11.6,le=[21.6,28.7];function re(l){let s=L.length-1,t=o=>{let h=C(o,0),v=C(o,-0);return[(h[0]+v[0])/2,(h[1]+v[1])/2]},n=l.map(([o,h])=>{let v=[1/0,0];for(let b=0;b<=s;b+=.1){let[g,x]=t(b),u=Math.hypot(g-o,x-h);u<v[0]&&(v=[u,b])}return v[0]<60&&v[1]>.4&&v[1]<s-.4?v[1]:null}),c=n.findIndex(o=>o!==null),f=n.findLastIndex(o=>o!==null);if(c<0||c===f)return null;let m=n[f]>n[c],d=[];for(let o=.5;o<=s-1;o+=.5)d.push(o);m||d.reverse();let w=m?$:-$;return{line:[...l.slice(0,c),...d.map(o=>C(o,w)),...l.slice(f+1)],level:[...l.slice(0,c).map(()=>null),...d.map(o=>K(o)+H),...l.slice(f+1).map(()=>null)],from:c,to:f+1}}var V=`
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
`;var q=`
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
`;function T({c:l,draw:s,box:t,oval:n,table:c,frame:f,pot:m,pendant:d,lightPool:w,rnd:o,pick:h,shelf:v}){let b="#bc8c46",g="#51382e",x="#f1deb8",u="#232628",S=["#bf634a","#d2bb74","#295554","#eaddc2","#8898a3"];function z(e,a){let i=l.createLinearGradient(0,0,0,160);i.addColorStop(0,"#312e2a"),i.addColorStop(.38,e),i.addColorStop(1,a),t(0,0,256,160,i),t(0,100,256,60,a),t(0,99,256,5,g);for(let r=1;r<256;r+=18)t(r,103,2,57,"#17161646");t(0,152,256,8,u)}function M(e,a){for(let i of[-1,1]){let r=e+i*31;t(r-3,a-7,6,52,g),t(r-9,a-7,18,23,g),t(r-10,a+13,20,5,"#97603f")}t(e-3,a,6,45,u),t(e-24,a,48,5,"#b5804d");for(let i of[e-13,e+7])t(i,a-7,7,7,x),n(i+4,a-7,3.6,1.1,"#493122"),n(i+7,a-4,1.8,2.1,x)}s(36,()=>{z("#c3af87","#625646");for(let e of[5,89,173]){t(e,26,77,97,g),t(e+3,29,71,90,"#967752");for(let a=e+6;a<e+74;a+=6)for(let i=32;i<119;i+=6)t(a,i,1.4,1.4,"#583d30");for(let a=e+8;a<e+69;a+=14){let i=39+9*o();t(a,i,4,36,h(S)),t(a-2,i,8,19,"#3b4141"),t(a,i+27,4,9,"#e59242"),n(a+1,i+60,5,6,u),n(a+1,i+60,3,4,"#a58155")}w(e+39,22,45)}}),s(40,()=>{c(23,123,210);for(let e=0;e<12;e++){let a=25+17*e,i=e%4?21:29;t(a,123-i,15,i,h(S)),t(a+2,129-i,11,5,x),t(a,121-i,15,3,u)}d(42,28)}),s(37,()=>{z("#efdbc4","#a78e6a"),t(9,24,238,4,u);for(let e=0;e<13;e++){let a=11+e*18;if(t(a,29,15,56+25*o(),h(S)),t(a+1,34,2,48,"#fff9e333"),t(a+13,29,2,55,"#00000033"),e%2===0)for(let i=0;i<6;i++)t(a,41+i*8,14,1.5,x)}w(87,17,66),w(194,28,51)}),s(41,()=>{for(let e of[35,132,204])c(e-25,125,51),m(e,124,1+o()*.65,!0);d(83,44),d(169,32)}),s(38,()=>{z("#d4a06b","#795442"),t(18,34,87,62,g),t(22,38,79,54,"#25302b");for(let e=0;e<6;e++)t(27,43+e*8,20+o()*29,1.32,x),t(83,43+e*8,10,1.32,x);for(let e=0;e<2;e++){t(119,46+e*22,126,4,g);for(let a=0;a<12;a++){let i=37+e*22;t(122+a*10,i,6,9,a%4?x:b),t(122+a*10,i-2,7,2,u)}}t(30,107,201,47,"#915335"),t(23,101,216,7,"#b2936d"),t(112,78,68,23,"#969795"),t(114,82,64,13,"#414442");for(let e of[126,142,158])n(e,85,3,3,b);t(188,91,23,10,u),t(193,73,15,18,"#642f24");for(let e of[59,133,206])w(e,21,58)}),s(42,()=>{for(let e of[52,140,221])M(e,108),d(e,30+9*o())}),s(39,()=>{z("#925434","#49291b");for(let e of[14,98,182]){t(e,16,60,89,g),t(e+4,21,52,82,"#342421");for(let a=0;a<3;a++){let i=46+a*26;t(e+4,i,52,2,b);for(let r=0;r<7;r++){let p=e+7+r*7,y=9+o()*8,k=h(["#744734","#414b34","#92742f","#7f3524"]);t(p,i-y,5,y,k),t(p+1.5,i-y-4,2,4,k),t(p,i-y+3,5,5,x)}}w(e+32,26,27)}f(75,36,22),t(0,111,256,8,"#c29156"),t(0,119,256,36,g),t(0,146,256,3,b)}),s(43,()=>{for(let e of[38,125,214])t(e-3,113,6,47,u),n(e,113,19,6,"#772f25"),t(e-15,84,30,14,g),t(e-15,94,4,20,g),t(e+11,94,4,20,g),d(e+13,49),n(e+13,44,17,9,"#295643")}),s(44,()=>{z("#c4b99e","#988563");for(let e of[5,88,171])v(e,42,79,5,!1),t(e-1,35,81,6,"#ac7845"),t(e+14,36,36,4,"#e8ddc9"),w(e+35,26,30);t(0,144,256,9,"#6c4832")}),s(46,()=>{c(16,119,217);for(let e of[48,161])t(e,127,3,33,u),t(e+33,127,3,33,u),t(e-1,111,39,27,"#376464"),t(e,112,36,17,"#588788"),t(e+33,76,3,42,b),t(e+18,75,31,7,u),t(e+20,81,27,3,"#fff4c4"),t(e+47,115,21,3,S[1]),t(e+48,110,25,4,S[2]),w(e+32,89,15)}),s(45,()=>{z("#d1cbbd","#c7bcab");for(let e of[16,98,187])f(e,50,51),w(e+25,38,36)}),s(47,()=>{t(25,108,38,52,x),t(55,108,8,52,"#cabca7"),n(44,94,9,15,"#99553b"),n(42,74,5,12,"#bb754e"),t(124,125,105,5,u);for(let e of[128,222])t(e,130,3,30,u);for(let e of[132,166,199])t(e,100,25,25,S[3]),t(e+4,104,17,15,h(S))})}var F=new Map;function W(l,s){let t=s?.5:1,n=F.get(t);if(!n){let f=document.createElement("canvas");f.width=1024*t,f.height=1920*t;let m=f.getContext("2d");m.scale(t,t),X(m);let d=new l.CanvasTexture(f);d.flipY=!1,d.colorSpace=l.SRGBColorSpace,d.name="Mass Ave \u2022 illustrative room elevations",n={map:d,users:0},F.set(t,n)}n.users++;let c=!1;return{map:n.map,release(){c||(c=!0,--n.users||(F.delete(t),n.map.dispose()))}}}function X(l){let s=1521,t=()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296,n=e=>e[Math.floor(t()*e.length)],c="#232529",f="#684436",m="#fae2ae",d="#c1934d",w=["#913a2e","#8aa991","#ebc774","#30595f","#cdc7b4","#df7958","#6a6d7f"];function o(e,a,i,r,p){l.fillStyle=p,l.fillRect(e,a,i,r)}function h(e,a,i,r,p,y=0){l.fillStyle=p,l.beginPath(),l.ellipse(e,a,i,r,y,0,2*Math.PI),l.fill()}function v(e,a,i){let r=l.createRadialGradient(e,a,0,e,a,i);r.addColorStop(0,"#fff6cacc"),r.addColorStop(.4,"#ffd28b44"),r.addColorStop(1,"#f6b96800"),o(e-i,a-i,2*i,2*i,r)}function b(e,a){o(e-.8,0,1.6,a,c),v(e,a+3,29),h(e,a,8,8,"#fff7d7"),o(e-4,a-11,8,5,d)}function g(e,a,i,r=!1){l.save(),l.translate(e,a),l.scale(i,i);for(let p=0;p<11;p++){let y=(p-5)*.19+t()*.12,k=12+24*t();l.save(),l.translate(0,-11),l.rotate(y),o(-.65,-k,1.3,k,"#354537"),h(0,-k,3.5,10,n(["#809348","#1a473c","#37785a"])),r&&p%2&&(h(0,-k-6,5,5,n(["#ce5086","#fc8061","#ffeac6"])),h(0,-k-6,1.8,1.8,"#fcb65b")),l.restore()}o(-9,-14,18,14,"#ae583c"),o(-10,-15,20,4,"#e28d61"),o(5,-11,4,11,"#733e31"),l.restore()}function x(e,a,i,r,p){o(e,a,i,r*21+3,c);for(let y=0;y<r;y++){let k=a+21*(y+1);for(let U=e+4;U<e+i-9;U+=p?11:5){let Y=8+t()*10;o(U,k-Y,p?8:4,Y,n(w)),o(U,k-Y+1.5,p?8:4,p?4:1,m)}o(e+2,k,i-4,3,f),o(e+2,k,i-4,1,d)}}function u(e,a,i){o(e+2,a+3,i,53,"#00000040"),o(e,a,i,53,c),o(e+2,a+2,i-4,49,"#f2e9d8"),o(e+6,a+6,i-12,41,n(w)),h(e+i/2,a+22,11,11,m);for(let r=0;r<3;r++)o(e+6,a+30+r*5,i-12,5,n(w))}function S(e,a,i){o(e,a,i,6,f),o(e,a,i,2,"#b1794d");for(let r of[5,i-9])o(e+r,a+6,4,160-a,c)}function z(){o(0,1,256,10,"#554f48"),o(0,10,256,2,"#ece7d7"),o(35,15,169,145,"#2b3034");for(let e of[38,79,120,161]){o(e,18,39,136,"#556269"),o(e,18,3,136,"#768185"),o(e+4,23,35,1,"#fff3d7"),o(e,69,39,57,"#b2bcbd77");for(let a of[61,65,131])o(e,a,39,2,"#e9ede774")}o(82,35,76,121,"#27292b"),o(89,40,62,116,"#4c4a44"),o(105,53,34,99,"#363c40"),o(108,55,28,95,"#626c72"),o(114,43,17,2,m),o(0,151,256,9,"#5e5b56"),v(20,37,49),v(233,41,57),g(225,156,1.58)}function M(e,a){l.save(),l.translate(e%4*256,Math.floor(e/4)*160),l.beginPath(),l.rect(0,0,256,160),l.clip(),a(),l.restore()}for(let e=0;e<16;e++){let a=e>=8&&e<12,i=e>=12;M(e,()=>{let r=l.createLinearGradient(0,0,0,160);if(r.addColorStop(0,"#817261"),r.addColorStop(.23,a?"#e6e8eb":"#f4deb8"),r.addColorStop(1,n(["#897965","#878878","#968882"])),o(0,0,256,160,r),o(0,151,256,9,f),e===15)z();else if(i){for(let y of[8,177])x(y,29,71,6,e%2);o(85,31,86,66,"#263733");for(let y=0;y<6;y++)o(90,38+y*9,20+30*t(),2,m),o(151,38+y*9,12,2,m);S(77,116,101),o(102,101,34,16,c);for(let y of[42,128,212])v(y,29,57)}else a&&e%2?z():(e%2?x(10,20,59,6,!1):u(16,31,48),a?(o(95,36,138,56,"#707579"),o(97,38,134,52,"#ced3d4"),o(107,87,10,3,f)):(u(80,26,86),e%3?u(182,31,55):x(181,25,62,6,!1))),a||(o(75,103,89,43,n(w)),o(69,125,103,21,f),o(75,122,89,17,"#be9369"),h(92,115,13,12,m),g(200,159,1.6)),v(110,25,75);let p=l.createLinearGradient(0,0,256,0);p.addColorStop(0,"#2319138a"),p.addColorStop(.4,"#47362900"),p.addColorStop(1,"#23191363"),o(0,0,256,160,p)}),M(16+e,()=>{if(i){if(e!==15)for(let r of[50,206])b(r,23+10*(e%2));if(e===12&&x(27,99,205,3,!0),e===13){S(17,114,222);for(let r of[39,101,159,211])g(r,114,.95,!0)}if(e===14){S(35,107,184);for(let r of[56,108,160,192])o(r-6,91,12,16,m),o(r-7,89,14,3,f),o(r-6,97,12,7,"#246351")}if(e===15){o(35,150,4,10,c),o(101,150,4,10,c),o(31,133,79,18,"#55423a"),o(32,124,77,14,"#71625c"),o(30,138,81,5,"#85726b"),o(177,154,26,6,c),o(189,100,3,57,"#898580");for(let r=0;r<3;r++){let p=91+r*14;o(180,p,19,14,"#cccbc6"),o(181,p+1,9,5,"#752b31"),o(180,p+10,19,4,"#817d78")}}}else{if(a?e%2===0:e%2){S(26,112,193);for(let r of[59,137])o(r,74,52,31,c),o(r+21,104,8,8,c),o(r+3,77,46,25,n(["#56737e","#b8dde1","#283238"]))}g(e%2?224:51,159,1.2+.5*t()),a||b(176,48)}})}for(let e=0;e<4;e++)M(32+e,()=>{g(132,160,2+t()*.75,e%2),e>1&&g(60,160,1.3,!0)});T({c:l,draw:M,box:o,oval:h,table:S,frame:u,pot:g,pendant:b,lightPool:v,rnd:t,pick:n,shelf:x})}function He(l,s){let t=String(l||""),n=/caf[ée]|caff|cà phê|coffee|dunkin|bakery|pizza|kitchen|tavern|restaurant|grill|matcha|subs|lounge|chicken/i,c=/phoenix|monkfish|chipotle|viale|spices|dosa|clover|donkey|lamb|zuzu|chila|veggie|middle east|jaho|si cara|asmara|mcdonald|life alive/i,f=0;return/florist|flowers/i.test(t)?f=1:/bank|advisors|citizens|santander|optometry|t-mobile|^\d+$/i.test(t)?f=3:(n.test(t)||c.test(t))&&(f=2),(f+Math.max(0,Math.min(.9999,s)))/4}var Z=`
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
`,ee=`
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
`,te=`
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
`,oe=`
  #include <fog_pars_fragment>
  flat varying vec4 pane;
  varying vec2 localUV;
  flat varying float floorY;
  varying vec3 point, outward;
  uniform vec3 high, low, towardSun;
  uniform float nightFactor, dusk, cloudBias;
  uniform bool lateNight;
  float dark;
  ${I}
  ${ee}
  ${te}
  ${E?P():""}
  ${q}
  ${V}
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
    ${E?"view=summerAvenue(view,point-vec3(0.,floorY,0.),normalize(reflected),n,1.-dark,pixel);":""}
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
`;function Xe(l,s,t,n=!1,c=!1,f={}){let m=c?null:W(l,n),d=new l.ShaderMaterial({name:"Mass Ave \u2022 room and street glazing",side:c?l.FrontSide:l.DoubleSide,transparent:c,depthWrite:!c,fog:!0,defines:{...n&&{COMPACT_GLASS:1},...c&&{CLEAR_ATRIUM:1},...f},uniforms:{...l.UniformsUtils.clone(l.UniformsLib.fog),...E&&O,high:s.high,low:s.low,towardSun:s.towardSun,nightFactor:s.nightFactor,lateNight:s.lateNight??{value:!1},dusk:s.dusk,cloudBias:s.cloudBias,bwInterior:{value:m?.map??null},roof:{value:t.texture},fieldCenter:{value:t.center},fieldSpan:{value:t.span}},vertexShader:Z,fragmentShader:oe});return d.userData.architecture=!0,d.defaultAttributeValues.wallBase=[0],m&&d.addEventListener("dispose",m.release),d}export{He as a,te as b,Xe as c,L as d,K as e,C as f,ae as g,ie as h,$ as i,le as j,re as k};
