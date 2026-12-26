const fs=require('node:fs'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {JSDOM,VirtualConsole}=require(process.env.JSDOM_PATH||'jsdom');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function run(source){
 const errors=[],v=new VirtualConsole();v.on('jsdomError',e=>errors.push(e.message));
 const w=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:v,beforeParse(win){Object.defineProperty(win,'crypto',{value:webcrypto});win.TextEncoder=TextEncoder;}}).window;
 for(let i=0;i<150;i++){const d=w.document;if(!d.getElementById('application').classList.contains('hidden')||!d.getElementById('error').hidden)break;await wait(50);}
 return {w,errors};
}
(async()=>{
 const {w,errors}=await run(html),d=w.document,get=id=>d.getElementById(id);
 assert(!get('application').classList.contains('hidden'),get('error').textContent);
 assert.equal(get('status').textContent,'Body meets proposed curb');
 assert.equal(get('span').textContent,'6.06 m');
 const photo=()=>d.querySelector('#before .truck').getAttribute('points');
 assert.equal(photo(),d.querySelector('#after .truck').getAttribute('points'));
 const prior=photo();d.querySelector('[data-depth="2"]').click();assert.equal(get('span').textContent,'6.56 m');assert.equal(get('status').textContent,'No contact on this replay');assert.equal(photo(),prior);
 get('depth').value='2.2';get('depth').dispatchEvent(new w.Event('input'));assert.equal(get('status').textContent,'Not proven');assert.equal(photo(),prior);
 d.querySelector('[data-depth="2.5"]').click();get('witness').click();assert.equal(get('station').textContent,'31.6 m');assert.equal(photo(),d.querySelector('#after .truck').getAttribute('points'));
 get('restart').click();assert.equal(get('station').textContent,'0.0 m');assert.equal(photo(),d.querySelector('#after .truck').getAttribute('points'));assert.notEqual(photo(),prior);
 get('play').click();assert.equal(get('play').getAttribute('aria-pressed'),'true');get('play').click();assert.equal(get('play').getAttribute('aria-pressed'),'false');
 assert.equal(errors.length,0,errors.join('\n'));w.close();
 const bad=html.replace('cambridge-curb-trial/1','cambridge-curb-trial/X');const t=await run(bad);assert(t.w.document.getElementById('error').textContent.includes('hash mismatch'));assert(t.w.document.getElementById('application').classList.contains('hidden'));t.w.close();
 console.log('PASS: startup default, synchronized truck, depth presets, input unknown, witness, restart, play/pause, corrupt fixture refuses. DOM only; no browser layout/actual touch.');
})().catch(e=>{console.error(e);process.exitCode=1;});
