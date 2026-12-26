"""Article 6 schedule for single, new uses. The use key refers to §4.30.

Never join printed row numbers alone. The two schedules use different numbering
for schools, research, municipal services and some utilities. A missing parking
cap or a blank bicycle cell is an unknown. The table supplies no entitlement.
"""
from context_rules import BAYS, PARK_GROUPS

# First field gives vehicle parking denominators (ft²) in the three grouped
# district columns of §6.36. A dash marks "No max" in the grouped columns.
# ? means check the row or permit. A zero within a rate tuple is also unknown.
CAPS = {
    'college': (300,500,1200), 'research': (300,400,670),
    'medical': (150,200,330), 'professional': (250,350,600),
    'general': (400,400,500), 'bank': (200,300,530),
    'technical': (525,525,670), 'grocery': (500,700,1200),
    'store': (250,500,600), 'food': (200,400,600), 'outdoor': (170,230,400),
}

# Page, maximum, loading category, long-term and short-term bicycle categories,
# then use keys. Separate applications of the two schedules use the same data.
ROWS = [
    (132,'-','-','R1','R1','4.31.a'),
    (132,'-','-','R2','R2','4.31.b 4.31.d 4.31.g'),
    (132,'-','-','R3','R3','4.31.e'),
    (132,'-','E','R4','?','4.31.i'),
    (132,'?','-','R2','R2','4.31.j'),
    (132,'-','-','R5','R5','4.31.1.a'),
    (132,'-','E','R5','R5','4.31.1.b'),
    (132,'-','-','N5','N3','4.32.a'),
    (132,'?','-','P','P','4.32.b'),
    (132,'?','A','N5','N5','4.32.c 4.32.d'),
    (132,'-','A','N5','N5','4.32.e'),
    (132,'-','D','N1','N5','4.32.f'),
    (133,'-','A','N5','N5','4.32.g.1 4.32.g.2 4.32.l'),
    (133,'-','F','N5','N3','4.33.a.1 4.33.a.4 4.33.a.5'),
    (133,'-','-','R1','R1','4.33.a.2'),
    (133,'-','-','R4','R4','4.33.a.3'),
    (133,'-','F','E1','E1','4.33.b.2 4.33.b.3 4.33.b.4'),
    (133,'-','F','E2','E3','college-event'),
    (133,'college','F','E2','E2','college-lab'),
    (133,'-','E','E2','E3','college-food'),
    (134,'college','F','E2','E2','college-other'),
    (134,'-','F','E1','E1','4.33.b.6'),
    (134,'-','E','R4','R4','4.33.b.7'),
    (134,'research','F','N2','N5','research'),
    (134,'-','F','N5','N3','private-study'),
    (134,'-','E','N3','N4','4.33.d.1 4.33.d.2 4.33.d.3'),
    (134,'-','E','N3','N3','4.33.d.4 4.33.d.5 4.33.d.6 4.33.d.7'),
    (134,'-','F','N5','N3','4.33.e.1 4.33.e.2'),
    (135,'research','F','N1','N3','4.33.f.1'),
    (135,'-','-','N3','N5','4.33.f.2'),
    (135,'-','F','N5','N3','4.33.f.3 4.33.f.6 4.33.h.1 4.33.h.2'),
    (135,'-','A','N1','N3','4.33.f.4'),
    (135,'-','-','N5','N3','4.33.f.5'),
    (135,'?','-','N3','N5','4.33.g'),
    (135,'-','-','N5','N5','4.33.h.3'),
    (135,'?','F','?','?','4.33.h.4'),
    (135,'medical','F','N1','N5','4.34.a'),
    (135,'professional','F','N1','N5','4.34.b 4.34.c'),
    (135,'general','F','N1','N5','4.34.d'),
    (135,'bank','F','N1','N3','bank-ground'),
    (135,'research','F','N1','N5','bank-upper'),
    (136,'technical','F','N2','N5','4.34.f'),
    (136,'grocery','B','N4','N1','4.35.a-1 4.35.a-3'),
    (136,'store','B','N4','N2','4.35.a-2 4.35.other'),
    (136,'?','A','N5','N5','4.35.b'),
    (136,'grocery','D','N4','N2','4.35.c'),
    (136,'food','C','N3','N1','4.35.f-1 4.35.f-2 4.35.f-3 4.35.f-4 4.35.f-5 4.35.g'),
    (136,'food','F','N5','N1','4.35.h'),
    (136,'food','F','N4','N1','4.35.i-1 4.35.i-2'),
    (136,'-','F','N4','N2','4.35.j'),
    (136,'medical','F','N3','N3','4.35.l'),
    (136,'grocery','C','N5','N5','4.35.m'),
    (137,'food','C','N3','N1','4.35.o'),
    (137,'-','-','N1','N5','4.35.q-1 4.35.q-2'),
    (137,'grocery','B','N4','N1','4.35.r'),
    (137,'grocery','B','N4','N2','4.35.s'),
    (137,'outdoor','D','N4','N2','4.36.a 4.36.other'),
    (137,'?','C','N3','N1','4.36.b'),
    (137,'?','D','N1','N5','4.36.c'),
    (137,'?','-','N4','N1','4.36.d 4.36.e'),
    (137,'-','C','N5','N5','4.36.f'),
    (137,'-','D','N5','N5','4.36.g'),
    (137,'?','D','N5','N5','4.36.h'),
    (137,'-','-','-','-','4.36.j'),
    (137,'-','A','N5','N5','4.37.a 4.37.b.1'),
    (138,'-','A','N5','N5',' '.join('4.37.b.'+str(i) for i in range(2,16))),
    (138,'-','A','N5','N5','4.37.c 4.37.d 4.37.e 4.37.f 4.37.g 4.37.h'),
    (139,'-','A','N5','N5','4.37.i 4.37.j 4.37.k 4.37.l 4.37.m 4.37.n 4.37.o'),
    (139,'?','A','N5','N5','4.38.a 4.38.b 4.38.d'),
    (139,'-','A','N5','N5','4.38.c 4.38.e'),
    (140,'-','-','N5','N5','4.38.f 4.38.g'),
]
OPTIONS = {
    '4.33.b.5': {'college-event':'Event or athletic facility open to public', 'college-lab':'Controlled research facility',
                 'college-food':'Campus dining', 'college-other':'Offices, teaching or libraries',
                 '4.33.b.7':'Group residence'},
    '4.33.c': {'research':'Laboratory or other research', 'private-study':'Private library or study center'},
    '4.34.e': {'bank-ground':'Ground floor only', 'bank-upper':'Upper floor only'},
}
OPTIONS['4.33.b.1'] = {'4.33.b.2':'Preschool through secondary or vocational', **OPTIONS['4.33.b.5']}

# Hundredths of a bicycle space per 1,000 ft² (§6.107.2 and §6.107.3).
RATES = {'N1': (30,100), 'N2': (22,60), 'N3': (20,50), 'N4': (10,10),
         'N5': (8,6), 'E2': (20,40), 'E3': (None,100)}


def schedule():
    rows = {}
    for page,cap,bay,long,short,keys in ROWS:
        for key in keys.split():
            assert key not in rows
            rows[key] = (page,CAPS.get(cap,cap),bay,long,short)
    return dict(rows=rows, options=OPTIONS, rates=RATES, bays=BAYS,
                columns={z:i for i,group in enumerate(PARK_GROUPS) for z in sorted(group)})
