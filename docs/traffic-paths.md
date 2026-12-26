# Drawing the traffic paths

The [December 16 counts](traffic-counts.md) give 187 distinct entrance and exit pairs at 19 intersections. The 71 leg codes refer to arms of those junctions. A trip from `NW` to `SE` at Hampshire and Portland follows Hampshire Street, for example. The replay preserves the source codes and counts. The streets assigned to them, lane positions, turn shapes and individual vehicle motions are interpretations.

## Map fit

The [street layer inventory](../walk/street-sources.json) records City of Cambridge GIS sources retrieved December 23, 2026 under PDDL 1.0. The [compressed Walk geometry](../walk/streets.json.gz) uses tenths of a US survey foot east and north of (761000, 2963000) in EPSG:2249. The paths use feet from that same origin.

1. Match the [sensor name and coordinates](../walk/traffic/index.json) to street names and junction nodes in `TRANS_Centerlines`. Check bearings, one-way attributes and the reported movements. Where two junctions are offset, position the camera between the mouths used in the drawing.
2. Take sections across the road polygons along each arm. Fit inbound and outbound paths using mapped curbs, islands, crossing stripes and approach paint. Where the stop line is unclear, use the mouth of the intersection. The sidewalk views use mapped footways clear of nearby tree and light points.
3. Connect the sections with smooth cubic curves, using tighter or wider turns where the mapped pavement requires them. A separate bike path generally runs to the right of each motor path. Where street width varies, adjust the lateral offsets. These paths represent the movements in the counts, even on roads with several travel lanes.
4. Check each recorded vehicle class against the road, sidewalk and island polygons. Adjust the curves at tight turns and median ends. No part of this fitting changes a source row.

[Drawing guides](../viewer/traffic-survey.mjs) give each site center, curb camera, plan orientation and sections. A section stores distance along the leg bearing, then the lateral motor offsets for arriving and departing traffic. Positive offsets point right when looking outward from the junction. Optional bike offsets use the same convention. A final set of numbers adjusts individual turn controls. [Path sampling](../viewer/traffic-paths.mjs) converts signed distance in feet to an east/north point and unit heading. Zero is midway along the connector. [Central Square](../viewer/central-paths.mjs) retains its separate turn pockets, long vehicle paths and crossing convention.

## Reading the assignments

The numbers below locate junctions in the current `paths` array of Walk centerlines. They are snapshot node numbers, independent of the City's sensor IDs. Codes describe the direction **from the junction**, so an eastbound movement usually enters by W.

| Intersection | Walk nodes | Model assignment |
| --- | --- | --- |
| Binney and Fulkerson | 1615, 195 | N Fulkerson, NW and E Binney, W Galilei Way. The two junctions are about 82 feet apart. |
| Broadway and Third | 1756, 1824 | N Third, E and W Broadway, S the link toward Main. The two same-leg codes are drawn as turns back. |
| Cambridge and First | 220 | N North First, S First, E and W Cambridge. |
| Cambridge and Springfield | 2, 3, 758 | N Springfield, S Hampshire, E and W Cambridge. The westbound line bends around refuge islands. |
| Concord and Blanchard | 1033 | N and S Blanchard, E and W Concord. No separate code for Griswold. W to W turns back. |
| Fawcett and Concord | 1091 | N Fawcett, E and W Concord. |
| First and Binney | 341 | N and S First, E and W Binney. |
| First and Thorndike | 352 | N and S First, W Thorndike. Only inbound W appears. |
| Galileo Galilei Way and Broadway | 1616 | N and S Galilei Way, E and W Broadway. |
| Garden and Huron | 490 | N and S Huron, E and W Garden. No separate code for Sherman. A few motor entries from E conflict with the mapped one-way direction. |
| Garden and Massachusetts | 474, 1551 | W Garden, S Mass Ave. N arrivals use Mass Ave, N exits take Garden toward Peabody. This interpretation is uncertain, especially for S to N given the one-way streets. |
| Hampshire and Portland | 186 | NW and SE Hampshire, N Cardinal Medeiros, S Portland. |
| Homer and Mount Auburn | 1463 | N Homer, E and W Mount Auburn. The sensor coordinate is about 257 feet from the named junction, so the drawing uses the street intersection. |
| Massachusetts and Alewife Brook Parkway | 1009 | N and S Alewife Brook Parkway, E and W Mass Ave. |
| Massachusetts and Somerville | 1027, 1024 | N and S Mass Ave, E Somerville. W is tentatively drawn via Porter Road, which joins upstream of the median. The source does not identify this west arm by street name. |
| Massachusetts and Vassar | 362 | N and S Vassar, E and W Mass Ave. |
| Mount Auburn and Sparks | 1571 | N Sparks, E and W Mount Auburn. Only inbound N appears. |
| Prospect and Massachusetts | 782 | N Prospect, E and W Mass Ave. S arrives via the square at Magazine and leaves on Western. |
| Third and Cambridge | 369 | N and S Third, E and W Cambridge. |

The layers have different dates. For example, the City lists the pavement markings as last modified August 25, 2025 and the centerlines October 29, 2026. Current street rules, lane use and the instrument's own leg diagram would need separate verification. Counts cannot establish that a particular driver took a displayed route, that a turn is permitted, or that a full-size vehicle could make the maneuver.

## Checking a change

From the repository root with the viewer dependencies installed, run the geometry checks in Node 24.

```sh
node --test viewer/central-paths.test.mjs viewer/traffic-paths.test.mjs
CHECK_TRAFFIC_PATHS=1 node --test viewer/traffic-paths.test.mjs
```

The second command samples each recorded site, turn and class at half-foot intervals. It checks the four corners and two side midpoints of the rendered rectangle against the City street layers. The checks also cover active leg names, heading, distance traveled and sidewalk camera placement. They test sampled drawing geometry and do not measure real vehicle clearances or validate traffic operations.
