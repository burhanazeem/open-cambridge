'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {district, evaluate} = require('./energy.js');

const solar = opts => evaluate({kind:'solar', issued:'2023-05-15', review:'2024-05-15',
  base:45, low:40, project:'variance', ...opts});
const wind = opts => evaluate({kind:'wind', district:'c3', purpose:'college', mount:'roof',
  rise:40, gap:40, homes:200, laydown:'yes', ...opts});

test('§22.63 needs one calendar year and every element within 5 ft of the limit or higher', () => {
  const a = solar();
  assert.equal(a.threshold,40);
  assert.equal(a.anniversary,'2024-05-15');
  assert.deepEqual(a.issues,[]);
  assert.deepEqual(a.verify,[]);
  assert.equal(solar({review:'2024-05-14', low:39.99}).issues.length,2);
  assert.equal(solar({low:52}).issues.length,0);
  assert.match(solar({permit:'none'}).issues[0],/permit/);
  assert.equal(solar({permit:'unknown'}).verify.length,1);
  assert.equal(solar({issued:null, low:null, base:null}).verify.length,3);
  assert.deepEqual(solar({review:null}).verify,['review date']);
});

test('Feb 29 and invalid dates are flagged without using elapsed hours', () => {
  assert.equal(solar({issued:'2024-02-29', review:'2025-02-28'}).verify.length,1);
  assert.deepEqual(solar({issued:'2024-02-29', review:'2025-03-01'}).issues,[]);
  assert.throws(()=>solar({issued:'2023-02-29'}),RangeError);
  assert.throws(()=>solar({review:'bad'}),RangeError);
  assert.throws(()=>solar({base:0}),RangeError);
  assert.throws(()=>solar({low:NaN}),RangeError);
});

test('§22.64 impact review remains conditional on registration and project relief', () => {
  assert.match(solar().notes.join(' '), /Board of Zoning Appeal/);
  assert.match(solar({project:'special'}).notes.join(' '), /deciding board/);
  assert.match(solar({project:'neither'}).notes.join(' '), /Neither/);
  assert.match(solar({low:39}).notes.join(' '), /no protection/);
  assert.doesNotMatch(solar({low:39}).notes.join(' '), /must consider/);
});

test('District suggestions avoid split, partial and other uncertain sites', () => {
  for (const zone of ['C-3','C-3A','C-3B']) assert.equal(district({zone}),'c3');
  for (const zone of ['C-1','C-1A','C-2','C-2A','C-2B']) assert.equal(district({zone}),'res');
  assert.equal(district({zone:'SD-6'}),'sd6');
  assert.equal(district({zone:'IA-1'}),'nonres');
  assert.equal(district({zone:'C-3',zones:['C-3','BA']}),'');
  assert.equal(district({zone:'C-3',flags:['base_coverage_gap']}),'');
  assert.equal(district({zone:'SD-9'}),'');
});

test('§22.73 requires the right district, instructional purpose and building mount', () => {
  for (const purpose of ['college','museum','dorm']) {
    for (const district of ['c3','sd6']) assert.match(wind({purpose,district}).heading,/as-of-right/);
  }
  for (const opts of [{purpose:'other'},{district:'res'},{mount:'free'},{laydown:'no'}]) {
    assert.match(wind(opts).heading,/special permit/);
  }
  assert.equal(wind({mount:'',district:'',purpose:'',rise:null,homes:null,laydown:''}).verify.length,6);
});

test('The street and lot line exception at 10 ft leaves the 200 ft rule intact', () => {
  assert.equal(wind({rise:10,gap:null}).setback,0);
  assert.deepEqual(wind({rise:10,gap:null}).verify,[]);
  assert.equal(wind({rise:10,homes:199.99}).issues.length,1);
  assert.equal(wind({rise:10.01,gap:10}).issues.length,1);
  assert.equal(wind({rise:10.01,gap:null}).verify.length,1);
  assert.deepEqual(wind().issues,[]);
  assert.equal(wind().setback,40);
  assert.equal(wind({rise:40.01,gap:40,homes:199.99}).issues.length,3);
  assert.throws(()=>wind({rise:0}),RangeError);
  assert.throws(()=>wind({gap:-1}),RangeError);
  assert.throws(()=>wind({homes:Infinity}),RangeError);
});

test('§22.74 commercial sales prohibition survives the special permit branch', () => {
  for (const district of ['res','c3']) assert.match(wind({purpose:'sale',district}).heading,/barred/);
  assert.match(wind({purpose:'sale',district:'nonres'}).heading,/special permit/);
  assert.match(wind({purpose:'sale',district:'sd6'}).heading,/Confirm classification/);
});
