// Offline helper. Copy this file into the scratch directory containing the
// pinned parser. Do not import the parser into the browser application.
import { Dwg_File_Type, LibreDwg } from "@mlightcad/libredwg-web";
import fs from "node:fs";
import zlib from "node:zlib";

const lib = await LibreDwg.create("./node_modules/@mlightcad/libredwg-web/wasm/");
const raw = fs.readFileSync(process.argv[2]);
const bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
const {tables,entities} = lib.convert(lib.dwg_read_data(bytes,Dwg_File_Type.DWG));
const layers = tables.LAYER.entries.map(({name,lineType,frozen,off})=>[name,lineType,frozen,off]);
const types = new Set(["INSERT","TEXT","MTEXT","LINE","LWPOLYLINE","POLYLINE2D"]);
const arr = entities.filter(e=>types.has(e.type)).map(({
  type,layer,lineType,handle,vertices,startPoint,endPoint,flag,isVisible,name,text,insertionPoint
})=>({type,layer,lineType,handle,vertices,startPoint,endPoint,flag,isVisible,name,text,insertionPoint}));
fs.writeFileSync(process.argv[3],zlib.gzipSync(JSON.stringify({layers,arr}),{level:1}));
