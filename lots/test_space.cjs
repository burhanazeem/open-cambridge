'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {qualify, calculate, targets} = require('./space.js');
const plan = (pieces=[], overrides={}) => calculate({lotArea:5000, openPercent:30, zone:'C-1', pieces, ...overrides});
const lawn = {private:true, width:25, length:30, area:750, slope:10, surface:'listed'};
const bench = {private:true, width:6, length:12, area:72, slope:0, place:'shared'};
const counts = piece => qualify(piece).types.includes('private');

test('An eligible lawn can meet both C-1 subtests while the overall area falls short', () => {
  const initial = plan();
  assert.equal(initial.meets,null);
  assert.deepEqual(initial.required,{total:1500, private:750, permeable:750});
  const one = plan([lawn]);
  assert.equal(one.meets,false);
  assert.deepEqual(one.gaps,{total:750, private:0, permeable:0});
  assert.equal(one.percent,15);
  const two = plan([lawn,{area:750,beneficial:true}]);
  assert.equal(two.totals.total,1500);
  assert.equal(two.meets,true);
  assert.equal(plan([{area:2500,public:true}]).meets,false);
  assert.throws(()=>plan([],{openPercent:25}), /30%/);
});

test('At-grade dimension and slope tests do not disqualify an independent permeable claim', () => {
  const square = {...lawn,width:15,length:15,area:225};
  assert.ok(counts(square));
  for (const piece of [{width:14.99,area:224},{length:14.99,area:224},{slope:10.01}])
    assert.deepEqual(qualify({...square,...piece}).types,['permeable']);
  assert.throws(()=>qualify({...square,area:226}),/width/);
});

test('Shared deck, individual balcony and partly below-grade patio are tested before multiplying', () => {
  assert.ok(counts(bench));
  assert.ok(!counts({...bench,width:5.99,length:13}));
  assert.ok(!counts({...bench,area:71.99,count:2}));
  for (const place of ['unit','patio']) {
    const p = {...bench,place,width:3,length:7,area:20,count:6};
    assert.ok(counts(p));
    assert.equal(qualify(p).area,120);
    assert.ok(!counts({...p,area:19.99}));
    assert.ok(!counts({...p,width:2.99}));
    assert.ok(!counts({...p,slope:11}));
    assert.throws(()=>qualify({...p,public:true}),RangeError);
    assert.throws(()=>qualify({...p,surface:'listed'}),RangeError);
  }
});

test('Pedestrian exception uses the lesser of 5 ft and half the containing width', () => {
  const walk = {surface:'walk',area:70,walkWidth:5,stripWidth:10,private:true};
  assert.deepEqual(qualify(walk).types,['permeable']);
  assert.deepEqual(qualify({...walk,walkWidth:5.01,stripWidth:12}).types,[]);
  assert.deepEqual(qualify({...walk,stripWidth:9.99}).types,[]);
  assert.deepEqual(qualify({...walk,stripWidth:8,walkWidth:4}).types,['permeable']);
  assert.throws(()=>qualify({...walk,stripWidth:null}),RangeError);
});

test('Private and public shade caps apply separately across spaces', () => {
  const yard = {...lawn,shade:750};
  assert.equal(plan([yard,lawn]).meets,true);
  assert.equal(plan([yard,{...lawn,shade:0.1}]).meets,null);
  const publicPiece = {area:250,shade:125,public:true};
  assert.equal(plan([lawn,lawn,publicPiece]).meets,true);
  assert.equal(plan([lawn,lawn,{...publicPiece,shade:125.01}]).meets,null);
  assert.throws(()=>qualify({...lawn,shade:751}),RangeError);
});

test('Green Area needs three feet of material and limited covers up to 25% in aggregate', () => {
  const green = {area:300,green:true,depth:3};
  assert.equal(qualify({...green,depth:2.99}).types.length,0);
  assert.equal(plan([green,{...green,limited:150}]).warnings.length,0);
  assert.match(plan([green,{...green,limited:150.01}]).warnings[0],/25%/);
  assert.equal(plan([{...green,shade:1}]).meets,null);
  assert.throws(()=>qualify({...green,limited:301}),RangeError);
});

test('BB-1/2 allocate by qualifying use, exclude the entire Green St landscaping above half', () => {
  for (const zone of ['BB-1','BB-2']) {
    const project = {zone,lotArea:10000,openPercent:15,totalFloor:20000,residentialFloor:12000,band:1000};
    const market = {area:600,beneficial:true};
    const garden = {area:500,landscape:true,beneficial:true};
    const first = plan([market,garden],project);
    assert.deepEqual(first.required,{total:1500,private:900,beneficial:600,reserved:1500,landscape:150});
    assert.equal(first.totals.total,1100);
    const high = plan([market,{...garden,area:500.01}],project);
    assert.equal(high.totals.total,600);
    assert.equal(high.totals.landscape,500.01);
    const dual = {...lawn,width:30,area:900,beneficial:true};
    assert.equal(plan([dual,{...garden,area:300},{area:300,surface:'listed'}],project).gaps.reserved,300);
    assert.equal(plan([dual,market,{...garden,area:700}],project).meets,true);
    assert.throws(()=>plan([garden],{...project,band:400}),RangeError);
    assert.throws(()=>targets({...project,residentialFloor:20001}),RangeError);
    assert.throws(()=>targets({...project,residentialFloor:null}),RangeError);
  }
});

test('Corridors apply the 7/9 story thresholds and count only accessible public amenities for 10%', () => {
  const scenario = (zone,stories,pieces=[]) => plan(pieces,{zone,stories,openPercent:null});
  assert.equal(scenario('CAM-10',6).required.total,0);
  assert.equal(scenario('CAM-12',7).required.total,750);
  assert.equal(scenario('MAS-18',8).required.total,0);
  for (const zone of ['CAM-10','CAM-12','MAS-12','MAS-12A','MAS-18']) {
    const plaza = {area:500,public:true,beneficial:true};
    assert.deepEqual(scenario(zone,9,[plaza]).gaps,{total:250,accessible:500});
    assert.equal(scenario(zone,9,[{...plaza,accessible:true}]).totals.accessible,500);
    assert.equal(scenario(zone,9,[{...plaza,accessible:true},lawn]).meets,true);
  }
  for (const [zone,count] of [['CAM-6',7],['MAS-6',9],['CAM-10',null],['MAS-18',8.5]])
    assert.throws(()=>scenario(zone,count),RangeError);
});

test('Ground balance includes structures, excludes upper levels and rejects excess claims', () => {
  const result = plan([lawn,bench],{footprint:4250});
  assert.equal(result.remaining,0);
  assert.equal(result.totals.total,822);
  assert.equal(plan([lawn]).remaining,null);
  assert.throws(()=>plan([lawn],{footprint:4250.01}),RangeError);
  assert.throws(()=>plan([{...lawn,count:7}]),RangeError);
  assert.throws(()=>plan([{...bench,width:1000,area:5001}]),RangeError);
});

test('Preserve zero, unknown and invalid inputs separately and compare unrounded areas', () => {
  assert.equal(plan([{area:1}],{zone:'BA',openPercent:0}).required.total,0);
  assert.equal(plan([lawn,{area:749.999,public:true}]).meets,false);
  for (const openPercent of [null,NaN,-1,101]) assert.throws(()=>plan([],{zone:'',openPercent}),RangeError);
  for (const lotArea of [null,Infinity,0,-1]) assert.throws(()=>plan([],{lotArea}),RangeError);
  for (const opts of [{area:0},{area:NaN},{count:1.5},{count:null},{slope:null},{shade:-1},{length:Infinity}])
    assert.throws(()=>qualify({...lawn,...opts}),RangeError);
});

test('Public access conflicts and shallow permeable claims need verification', () => {
  assert.equal(plan([lawn,{...lawn,public:true}]).meets,null);
  assert.equal(plan([lawn,{...lawn,beneficial:true,accessible:true}]).meets,null);
  assert.equal(plan([lawn,{...lawn,green:true,depth:2}]).meets,null);
  const walk = {surface:'walk',area:90,walkWidth:4,stripWidth:10,green:true,depth:3};
  assert.match(plan([walk]).warnings[0],/25%/);
  assert.throws(()=>qualify({...bench,beneficial:true}),RangeError);
  for (const openPercent of [10,15,30]) assert.equal(plan([],{zone:'C-2A',openPercent}).required.total,50*openPercent);
  assert.throws(()=>plan([],{zone:'C-2A',openPercent:0}),RangeError);
});
