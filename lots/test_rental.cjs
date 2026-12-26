'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {rentalChecks} = require('./rental.js');

const room = {hours: 10, hourly: false, commercial: false, operator_occupied: true,
  authorized_operator: true, occupied_offers: 1, away_days: 7, whole_unit: false,
  lawful_bedrooms: 3, rooms_offered: 3};
const other = {hours: 719, hourly: false, commercial: false, operator_occupied: false,
  lives_in_building: true, owns_all_units: true, building_units: 4, adjacent_offers: 1,
  whole_unit: true, one_party: true};
const status = (facts, section) => rentalChecks(facts).find(x => x.key === 'rental-' + section)?.status;

test('§4.62–63 scope stops at 30 days and excludes principal transient accommodations', () => {
  for (const f of [{hours:720}, {hours:900}, {principal_transient:true}]) {
    const results = rentalChecks(f);
    assert.equal(results.length, 1);
    assert.equal(results[0].status, 'info');
  }
  assert.equal(status(other, 'duration'), 'pass');
});

test('Ten-hour boundary and separate hourly and commercial restrictions', () => {
  assert.equal(status(room, 'duration'), 'pass');
  for (const overrides of [{hours:9.99}, {hourly:true}, {commercial:true}]) {
    assert.equal(status({...room, ...overrides}, 'duration'), 'flag');
  }
  assert.equal(status({...room, commercial:null}, 'duration'), 'review');
});

test('Operator-occupied units require authorization and at most three lawful bedrooms', () => {
  assert.equal(status(room, 'operator'), 'pass');
  assert.equal(status(room, 'rooms'), 'pass');
  assert.equal(status({...room, occupied_offers:2}, 'operator'), 'flag');
  assert.equal(status({...room, authorized_operator:false}, 'operator'), 'flag');
  assert.equal(status({...room, lawful_bedrooms:2}, 'rooms'), 'flag');
  assert.equal(status({...room, rooms_offered:4, lawful_bedrooms:4}, 'rooms'), 'flag');
  assert.equal(status({...room, rooms_offered:0}, 'rooms'), 'flag');
});

test('Absence over seven consecutive days requires the whole dwelling for one party', () => {
  const away = {...room, away_days:7.01};
  assert.equal(status(away, 'rooms'), 'flag');
  assert.equal(status({...away, whole_unit:true, one_party:false}, 'rooms'), 'flag');
  assert.equal(status({...away, whole_unit:true, one_party:true}, 'rooms'), 'pass');
  assert.equal(status({...room, whole_unit:true, one_party:false, away_days:null}, 'rooms'), 'review');
});

test('Owner-adjacent units use building-level facts and a separate offer count', () => {
  assert.equal(status(other, 'operator'), 'pass');
  for (const patch of [{owns_all_units:false}, {lives_in_building:false}, {building_units:5},
                       {building_units:1}, {adjacent_offers:2}]) {
    assert.equal(status({...other, ...patch}, 'operator'), 'flag');
  }
  assert.equal(status({...other, occupied_offers:1, building_units:2}, 'operator'), 'pass');
  assert.equal(status({...other, whole_unit:false}, 'rooms'), 'flag');
  assert.equal(status({...other, one_party:false}, 'rooms'), 'flag');
  assert.equal(status({...other, building_units:null}, 'operator'), 'review');
});

test('Missing fields stay open and no input yields an approval', () => {
  assert.ok(rentalChecks().every(x => x.status === 'review'));
  assert.equal(status(room, 'records'), 'review');
  assert.equal(status(other, 'records'), 'review');
  assert.match(rentalChecks(other).at(-1).detail, /three years/);
  assert.match(rentalChecks(room).at(-1).detail, /five years/);
  assert.throws(() => rentalChecks({...room, occupied_offers:1.5}), RangeError);
  assert.throws(() => rentalChecks({...other, hours:NaN}), RangeError);
  assert.throws(() => rentalChecks({...other, building_units:-1}), RangeError);
});
