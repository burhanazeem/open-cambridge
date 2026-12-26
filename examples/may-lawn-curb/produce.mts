import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import crypto from "node:crypto";
import assert from "node:assert/strict";
const root=process.env.MUTINY_ROOT!;
assert(root,"Set MUTINY_ROOT to the pinned public Mutiny checkout");
const read=(name:string)=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url),"utf8"));
const write=(name:string,data:any)=>fs.writeFileSync(new URL(name,import.meta.url),JSON.stringify(data)+"\n");
const pin=read("./mutiny-pins.json");
for(const f of pin.files){const b=fs.readFileSync(path.join(root,f.path));assert.equal(crypto.createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex"),f.blob,f.path);}
const from=(f:string)=>import(pathToFileURL(path.join(root,f)).href);
const {solveVehicleSweptPath,DESIGN_VEHICLES}=await from("packages/bim-pack-civil/src/swept-path.ts");
const {featureLineRecord,readFeatureLines}=await from("packages/bim-pack-civil/src/feature-lines.ts");
const {CIVIL_PACK}=await from("packages/bim-pack-civil/src/index.ts");
const {PackSet,withPackSet}=await from("packages/bim-pack/src/index.ts");
const map=read("./map.json"),scenario=read("./scenario.json"),e=scenario.extension;
const pack=PackSet.create([CIVIL_PACK]);
const native=DESIGN_VEHICLES.fire_apparatus;
for(const k of ["id","widthFt","wheelbaseFt","frontOverhangFt","rearOverhangFt","maxSteerAngleDeg"])assert.equal(native[k],scenario.proxy[k]);
const pathMm=scenario.trial.frontAxlePathM.map(([x,y]:number[])=>({x:x*1000,y:y*1000}));
const record=(id:string,pts:number[][],closed=false)=>featureLineRecord(id,{id,name:id,role:"curb_top",closed,vertices:pts.map(([x,y])=>({xMm:x*1000,yMm:y*1000}))});
const base=Object.fromEntries(map.curbs.map((c:any)=>[c.id,record(c.id,c.points)]));
const expand=(depth:number)=>[[-e.halfBaseM,0],[e.halfBaseM,0],[e.halfPlateauM,depth],[-e.halfPlateauM,depth]].map(([a,b])=>[0,1].map(i=>e.anchor[i]+a*e.alongEdge[i]+b*e.depthAxis[i]));
const results=[];
let poses:any=null;
for(const depth of [0,.5,1,1.5,2,2.5,3]){
 const elements={...base,...(depth?{"trial:curb-extension":record("trial:curb-extension",expand(depth),true)}:{})};
 const rr=readFeatureLines(elements);assert.equal(rr.problems.length,0);
 const r=withPackSet(pack,()=>solveVehicleSweptPath(pathMm,native,{stepMm:150,clearanceBufferFt:0,model:{elements}}));
 const pp=r.poses.map((p:any)=>({stationM:p.stationMm/1000,rear:[p.rearAxle.x/1000,p.rearAxle.y/1000],front:[p.frontAxle.x/1000,p.frontAxle.y/1000],heading:p.headingRad,body:p.tractorCorners.map((c:any)=>[c.x/1000,c.y/1000])}));
 if(poses)assert.deepEqual(pp,poses,"Path must be identical across obstacle edits");else poses=pp;
 results.push({depthM:depth,rawPass:r.pass,conflictIds:r.conflicts.map((c:any)=>c.obstacleId),steerSaturated:r.steerSaturated,peakSteerDeg:r.maxSteerAngleUsedDeg,poseCount:r.poses.length});
}
const receipt={schema:"cambridge-curb-native-samples/1",units:"m",pin:pin.pin,scenarioSha256:crypto.createHash("sha256").update(fs.readFileSync(new URL("./scenario.json",import.meta.url))).digest("hex"),mapSha256:crypto.createHash("sha256").update(fs.readFileSync(new URL("./map.json",import.meta.url))).digest("hex"),stepMm:150,rawNativeConflictSampling:"~1m, independent checker examines all 150mm station poses",results,poses};
write("./native-receipt.json",receipt);
console.log(JSON.stringify({pin:receipt.pin,results},null,2));
