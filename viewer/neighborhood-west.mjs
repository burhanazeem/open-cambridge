import { parish } from "./neighborhood-parish.mjs";
import { upland } from "./neighborhood-upland.mjs";
import { verandas } from "./neighborhood-verandas.mjs";
import { mews } from "./neighborhood-mews.mjs";
import { russell } from "./neighborhood-russell.mjs";
import { engine } from "./neighborhood-engine.mjs";
// North and West Cambridge. See walk/NEIGHBORHOOD-WEST.md.
function site(id,name,kind,tone,floors,use,bearing,extra={}) {
  return {id,name,kind,tone,floors,use,bearing,...extra};
}

export const studies={
12333:site("82-13","Station 4 · North Cambridge","brick",0x9a4b35,2,"civic",224,{blank:true,entry:false,frontWidth:50.7,section:true,upper:true,minW:2.91,roof:0x5e5655}),
16833:site("74-25","2101 Mass Ave · inset stonework","brick",0xa75e47,2,"office",218,{sourceHeight:83,height:31.8,peak:41.55,blank:true,entry:false,roof:0x665650}),
  18176:site("74-4","2107 Mass Ave · Russell Street","brick",0xa7624d,3,"shop",226,{sourceHeight:83,height:33.2,peak:44.21,blank:true,entry:false,roof:0x554d45}),
  12326:site("87-3","2060 Mass Ave · stepped façade","brick",0xa75a3d,6,"residential",31,{upper:true,section:true,blank:true,entry:false,frontWidth:49}),
18058:site("72-10","2157 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:11.73,roof:0x5e5649}),
  18056:site("72-11","2155 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:11.65,roof:0x5e5649}),
  18057:site("72-12","2153 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:11.65,roof:0x5e5649}),
  18063:site("72-14","2151 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:11.92,roof:0x5e5649}),
  18062:site("72-15","2149 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:13.28,roof:0x5e5649}),
  18060:site("72-16","2147 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:10.65,roof:0x5e5649}),
  18061:site("72-17","2145 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:11.86,roof:0x5e5649}),
  18059:site("72-19","2143 Mass Ave · courtyard","wood",0xcfc8b4,2,"residential",320,{sourceHeight:41.8,height:17.47,peak:40.97,entry:false,blank:true,frontWidth:17.04,roof:0x5e5649}),
12558:site("72-20","1 Russell · copper roofs","brick",0x985038,3,"residential",138,{entry:false,blank:true,frontWidth:29.21,roof:0x799687}),
  12523:site("74-17","8 Russell · enclosed porch","wood",0x82927f,2,"residential",317,{frontWidth:22.67,entry:false,upper:true,section:true,minH:3.17,roof:0x494649}),
  12543:site("74-12","10 Russell · cream clapboards","wood",0xdad2bb,2,"residential",318,{entry:false,roof:0x5a5554}),
11847:site("119-5","12 Upland · red gable","wood",0x9e453a,2,"residential",351,{entry:false,roof:0x58534c}),
  11904:site("109-18","9 Upland · brick apartments","brick",0x9a6040,4,"residential",171,{entry:false}),
  11843:site("119-6","16–18 Upland · projecting bay","wood",0xd5c398,3,"residential",351,{entry:false,frontWidth:11.9}),
  11908:site("109-16","15 Upland · double bays","wood",0x819099,3,"residential",171,{entry:false,frontWidth:8.6,upper:true,section:true}),
  11906:site("109-17","17–19 Upland · porches","wood",0xe9e7dd,3,"residential",171,{entry:false,upper:true,section:true}),
  11790:site("119-14","15–19 Mt Vernon · gables","wood",0xe9e1ce,2,"residential",171,{entry:false,frontX:-2142,frontY:3421,roof:0x535256}),
  16824:site("110-4","10 Porter · arch","brick",0xa9523c,3,"residential",339,{entry:false}),
  11997:site("110-6","14 Porter · red doors","wood",0x96866d,2,"residential",339,{entry:false,roof:0x544c4a}),
13060:site("56-3","St. John the Evangelist","brick",0xb79876,2,"civic",50,{frontBase:8,frontWidth:34.74,frontX:-4135,frontY:5957,upper:true,section:true,minH:3.11,blank:true,entry:false,roof:0x5d534c}),
  12987:site("56-1","St. John · parish house","brick",0xab8867,2,"residential",50,{upper:true,section:true,minW:2.2,minH:3.2,blank:true,entry:false,roof:0x816a54}),
};
export function draw(f,p,study){
  if(parish(f,p,study))return true;
  if(upland(f,p,study))return true;
  if(verandas(f,p,study))return true;
  if(mews(f,p,study))return true;
  if(russell(f,p,study))return true;
  if(engine(f,p,study))return true;
  return false;
}
