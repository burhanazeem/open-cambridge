'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {review, choices, flags} = require('./signs.js');

const parcel = zone => ({zone,zones:[zone],overlays:[],pud:[]});
const home = fields => review(parcel('C-1'),{mode:'home',mount:'wall',area:2,units:2,
  height:10,light:'natural',projection:0,...fields});
const shop = (fields={},p=parcel('BA')) => review(p,{mode:'business',mount:'wall',area:30,front:40,
  distance:100,height:20,light:'external',projection:0,exterior:0,interior:0,...fields});

test('Dwelling, single sign per dwelling, freestanding height and location',()=>{
  assert.deepEqual(home().limits,{area:2,height:10});
  assert.equal(home({units:14}).limits.area,10);
  assert.equal(home({mount:'free',height:4,street:3}).issues.length,0);
  assert.equal(home({mount:'free',height:4.01,street:2.99,area:2.01}).issues.length,3);
  assert.match(home({light:'external'}).notes.join(' '),/11 p.m./);
  assert.equal(home({light:'internal'}).issues.length,1);
  assert.throws(()=>home({units:1.1}),RangeError);
});

test('Residence district nonresidential boards and permitted hotels or offices',()=>{
  const board = {mode:'other',mount:'free',height:4,street:6,yard:12,area:20};
  assert.equal(home(board).issues.length,0);
  assert.equal(home({...board,street:5.99,slot:'small'}).issues.length,2);
  assert.equal(home({...board,mount:'wall',height:14}).limits.height,undefined);
  const office = shop({mode:'office',front:260,interior:175,light:'internal'},parcel('C-2'));
  assert.equal(office.limits.total,200);
  assert.equal(office.limits.outside,undefined);
  assert.equal(office.issues.length,2);
});

test('One building and one sign frontage, street distance boundary and cumulative inside/outside signs',()=>{
  for (const zone of ['BA-1','BB-2','IA','O-3A','NP','CRDD']) {
    const p=parcel(zone);
    assert.deepEqual(shop({exterior:10,interior:20},p).limits,{total:60,outside:40,area:40,height:20});
    assert.equal(shop({exterior:10.01,interior:20},p).issues.length,2);
    const far = shop({distance:100.01,exterior:50},p);
    assert.equal(far.issues.length,0);
    assert.equal(far.limits.total,80);
    assert.equal(far.limits.outside,undefined);
  }
  assert.equal(shop({front:95}).limits.area,60);
  assert.throws(()=>shop({front:0}),RangeError);
  assert.throws(()=>shop({distance:null}),RangeError);
  assert.throws(()=>shop({area:NaN}),RangeError);
});

test('Wall, projecting and freestanding limits, separate permit and certification reminders',()=>{
  assert.equal(shop({projection:12}).limits.area,40);
  assert.equal(shop({projection:12.01}).limits.area,13);
  assert.equal(shop({mount:'project',area:13,height:20.01}).issues.length,1);
  assert.equal(shop({mount:'free',area:20,exterior:11,otherFree:11,height:15.1}).issues.length,2);
  assert.throws(()=>shop({mount:'free',otherFree:10}),RangeError);
  assert.match(shop({projection:6}).notes.join(' '),/Council/);
  assert.doesNotMatch(shop({projection:5.99}).notes.join(' '),/Council/);
  assert.doesNotMatch(shop({area:25}).notes.join(' '),/certification/);
  assert.match(shop({area:25.01}).notes.join(' '),/certification/);
});

test('Internal lighting and window coverage',()=>{
  const sign = {area:5,glass:20,otherGlass:1,interior:1,mount:'glass',light:'neon'};
  assert.equal(shop(sign).issues.length,0);
  assert.equal(shop(sign).limits.outside,40);
  assert.equal(shop({...sign,area:5.1,shortSide:30.1}).issues.length,2);
  assert.equal(shop({light:'internal',shortSide:30,projection:2}).issues.length,0);
  assert.match(shop({light:'internal',shortSide:30,projection:2.1}).notes.join(' '),/verify lit/);
  assert.equal(shop({light:'internal',mount:'project',area:13}).issues.length,1);
  assert.throws(()=>shop({...sign,interior:0}),RangeError);
});

test('Temporary exceptions, independent noncommercial limits and event duration',()=>{
  assert.equal(home({mode:'sale'}).limits.area,6);
  assert.equal(shop({mode:'sale'}).limits.area,20);
  assert.equal(home({mode:'short'}).limits.area,20);
  assert.equal(shop({mode:'permanent'}).limits.area,10);
  const event = {mode:'event',area:30,glass:100,otherGlass:0,days:15};
  assert.equal(shop(event).issues.length,0);
  assert.equal(shop({...event,days:16,area:30.1}).issues.length,2);
  assert.throws(()=>home(event),RangeError);
});

test('C-1 lighting categories and four-week holiday limit',()=>{
  const holiday = {mode:'lighting',purpose:'holiday',days:28};
  assert.equal(home(holiday).issues.length,0);
  assert.equal(home({...holiday,days:29}).issues.length,1);
  assert.equal(home({mode:'lighting',purpose:'paths'}).issues.length,0);
  assert.equal(home({mode:'lighting',purpose:'other'}).issues.length,1);
  assert.throws(()=>review(parcel('C-1A'),holiday),RangeError);
});

test('Harvard Square, special districts, split parcels and approved PUD scenarios',()=>{
  const square = {...parcel('BB'),overlays:['Harvard Square / Harvard University']};
  assert.deepEqual(shop({mount:'project',height:20.01},square).limits,{total:60,outside:40,height:20});
  assert.equal(shop({mount:'project',height:20.01},square).issues.length,1);
  assert.match(flags(square),/§20.55/);
  const res = {...square,zone:'C-2B',zones:['C-2B']};
  assert.ok(choices(res).includes('business'));
  assert.equal(shop({mount:'project'},res).limits.area,13);
  assert.deepEqual(choices(parcel('MXD')),[]);
  assert.deepEqual(choices({...square,zones:['C-1','BB']}),[]);
  assert.ok(!choices(parcel('CAM-6')).includes('business'));
  assert.ok(choices({...parcel('C-1'),pud:['PUD-3']}).includes('business'));
});

test('Exemption checks use the stricter upper window percentage and six-inch symbols',()=>{
  const upper = {mode:'upper',letter:6,area:6,otherGlass:2,glass:40,light:'natural'};
  assert.equal(shop(upper).issues.length,0);
  assert.equal(shop({...upper,letter:6.01,area:6.01}).issues.length,2);
  assert.equal(shop({mode:'awning',letter:6,area:2,light:'natural'}).issues.length,0);
  assert.equal(shop({mode:'awning',letter:6,area:2.01,light:'external'}).issues.length,2);
});
