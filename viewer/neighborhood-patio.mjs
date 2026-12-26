// Decoration on patios within the lot only. Heights reference each
// individual table, rather than the elevation of the building centroid.
import { pivot } from "./neighborhood-joinery.mjs";
import { rail } from "./district-stonework.mjs";

const black=0x2c3230;

function chair(f,p,x,y,z,paint,turn){
  const c=pivot(p,x,z,turn);
  c.box(0,y+1.31,0,1.49,.123,1.35,paint);
  for(const side of [-1,1]){
    c.box(.64*side,y-.18,-.544,.088,3.11,.094,black);
    c.box(.64*side,y-.19,.542,.088,1.52,.094,black);
  }
  for(let k=0;k<(f.fine?3:1);k++)
    c.box(0,y+(f.fine?2.17+k*.291:2.17),-.557,1.41,f.fine?.226:.661,.089,paint);
}

function umbrella(p,x,y,z,tint) {
  p.column(x,y+2.32,z,.117,6.17,black);
  p.column(x,y+8.48,z,.224,.134,0xbcb697);
  const v=(k,r,h)=>[x+r*Math.cos(k*Math.PI/4),y+h,z+r*Math.sin(k*Math.PI/4)];
  for(let k=0;k<8;k++){
    const a=v(k,4.71,6.72),b=v(k+1,4.71,6.72);
    const u=v(k,1.22,7.95),w=v(k+1,1.22,7.95);
    p.form([a,b,w,u],0,tint,"plan");
    p.form([u,w,[x,y+8.48,z]],0,tint,"plan");
    const skirt=Math.abs(b[0]-a[0])<1.8?"side":"wall";
    p.form([a,b,v(k+1,4.71,6.37),v(k,4.71,6.37)],0,tint,skirt);
    p.form([a,b,v(k+1,4.72,6.64),v(k,4.72,6.64)],0,0xd7d3b9,skirt);
  }
}

export function cafeTable(f,p,x,z,paint,canvas,base){
  if(f.dist>(f.mobile?142:198))return;
  const y=base??(f.rise?.(x,z)??0)+.34;
  p.column(x,y-.11,z,1.66,.18,black);
  p.column(x,y,z,.216,2.31,black);
  p.column(x,y+2.26,z,2.68,.14,black);
  if(canvas)umbrella(p,x,y,z,canvas);
  if(f.fine){
    p.column(x+.581,y+2.4,z-.198,.21,.57,0xbba187);
    p.column(x-.447,y+2.4,z+.252,.336,.276,0xe9d3b5);
  }
  for(const side of [-1,1]){
    const a=x+side*2.11,b=z+side*.484;
    chair(f,p,a,base??(f.rise?.(a,b)??0)+.34,b,paint,-side*1.83);
  }
}

export function festoon(f,p,x,z,span,height=10){
  if(f.dist>202)return;
  const n=Math.ceil(span/1.85);
  const wire=i=>height-1.5*Math.sin(i*Math.PI/n);
  for (const u of [x,x+span]){
    const ground=f.rise?.(u,z)??0;
    if(height>ground) p.column(u,ground-.14,z,.134,height-ground+.32,black);
  }
  for(let k=0;k<n;k++){
    const a=x+span*k/n,b=x+span*(k+1)/n;
    rail(p,a,wire(k),b,wire(k+1),z,.054,.057,black);
    if(k) {
      p.box(a,wire(k)-.21,z,.142,.23,.139,black);
      p.column(a,wire(k)-.441,z,.197,.26,k%3===2?0xffcb72:0xffdfa9);
    }
  }
}
