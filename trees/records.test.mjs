import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {
  records, nearStreet, byLabel, nearestStreet, streetSearch, palette,
  readHash, hashFor, distance2, others, treeCircle, recordsAt, chooseAt, shareURL
} from "./records.mjs";

const unpack = path => JSON.parse(gunzipSync(readFileSync(new URL(path, import.meta.url))));
const map = records(unpack("./map.json.gz"));

test("every tree row survives exactly, including duplicates at one coordinate", () => {
  const source = unpack("../grid/surface.json.gz").rows.filter(r=>["tree","wireTree"].includes(r[0]));
  assert.equal(unpack("../walk/streets.json.gz").trees.length,31432);
  assert.equal(source.length,31355);
  assert.equal(map.trees.filter(t=>t.wire).length,3841);
  assert.equal(map.trees.length,source.length);
  assert.equal(new Set(map.trees.map(t=>t.row)).size,source.length);
  assert.equal(new Set(map.trees.map(t=>t.x+","+t.y)).size,31324);
  for (let i=0;i<source.length;i++) {
    const [kind,layer,row,name,,,,,[[x,y]]] = source[i];
    assert.equal(layer,"ENVIRONMENTAL_StreetTrees");
    const t = map.trees[i];
    assert.deepEqual([t.row,t.name,t.x,t.y,t.wire],[row,name,x/10,y/10,kind==="wireTree"]);
  }
});

test("quick filters partition the map and preserve distinct spellings and blank labels", () => {
  assert.equal(map.labels.size,68);
  assert.equal(map.labels.get(""),6172);
  assert.equal(map.labels.get("Tuliptree"),177);
  assert.equal(map.labels.get("Tulip Tree"),1);
  assert.equal(map.labels.get("Ginkgo"),455);
  assert.equal(map.sources[0].date,"2026-11-30");
  const rows=[...palette.keys()].flatMap(k=>byLabel(map.trees,k)).map(t=>t.row);
  assert.equal(rows.length,map.trees.length);
  assert.equal(new Set(rows).size,rows.length);
  assert.equal(byLabel(map.trees,others).length,14304);
  assert.equal(byLabel(map.trees,null),map.trees);
});

test("street matching prefers exact matches and distinguishes a major street from its court",()=>{
  assert.equal(map.names.length,807);
  for (const [query,name] of [
    ["Mass Ave","Massachusetts Ave"],["massachusetts avenue","Massachusetts Ave"],
    ["garden","Garden St"],["Garden CT","Garden Ct"],["Hampshire","Hampshire St"],
    ["Cambridge Street","Cambridge St"],["Mount Auburn Street","Mt Auburn St"],
  ]) assert.equal(streetSearch(map.names,query)[0],name);
  assert.deepEqual(streetSearch(map.names,""),[]);
  assert.deepEqual(streetSearch(map.names,"zzzzzz"),[]);
  assert.equal(nearStreet(map,"Cambridge St").length,718);
  assert.equal(byLabel(nearStreet(map,"Garden St"),"Maple").length,37);
  assert.equal(byLabel(nearStreet(map,"Garden Ct"),"Maple").length,0);
});

test("street buffers include the endpoints and use survey feet",()=>{
  const fake = records({
    trees:[[1,0,1000,"A",0],[2,0,1001,"A",0],[3,-600,800,"",1],[4,-610,800,"",0]],
    streets:[["A",[[0,0,3000,0]]],["B",[[0,0,0,0,0,5000]]]],
    outline:[],water:[],
  });
  assert.deepEqual(nearStreet(fake,"A").map(t=>t.row),[1,3]);
  assert.equal(distance2({x:110,y:10},fake.streets.get("A")[0]),100);
  assert.equal(distance2({x:0,y:9},fake.streets.get("B")[0]),0);
  assert.deepEqual(nearestStreet(fake.streets,fake.trees[1]),{name:"B",distance:0});
  const sample=map.trees.find(t=>t.row===4565);
  assert.equal(sample.name,"Maple");
  assert.equal(nearestStreet(map.streets,sample).name,"Oxford St");
});

test("250 ft circle includes the selected tree, coincident points and the exact edge",()=>{
  const center={name:"",x:0,y:0};
  const trees=[center,{...center},{x:150,y:200,name:"Oak"},{x:0,y:-250.1,name:""}];
  assert.deepEqual(treeCircle(trees,center),{total:3,same:2});
  assert.deepEqual(treeCircle(map.trees,map.trees.find(t=>t.row===4565)),{total:36,same:8});
});

test("links preserve selected street, label and snapshot row, including blank labels",()=>{
  for(const [street,label] of [["",null],["Garden St","Maple"],["",""],["",others],["","Tulip Tree"]]){
    const selected=byLabel(nearStreet(map,street),label)[0];
    const state={street,label,selected};
    const hash=hashFor({...state,date:map.date});
    assert.deepEqual(readHash(map,hash),state);
  }
  for(const bad of ["#date=2025-01-01&row=2","#row=4565","#date=2026-12-25&row=2&label=Oak",
    "#date=2026-12-25&row=2&street=Garden+Ct","#label=unlisted","#street=constructor",
    "#date=2026-12-25&row=0002","#date=2026-12-25&row=90000"])
    assert.equal(readHash(map,bad),null);
});

test("shared map points cycle through just the matching rows",()=>{
  const points = Map.groupBy(map.trees,t=>t.x+","+t.y);
  const groups = [...points.values()].filter(g=>g.length>1);
  assert.equal(groups.length,28);
  assert.equal(groups.reduce((sum,g)=>sum+g.length-1,0),31);
  for (const group of groups) {
    const first = group[0];
    assert.deepEqual(recordsAt(map.trees,first),group);
    assert.equal(chooseAt(map.trees,first,null),first);
    for (const [i,tree] of group.entries()) {
      assert.equal(chooseAt(map.trees,first,tree),group[(i+1)%group.length]);
      assert.equal(chooseAt(map.trees,tree,map.trees[0]),tree);
      const visible = byLabel(map.trees,tree.name);
      const matches = recordsAt(visible,tree);
      assert.deepEqual(matches,group.filter(t=>t.name===tree.name));
      assert.equal(chooseAt(visible,tree,tree),matches[(matches.indexOf(tree)+1)%matches.length]);
    }
  }
  const beech=map.trees.find(t=>t.row===21599);
  assert.deepEqual(recordsAt(map.trees,beech).map(t=>t.name),["","Beech"]);
  assert.deepEqual(recordsAt(byLabel(map.trees,"Beech"),beech),[beech]);
});

test("shared links only include supported tree fields",()=>{
  const page=new URL("https://example.org/open-cambridge/trees/?ref=news#extra=1&date=2026-12-25&row=21599&label=Beech");
  const state=readHash(map,page.hash);
  const clean=shareURL(page,{...state,date:map.date});
  assert.equal(clean,"https://example.org/open-cambridge/trees/#label=Beech&date=2026-12-25&row=21599");
  assert.deepEqual(readHash(map,new URL(clean).hash),state);
});
