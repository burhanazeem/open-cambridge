"""Check every shipped comparison using only Python's standard library."""
import base64
import csv
import gzip
import hashlib
import json
import math
import unittest
from collections import Counter, defaultdict
from pathlib import Path

import context_rules as context
import screen
import use_rules

HERE = Path(__file__).resolve().parent


class Context(unittest.TestCase):
    def test_each_loading_breakpoint(self):
        for group, (first, second, step) in context.BAYS.items():
            for required, threshold in enumerate((first,second,second+step,second+step*2),1):
                self.assertEqual(context.loading(group,1000*threshold-1),required-1)
                self.assertEqual(context.loading(group,1000*threshold),required)

    def test_r2_rounding(self):
        for n, answer in [(3,(3,1)),(10,(10,1)),(20,(20,2)),(21,(22,3)),(40,(41,4)),(41,(43,5))]:
            self.assertEqual(context.r2_bikes(n),answer)
        p=dict(units=5, code='111', count=1, gfa=10000, residential=True)
        parking,bikes = context.parking(p)
        self.assertEqual(parking['required'],'0 required')
        self.assertIn('written',parking['detail'])
        self.assertEqual(bikes['required'],'5 long + 1 short')
        self.assertEqual(len(list(context.parking(dict(p,count=2)))),1)

    def test_accessory_status(self):
        p=dict(area=1000,accessory=150,zone='C-1',acc_height=17,acc_gap=2)
        checks=list(context.accessories(p))
        self.assertEqual([x['status'] for x in checks],['review']*3)
        self.assertFalse(list(context.accessories(dict(p,zone='MXD'))))


class Snapshot(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        encoded=(HERE/'snapshot.js').read_text().split('"')[1]
        content=gzip.decompress(base64.b64decode(encoded,validate=True))
        cls.digest=hashlib.sha256(content).hexdigest()
        cls.data=json.loads(content)
        cls.audit=json.loads((HERE/'coverage.json').read_text())
        cls.lots={p['loc']:p for p in cls.data['lots']}

    @classmethod
    def tearDownClass(cls):
        del cls.lots, cls.data

    def rows(self,p):
        strings=self.data['strings']
        return [dict(zip(self.data['keys'],(strings[i] if i!=-1 else None for i in c))) for c in p['checks']]

    def test_snapshot_membership(self):
        self.assertEqual(self.digest,self.audit['sha256_payload'])
        with (HERE.parent/'data'/'cambridge-parcels-fy2027.csv').open() as f:
            ids={r['loc_id']:r['parcel_globalid'] for r in csv.DictReader(f)}
        self.assertEqual(len(ids),12920)
        self.assertEqual(len(self.data['lots']),len(ids))
        self.assertEqual(ids,{k:p['gid'] for k,p in self.lots.items()})
        self.assertEqual(self.audit['results'],Counter(p['result'] for p in self.lots.values()))
        self.assertEqual(self.audit['split'],sum(len(p['zones'])>1 for p in self.lots.values()))

    def test_all_outcomes_and_citations(self):
        counts=defaultdict(Counter)
        reasons=Counter()
        for p in self.lots.values():
            rows=self.rows(p)
            self.assertTrue(rows)
            for c in rows:
                self.assertTrue(c['detail'] and c['cite'] and 23<=c['page']<=621)
                self.assertIn(c['status'],('flag','pass','info','review'))
                self.assertTrue(not c['url'] or c['url'].startswith('https://'))
                counts[c['key']][c['status']]+=1
            flagged={c['key'] for c in rows if c['status']=='flag'}
            reasons.update(flagged)
            self.assertEqual(bool(flagged),p['result']=='flag',p['loc'])
            self.assertEqual('row_or_water' in p['flags'],p['result']=='outside')
            if p['crosses'] or len(p['zones'])!=1 or not p['count']:
                self.assertIn(p['result'],('outside','review'),p['loc'])
            if p['result']=='match':
                self.assertGreaterEqual(sum(c['status']=='pass' for c in rows),3)
                self.assertFalse(any(c['status']=='review' and c['key'] in screen.CORE for c in rows))
            if p['result']=='review':
                self.assertTrue(any(c['status']=='review' for c in rows))
        self.assertEqual(self.audit['unresolved_lots'],sum(bool(p['verify']) for p in self.lots.values()))
        for p in self.lots.values():
            if p['verify']:
                self.assertNotIn(p['result'],('match','outside'))
                self.assertTrue(set(p['verify']) <= {r['key'] for r in self.rows(p) if r['status']=='review'})
        self.assertEqual(counts,self.audit['checks'])
        self.assertEqual(reasons,self.audit['flagged_lots_by_reason'])

    def test_every_map_measurement_matches_its_card(self):
        for p in self.lots.values():
            if not p['gaps']:
                continue
            actual={c['key']:c['actual'] for c in self.rows(p)}
            for k,(x,y,a,b) in p['gaps'].items():
                text=p['displayYards'][k]
                self.assertEqual(text,actual[k],p['loc'])
                length=math.hypot(x-a,y-b)/10
                if text=='Under 1 ft':
                    self.assertLess(length,1.15)
                else:
                    self.assertLess(abs(float(text.removesuffix(' ft').replace(',',''))-length),.2,p['loc'])
        self.assertEqual(self.lots['F_767890_2960897']['displayYards']['side'],'2.9 ft')
        self.assertEqual(self.lots['F_764261_2961133']['displayYards']['front'],'1.9 ft')

    def test_regressions(self):
        def by_key(loc):
            return {r['key']:r for r in self.rows(self.lots[loc])}
        self.assertEqual(by_key('F_755629_2969907')['side']['required'],'Paired sides')
        self.assertEqual(by_key('F_755631_2969872')['side']['status'],'flag')
        self.assertEqual(by_key('F_762182_2958221')['front']['status'],'review')
        self.assertEqual(by_key('F_767688_2960762')['split']['status'],'review')
        self.assertEqual({r['key'] for r in self.rows(self.lots['F_761436_2955031'])
                          if r['status']=='flag'}, {'front','side','rear'})
        for p in self.lots.values():
            if p['address'] in {'41 Prentiss St','344 Walden St','750 Main St','1E Kendall Sq'}:
                self.assertEqual(p['result'],'review',p['loc'])

    def test_browser_use_lookup(self):
        for z,exceptions in self.data['useCases'].items():
            for key in self.data['names']:
                value,note=exceptions.get(key,[use_rules.table_status(z,key),-1])
                self.assertEqual(value,use_rules.use_status(z,key))
                self.assertEqual(self.data['strings'][note] if note>=0 else '',use_rules.table_notes(z,key) or '')
