'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {evaluate} = require('./garden.js');
const hens = x => evaluate({kind:'hens', use:'home', count:6, gap:5, wetland:100, front:'no',
  freestanding:'yes', height:8, footprint:50, inside:12, run:24, ...x});
const bees = x => evaluate({kind:'bees', use:'home', count:2, gap:5, public:11, shared:'no',
  freestanding:'yes', height:6, volume:20, ...x});

test('Eligible principal uses differ between §4.21(o) and §4.21(p)', () => {
  for (const use of ['home','school']) {
    assert.deepEqual(hens({use}).issues, []);
    assert.deepEqual(bees({use}).issues, []);
  }
  for (const use of ['institution','store','craft','light','office','transient','lodging']) {
    assert.equal(hens({use}).issues.length, 1);
    assert.deepEqual(bees({use}).issues, []);
  }
  assert.equal(bees({use:'other'}).issues.length, 1);
  assert.equal(hens({use:'other'}).issues.length, 1);
  assert.deepEqual(bees({use:''}).verify, ['principal use']);
});

test('Six ordinary hens, express exception and absolute lot cap', () => {
  const extra = {count:12, inside:24, run:48};
  assert.deepEqual(hens().issues, []);
  assert.equal(hens(extra).verify.length, 1);
  assert.equal(hens({...extra, permission:'no'}).issues.length, 1);
  assert.deepEqual(hens({...extra, permission:'yes'}).issues, []);
  assert.equal(hens({...extra, count:13, inside:26, run:52, permission:'yes'}).issues.length, 1);
});

test('Front yard and health rules apply independently of an opaque barrier', () => {
  assert.deepEqual(hens({gap:4.99, barrier:'yes'}).issues, []);
  assert.equal(hens({gap:4.99, barrier:'no'}).issues.length, 1);
  assert.equal(hens({gap:4.99, barrier:'yes', front:'yes', wetland:99.99}).issues.length, 2);
  assert.equal(hens({gap:0}).verify.length, 1);
  assert.equal(hens({footprint:50.01, height:8.01, inside:11.99, run:23.99}).issues.length, 4);
  assert.deepEqual(hens({freestanding:'no', footprint:51, height:9}).issues, []);
  assert.match(hens({count:3}).notes.join(' '), /6 ft² inside.*12 ft²/);
});

test('Bee volume, height and two independent signs', () => {
  assert.deepEqual(bees(), {issues:[], verify:[], notes:[]});
  assert.equal(bees({public:10, shared:'yes'}).notes.length, 2);
  assert.equal(bees({public:10.01, shared:'yes'}).notes.length, 1);
  assert.equal(bees({height:6.01, volume:20.01}).issues.length, 2);
  assert.deepEqual(bees({volume:40, freestanding:'no', projected:20}).issues, []);
  assert.deepEqual(bees({volume:40, freestanding:'no', projected:0}).verify, []);
  assert.equal(bees({freestanding:'no', projected:21}).issues.length, 1);
});

test('Separate health restrictions on hive count and property-line distance', () => {
  assert.deepEqual(bees({count:4, temporary:'yes', gap:4, barrier:'yes'}).issues, []);
  assert.equal(bees({count:3, temporary:'no', gap:4, barrier:'no'}).issues.length, 2);
  assert.equal(bees({count:5, temporary:'yes'}).issues.length, 1);
  assert.equal(bees({count:4, gap:4}).verify.length, 2);
});

test('Missing, invalid and zero inputs retain distinct meanings', () => {
  assert.ok(evaluate({kind:'hens'}).verify.length > 4);
  assert.ok(evaluate({kind:'bees'}).verify.length > 4);
  assert.equal(hens({wetland:0}).issues.length, 1);
  for (const x of [{count:2.1},{count:0},{height:-1},{gap:NaN},{wetland:Infinity}]) {
    assert.throws(() => hens(x), RangeError);
  }
});
