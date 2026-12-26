// Broadway houses. Side bays and mansard dormers use the short upper
// wall planes of the city mesh. Do not place more bays over those walls.
import { cornice,sash } from "./district-frontage.mjs";
import { rail } from "./district-stonework.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { brackets } from "./neighborhood-bays.mjs";
import { doubleHung,watertable,portico,archedPair,chalk,coal,bone,brick } from "./neighborhood-porch.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";

const granite=0x9e9685,gray=0x454641, red=0x873730,green=0x354637;

function attic(f,p,trim,frame){
  const {base,w,h}=f;
  if(base>20){
    if(w<3.31 || h<2.82)return true;
    const n=w>16?3:w>10?2:1;
    for(let j=0;j<n;j++){
      const a=(j+.5)*w/n;
      const width=Math.min(w/n-.87,3.12), height=Math.min(5.13,h-.71);
      if(height>2.1)sash(f,p,a,.39,width,height,trim,trim,0);
      if(f.fine)p.box(a,.49+height/2,.217,width,.104,.136,frame);
    }
    p.box(w/2,h-.26,.22,w+.4,.287,.718,trim);
    return true;
  }
  return false;
}

// The main body of a mansard roof often has no full-height gable wall.
// Small walls of the suspended dormers end above a sloping roof plane.
export function corniced(f,p,trim,frame) {
  const {h,w}=f;
  if(w<3.36)return true;
  if(attic(f,p,trim,frame))return true;
  if(f.base>0){
    if(f.h<8)return true;
    const n=w>16?2:1;
    for(let i=0;i<n;i++)
      doubleHung(f,p,(i+.5)*w/n,(h-5.62)*.42,Math.min(w/n-.94,3.34),5.66,trim,frame);
    cornice(f,p,trim,.871);
    return true;
  }
  if(h<19)return false;
  watertable(f,p,2.68,trim);
  cornice(f,p,trim,1.17);
  const n=Math.max(1,Math.round(w/10.16)),step=(h-4.73)/2;
  if(w<5.82&&h<21)return true;
  for(let j=0;j<n;j++)for(let l=0;l<2;l++)
    doubleHung(f,p,w*(j+.5)/n,4.24+step*l,Math.min(w/n-.91,3.16),Math.min(6.7,step*.664),trim,frame);
  return true;
}

// The gabled dormer meshes split at the ridges into two narrow
// triangles. Fit one window across both halves, in the ground frame.
const dormers={
  5635:[[-4.58,-7.12,32.5,2.72],[7.31,-6.46,31.47,3.44],[20.05,-6.82,31.84,3.21]],
  5599:[[-4.63,-6.35,32.53,2.49],[7.25,-6.58,32.98,2.12],[19.28,-6.21,32.24,2.76]],
  5473:[[11.07,-1.18,30.37,2.52],[19.83,-1.16,30.19,2.71]],
};

function north(f,p) {
  const {row,w,h,bearing:b,base}=f;
  const painted=row===5473, faded=row===5599;
  const trim=painted?0xe5c797:chalk,frame=painted?red:0xeee9dd;
  const court=Math.abs(b-208)<3;
  if(f.front)for(const [a,d,y,ht] of dormers[row]??[]){
    const q=pivot(p,a,d,0);
    sash(f,q,0,y,2.68,ht,trim,trim,0);
  }
  if(attic(f,p,trim,frame))return true;
  if(!court)return corniced(f,p,trim,frame);
  if(base>0){
    if(w<6 || h<7.6)return true;
    if(row===5635||faded)archedPair(f,p,w/2,3.17,trim);
    else doubleHung(f,p,w/2,2.68,3.04,5.61,trim,frame);
    cornice(f,p,trim,1.13);
    return true;
  }
  if(h<8||w<4.61)return true;
  const x=w/2;
  if(h<19) {
    if(w<7){
      portico(f,p,x,{depth:1.46,width:4.72,height:1.92,run:2.92,door:0x61574e,columns:false});
      return true;
    }
    const raised=row===5701;
    // The low projection sits in front of a separate upper landing.
    const y=raised?3.71:2.52;
    const roof=Math.min(12.12,h-.92);
    portico(f,p,x,{width:Math.min(w-.96,9.37),height:y,depth:2.83,
      top:roof-y,peak:raised?.65:1.64,round:raised,walk:raised?15.47:19.91,
      door:raised?0x3a3b32:faded?green:0x755b41,run:raised?6.1:4.23});
    if(f.fine)p.box(x,h-.54,.234,w,.442,.826,trim);
    return true;
  }
  watertable(f,p,3.47,trim);
  cornice(f,p,trim,1.36);
  brackets(f,p,x,h-1.69,w-1,Math.ceil(w/3.3),trim,.846);
  if(row===5706){
    portico(f,p,8.91,{width:8.46,height:4.51,depth:4.86,run:7.13,walk:22.56,door:0xbb4630,trim,round:true});
    for(const a of [6.92,15.3,23.69])doubleHung(f,p,a,18.25,3.36,6.65,trim,trim);
    for(const a of [16.7,23.56])doubleHung(f,p,a,6.31,3.65,6.77,trim,trim);
  }else if(painted){
    portico(f,p,7.68,{width:6.58,height:2.73,depth:3.51,run:4.47,walk:9.36,
      round:true,trim,door:0x713126,peak:1.05});
    for(const a of [7.64,16.93,25.31]){
      doubleHung(f,p,a,15.79,3.43,6.08,trim,red);
      if(a>10)doubleHung(f,p,a,4.41,3.78,6.67,trim,red);
    }
  }else{
    const n=row===5701?2:1;
    for(let j=0;j<n;j++){
      const a=(j+.5)*w/n;
      for(const y of [5.93,18.71])doubleHung(f,p,a,y,3.83,6.53,trim,frame);
    }
  }
  return true;
}

function colonial(f,p){
  const {w,h,row}=f, early=row===5528;
  if(!f.front)return corniced(f,p,chalk,gray);
  const x=w*.5;
  watertable(f,p,early?3.84:2.28,chalk,brick);
  cornice(f,p,chalk,1.3);
  const trim=early?0x87372c:0x3c4644;
  for(const a of [.12,.307,.5,.693,.88]){
    doubleHung(f,p,a*w,early?17.86:13.23,3.21,early?6.15:5.34,chalk,chalk,trim);
    if(a!==.5)doubleHung(f,p,a*w,early?6.13:3.84,3.21,early?6.42:5.56,chalk,chalk,trim);
  }
  if(early){
    portico(f,p,x,{height:3.97,width:11.31,depth:3.97,run:5.89,walk:17.41,round:false,door:green,trim:chalk});
    p.box(x,13.05,.236,w,.15,.431,bone);
    for(const s of [-1,1])p.box(x+s*(x-.79),3.66,.211,1.31,h-4.38,.79,chalk);
  }else{
    portico(f,p,x,{height:2.41,width:7.74,depth:2.3,run:3.61,walk:10.83,door:0x853530,trim:chalk,columns:false});
    for(const s of [-1,1])rail(p,x,11.91,x+s*3.68,10.66,.38,.313,.66,chalk);
    p.box(x,10.57,.22,7.31,.19,.689,bone);
  }
  return true;
}

function overhang(f,p){
  if(!f.front)return corniced(f,p,chalk,coal);
  const {w,h}=f,x=w/2;
  portico(f,p,7.47,{width:6.53,height:2.63,depth:3.05,run:3.98,walk:8.88,door:0x55534c});
  for(const s of [-1,1]){
    rail(p,x,32.23,x+s*(x+.54),23.98,.389,.63,1.16,chalk);
    rail(p,x,31.61,x+s*(x+.26),23.53,.257,.23,.94,bone);
    p.box(x+s*(x-1.49),23.82,.38,4.19,.46,1.24,chalk);
  }
  doubleHung(f,p,x,24.29,2.8,4.58,chalk,chalk);
  for(const a of [6.86,18.12]){
    doubleHung(f,p,a,14.2,3.14,5.94,chalk,chalk);
    if(a>10)doubleHung(f,p,a,4.58,3.46,6.43,chalk,chalk);
  }
  return true;
}

function office(f,p){
  const {w,h,bearing:b}=f;
  if(f.base>0)return corniced(f,p,chalk,gray);
  if(!f.front&&Math.abs(b-28)>2&&w>5)return corniced(f,p,chalk,gray);
  cornice(f,p,chalk,1.25);
  if(f.front){
    portico(f,p,w/2,{width:7.76,depth:3.37,run:4.21,height:2.89,walk:11.43,door:coal});
    millWindow(f,p,w/2,17.14,w-1.02,7.41,2,chalk,bone,0);
    // Shallow projecting case on the inclined upper bay.
    const cap=pivot(p,4.05,-.64,0);
    cap.box(0,30.11,-.44,5.25,6.51,1,0xc2b99f);
    millWindow(f,pivot(cap,0,.04,0),0,30.97,4.42,4.94,2,chalk,bone,0);
    cap.box(0,36.46,-.27,5.71,.302,1.67,chalk);
    brackets(f,p,w/2,13.04,w-.92,4,chalk);
  }else if(w>8){
    for(const y of [5.72,17.72])doubleHung(f,p,w/2,y,3.77,6.72,chalk,chalk);
    watertable(f,p,2.86,chalk,granite);
  }else if(w>=3.41&&h>23){
    doubleHung(f,p,w/2,17.66,w-.83,6.21,chalk,chalk);
    p.box(w/2,13.04,.24,w,.733,.821,chalk);
  }
  return true;
}

export function mansards(f,p) {
  switch (f.row) {
    case 5706: case 5701: case 5635: case 5599: case 5473:return north(f,p);
    case 5528: case 15184:return colonial(f,p);
    case 16942:return overhang(f,p);
    case 5488:return office(f,p);
    default:return false;
  }
}
