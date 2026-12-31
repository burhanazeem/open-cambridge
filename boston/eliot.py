"""Small features near Eliot measured on MassGIS tile 19TCG240920.

The measurements are local feet in EPSG:2249. The pitch and court centers
and rotations come from the aerial survey. Field lines are simplified.
See boston/streets.md for dates, source links and limitations.
"""
from math import cos, pi, radians, sin


# MassGIS base segment, width and lanes. At the bridge the state lines
# converge at midfield. Separate the lanes out to the surveyed curbs at
# the Boston end of the deck. Start them under the deck past its footpath.
SECTIONS = {
    "5C51F282": (29, 2, [-5339, -2091, -5391, -2127, -5434, -2154]),
    "735D40C8": (32, 2, [-5417, -2181, -5374, -2155, -5323, -2125]),
    "8A5A9B62": (35, 3, None),
    "842EB052": (36, 3, None),
    "46B33380": (36, 3, None),
    "92000244": (19, 1, None),  # Slip lane to southbound Soldiers Field
    "113C7C5B": (18, 1, None),  # Short return between the carriageways
    "2A5B2E49": (24, 2, None),
    "E62D59E0": (24, 2, None),
    "86B7E645": (33, 3, None),
    "511E39BC": (35, 3, None),
}


def approach(attributes):
    """Keep updates confined to this junction in the December snapshot."""
    if attributes["ST_NAME_STD"] in ("ELIOT BRIDGE", "SOLDIERS FIELD ROAD"):
        return SECTIONS.get(attributes["BASESEG_ID"].strip("{}").upper()[:8])


def grounds():
    """Same drawing for the vector windows and distant ground map.
    A width of zero denotes a filled outline. No image samples are used.
    """
    rows = []

    def mark(ink, width, *points):
        rows.append([ink, width, *(round(v, 1) for xy in points for v in xy)])

    grass, path, yard = "#728651", "#aaa797", "#928d80"
    white, ochre = "#e3e3d5", "#bdac67"

    # Carry both clear walks over the small gap between the measured
    # parapets and the two older path centerlines at the ramp.
    mark("#cec5b1", 10, (-5403,-2111), (-5377,-2092), (-5369,-2078))
    mark("#cec5b1", 8, (-5365,-2173), (-5343,-2161), (-5321,-2157))
    mark("#d4b563", .9, (-5385,-2137), (-5346,-2111), (-5313,-2087))
    mark("#d4b563", .9, (-5381,-2143), (-5342,-2119), (-5308,-2099))

    # Riverside service yard, its two approaches and the wider river path.
    mark(yard, 0, (-5314,-1834), (-5144,-1752), (-5105,-1836),
         (-5251,-1924), (-5297,-1872))
    mark("#696a64", 0, (-5265,-1810), (-5149,-1755), (-5143,-1775), (-5254,-1831))
    mark(path, 21, (-5080,-1856), (-5108,-1783), (-5109,-1720), (-5086,-1686))
    mark(path, 20, (-5292,-1748), (-5296,-1785), (-5278,-1827), (-5241,-1838),
         (-5193,-1815), (-5120,-1773))
    mark(path, 14, (-5122,-1779), (-5133,-1735), (-5155,-1716))
    mark("#77736b", 3, (-5251,-1918), (-5106,-1834), (-5126,-1789))
    for i in range(11):
        x, y = -5261+i*9, -1810+i*4.3
        mark(white, .55, (x,y), (x+8,y-17))

    # The paved pullout on the river side of southbound Soldiers Field.
    mark(yard, 0, (-5047,-2615), (-4978,-2610), (-4966,-2693), (-4967,-2842),
         (-5033,-2843))
    mark("#605e58", 9, (-5001,-2625), (-4993,-2730), (-4989,-2824))
    for i in range(19):
        mark("#d5d3c9", .55, (-5025,-2640-i*10), (-5007,-2639-i*10))

    # Harvard's open practice ground and the shaped edge of the athletic
    # complex. Keep the sweep of unbuilt land between the road and pitches.
    mark(grass, 0, (-4861,-2522), (-4845,-2307), (-4781,-2174), (-4712,-2099),
         (-4624,-2040), (-4524,-2012), (-4421,-2016), (-4329,-2046),
         (-4248,-2103), (-4173,-2194), (-4128,-2320), (-4020,-2854),
         (-3969,-3017), (-4178,-3114), (-4260,-3335), (-4836,-3447))
    mark(yard, 24, (-4855,-2530), (-4840,-2326), (-4782,-2186), (-4726,-2116),
         (-4616,-2040), (-4513,-2024), (-4423,-2028), (-4320,-2068),
         (-4232,-2154), (-4168,-2264), (-4128,-2443), (-4036,-2816), (-3990,-3028))
    mark("#8d8d73", 28, (-4848,-2816), (-4830,-2441), (-4810,-2426), (-4756,-2422),
         (-4432,-2497), (-4394,-2340), (-4217,-2291))
    mark(path, 14, (-4803,-2810), (-4410,-2905), (-4364,-2850), (-4275,-3077),
         (-4253,-3198), (-4170,-3278), (-4100,-3333))
    mark(path, 23, (-4265,-3136), (-4224,-3107), (-3972,-3050), (-3974,-3084),
         (-4046,-3120), (-4170,-3241), (-4240,-3323), (-4387,-3461))
    mark(path, 14, (-4843,-3422), (-4695,-3443), (-4558,-3486), (-4451,-3551))
    mark(yard, 32, (-4490,-3517), (-4391,-3428), (-4336,-3395), (-4304,-3379))
    mark(yard, 19, (-4369,-2849), (-4359,-2770), (-4358,-2715), (-4107,-2646))

    # Rotated local frames for court groups and pitches. Positive y faces
    # the northern goal. Reuse the geometry across every level of detail.
    def frame(x, y, angle):
        u, v = cos(radians(angle)), sin(radians(angle))

        def draw(ink, width, *points):
            mark(ink, width, *((x+u*i-v*j, y+v*i+u*j) for i, j in points))
        return draw

    def rect(draw, color, width, a, b, w, h):
        draw(color, width, (a-w/2,b-h/2), (a+w/2,b-h/2), (a+w/2,b+h/2),
             (a-w/2,b+h/2), (a-w/2,b-h/2))

    def arc(draw, color, x, y, r, start, span):
        n = round(abs(span)*8)
        draw(color, .78, *((x+r*cos(start+t*span/n), y+r*sin(start+t*span/n))
                           for t in range(n+1)))

    # Field hockey, west of the two practice soccer fields.
    hockey = frame(-4676,-2623,-12.8)
    rect(hockey, "#293c42", 0, 0,0,202,322)
    rect(hockey, "#3a7154", 0, 0,0,180,300)
    rect(hockey, white, .92, 0,0,180,300)
    for y in (-75,0,75):
        hockey(white, .85, (-90,y), (90,y))
    for d in (-1,1):
        hockey(white, .85, (-6,d*102), (6,d*102))
        for side in (-1,1):
            arc(hockey, white, side*6, d*150, 48, -d*pi/2, side*d*pi/2)
        for j in range(17):
            a = j*pi/16
            rect(hockey, white, 0, 65*cos(a),d*(150-65*sin(a)),1.1,1.1)
    rect(hockey, "#cecac0", 0, -107,0,12,132)
    for x in (-112,-109,-106,-103):
        hockey("#908e83", .78, (x,-66), (x,66))

    for x,y,angle in [(-4466,-2679,-12.8), (-4250,-2505,14.8)]:
        pitch = frame(x,y,angle)
        rect(pitch, "#305d42", 0, 0,0,208,348)
        rect(pitch, ochre, .8, 0,0,180,328)
        pitch(ochre, .8, (-90,0), (90,0))
        arc(pitch, ochre, 0,0,30,0,2*pi)
        for d in (-1,1):
            for w,h in [(132,54),(60,18)]:
                rect(pitch, ochre, .8, 0,d*(164-h/2),w,h)
            arc(pitch, ochre, 0,d*128,30,-d*pi/2-.93,1.86)
            rect(pitch, white, 1.2, 0,d*164,24,7)

    football = frame(-4192,-2879,14.8)
    rect(football, "#527b5e", 0, 0,0,249,399)
    rect(football, white, 1, 0,0,224,374)
    for i in range(-5,6):
        y = i*30
        football(white, .84, (-112,y), (112,y))
        for x in (-79,-46,46,79):
            football(white, .87, (x,y-7), (x,y+7))
    for x in (-79,79):
        for y in range(-150,150,15):
            football(white, .72, (x,y), (x,y+7))
    # The block letter at midfield.
    h = [(-17,-13),(-2,-13),(-2,-8),(-6,-8),(-6,-3),(6,-3),(6,-8),(2,-8),
         (2,-13),(17,-13),(17,-8),(13,-8),(13,8),(17,8),(17,13),(2,13),
         (2,8),(6,8),(6,3),(-6,3),(-6,8),(-2,8),(-2,13),(-17,13),(-17,8),
         (-13,8),(-13,-8),(-17,-8),(-17,-13)]
    football(white, 2.5, *h)
    football("#9d383d", 0, *h)

    # Eighteen tennis courts in seven banks. The east courts are a
    # darker blue in the spring flight. The strip between them is seating.
    for x,y,count in [(-4702,-2957,3), (-4554,-2981,2), (-4424,-3010,2),
                      (-4731,-3101,3), (-4584,-3135,2), (-4441,-3155,3), (-4393,-3297,3)]:
        bank = frame(x,y,14.8)
        rect(bank, "#414d40", 0, 0,0,48*count+22,124)
        rect(bank, "#77886a", 0, 0,0,48*count+17,119)
        for i in range(count):
            shift = (i-(count-1)/2)*48
            rect(bank, "#406b91" if x>-4500 else "#5e8091", 0, shift,0,36,78)
            rect(bank, white, .68, shift,0,36,78)
            rect(bank, white, .57, shift,0,27,42)
            for side in (-13.5,13.5):
                bank(white, .57, (shift+side,-39), (shift+side,39))
            bank(white, .55, (shift,-21), (shift,21))
            bank("#313939", 1.1, (shift-21,0), (shift+21,0))
    seats = frame(-4414,-3228,14.8)
    rect(seats, "#cecac0", 0, 0,0,150,22)
    for y in range(-9,10,3):
        seats("#918d88", .72, (-75,y), (75,y))

    # Stop bars and the striped separators at the six-way junction.
    for a,b in [((-4911,-1941),(-4906,-1978)), ((-4837,-1988),(-4810,-1979)),
                ((-4799,-1890),(-4780,-1915))]:
        mark(white, 2, a, b)
    for x,y,u,v in [(-5262,-2114,1,.23),(-4827,-2199,.3,1),(-4855,-1926,1,.95)]:
        def tip(n, side=0):
            return x+u*n-v*side,y+v*n+u*side
        mark(white, 1.2, tip(43,7), tip(0), tip(43,-7))
        for n in (15,28,41):
            mark(white, 1.45, tip(n,n*.154), tip(n-5), tip(n,-n*.154))
    return rows
