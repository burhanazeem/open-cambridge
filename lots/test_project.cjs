'use strict';
const {execFileSync} = require('node:child_process');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {calculate, messages} = require('./project.js');

// Use actual district tables and compare a grid of single-use project screens
// to the Python thresholds used to compile the parcel reports.
const fixture = JSON.parse(execFileSync('python3', ['-B', '-c', `
import json, site_rules as s
cases = []
for use in ["standard", "residences", "retail", "medical_office", "hospital",
            "preschool_daycare", "primary_secondary_vocational"]:
    for work in ["new", "add", "change"]:
        for zone in ["BA", "BA-1", "BA-3", "C-1", "CAM-6", "MAS-12A", "O-1", "IA"]:
            for area in [19_999, 20_000, s.TRAFFIC[use]-1, s.TRAFFIC[use], s.TRAFFIC[use]+1]:
                result = s.project_review(zone, {use:area}, nonres_gfa=0 if use=="residences" else area,
                                          change=work=="change")
                cases.append([use, work, zone, area, result])
print(json.dumps([s.calculator_rules(), cases]))
`], {cwd:__dirname, encoding:'utf8'}));
const [rules, cases] = fixture;
const check = (changes = {}, parcel = {}) => calculate({
  work:'new', use:'residences', area:5000, ...changes,
}, {zone:'C-1', ...parcel}, rules);

test('Project Review and Table 1 agree with Python across uses, work, districts and boundaries', () => {
  for (const [use, work, zone, area, expected] of cases) {
    const result = check({use, work, area, active:0}, {zone});
    assert.equal(result.permit, expected.special_permit, [use, work, zone, area].join(' '));
    assert.equal(result.table, expected.traffic_study);
  }
});

test('Mixed use formula, active uses and separate 20,000 ft² permit', () => {
  const mixed = {use:'homesRetail', area:50000, resArea:37500};
  assert.equal(check(mixed).permit, false);
  assert.match(messages(mixed, check(mixed)).flat().join(' '), /37,500 ÷ 75,000 \+ 12,500 ÷ 25,000/);
  assert.equal(check({...mixed, area:50000.01}).permit, true);
  const mixed2 = {use:'homesOffice', area:50000, resArea:30000};
  assert.equal(check(mixed2, {zone:'BA'}).permit, true);
  assert.equal(check(mixed2, {zone:'BA'}).table, false);
  assert.equal(check(mixed2, {zone:'CAM-12'}).permit, null);
  assert.equal(check({...mixed2, active:1}, {zone:'CAM-12'}).permit, false);
  assert.equal(check({...mixed2, active:0}, {zone:'MAS-12'}).permit, true);
  assert.equal(check({...mixed2, active:0}, {zone:'BA', zones:['BA','C-1']}).permit, null);
  assert.equal(check(mixed2, {zone:'MXD'}).permit, null);
});

test('New area, net area and unit counts remain separate', () => {
  assert.equal(check().inclusionary, null);
  assert.equal(check({units:9, area:9999}).inclusionary, false);
  assert.equal(check({units:10, area:9999, net:7200}).affordableArea, 1440);
  assert.equal(check({area:10000}).inclusionary, true);
  assert.equal(check({use:'homesOffice', area:47000, resArea:9999, units:9}).inclusionary, false);
  assert.equal(check({use:'standard', area:30001}).basis, 1);
  assert.equal(check({use:'homesOffice', area:60000, resArea:30000}).basis, 30000);
  assert.equal(check({use:'primary_secondary_vocational', area:50000}).basis, null);
});

test('50% footprint, foundation and independent triggers', () => {
  assert.equal(check().cool, true);
  assert.equal(check().flood, null);
  const add = {work:'add', growth:50, foundation:'yes'};
  assert.equal(check(add).flood, true);
  assert.equal(check({...add, foundation:'no'}).flood, false);
  assert.equal(check({...add, growth:49.999}).cool, false);
  assert.equal(check({work:'change', parking:true}).cool, true);
  assert.equal(check({work:'change', basement:true}).flood, true);
  assert.equal(check({work:'change', parking:true}).flood, false);
  assert.equal(check({work:'add'}).cool, null);
});

test('Green Building Project and roof criteria use independent inputs', () => {
  const big = {area:25000, work:'add', growth:1, permit:'no'};
  assert.equal(check(big).green, null);
  assert.equal(check({...big, near:'no'}).green, false);
  assert.equal(check({...big, near:'yes'}).green, true);
  assert.equal(check({...big, near:'no', permit:'other'}).green, true);
  assert.equal(check({...big, area:24999, near:'yes'}).green, false);
  assert.equal(check(big, {zone:'O-1'}).cool, true);
  assert.equal(check(big, {zone:'O-1'}).flood, true);
  const x = {use:'homesRetail', area:50000, resArea:25000, roof:4000};
  assert.equal(check(x).roofArea, 3200);
  assert.equal(check(x).greenOrBiosolar, true);
  assert.equal(check({...x, municipal:true}).greenOrBiosolar, false);
  assert.equal(check({...x, resArea:25001}).greenOrBiosolar, false);
  assert.equal(check({...x, use:'hospital'}).greenOrBiosolar, false);
  assert.equal(check(x).leed, 'Gold');
  assert.equal(check(x).emissions, false);
  assert.equal(check({...x, use:'standard'}).emissions, true);
  assert.equal(check({...x, area:49999}).leed, 'Silver');
});

test('Advisory consultation and Planning Board thresholds', () => {
  assert.equal(check({area:50000, permit:'no'}).advisory, true);
  assert.equal(check({area:50000, permit:'board'}).advisory, false);
  assert.equal(check({area:75000, permit:'no'}).advisory, false);
  assert.equal(check({area:50000, permit:'no', work:'change', exterior:false}).advisory, false);
  assert.equal(check({area:50000, permit:'no', work:'change', exterior:true}).advisory, true);
  const special = {overlays:['Harvard Square / Harvard University']};
  assert.equal(check({area:2000, permit:'no'}, special).publicConsult, true);
  assert.equal(check({area:2000, permit:'board'}, special).publicConsult, false);
  assert.equal(check({area:1999, use:'retail'}, special).staffConsult, true);
});

test('Reject invalid or inconsistent input and preserve uncertainty', () => {
  for (const input of [{area:0}, {area:Infinity}, {units:1.1}, {use:'homesRetail', resArea:5000},
    {work:'add', growth:-1}, {use:'homesOffice'}, {net:5001}, {use:'home'}]) {
    assert.throws(() => check(input), RangeError);
  }
  assert.throws(() => check({use:'retail', active:5001}, {zone:'CAM-6'}), RangeError);
  assert.match(messages({area:5000}, check()).flat().join(' '), /Enter the number of new homes/);
});
