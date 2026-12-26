# May & Lawn: one curb-extension trial
Follow-up to [Open Cambridge #49](https://github.com/burhanazeem/open-cambridge/issues/49#issuecomment-8074872724) and [the Berkshire engineering exchange](../berkshire-engineering/). Drag the western curb toward the May Street crossing and watch the **same** constructed west-Lawn → north-May maneuver on both maps. The example is standalone: no shared viewer, atlas, municipal layers, or observed records are modified. No network is needed to open the generated index. The City does not endorse this project.

**Actual feasibility of Cambridge apparatus or emergency access is Not assessed at every setting.** The screen studies a generic front-steer/single-rear-reference proxy (native Mutiny fire_apparatus preset: 42 ft overall, 8.5 ft width, 22 ft wheelbase, 10 ft front and rear overhangs, 40° assumed lock). The Cambridge Ladder 1 is [a tandem rear-steer vehicle](https://www.piercemfg.com/pierce/press-release/pierce-announces-delivery-of-pierce-ascendant-107-heavy-duty-aerial-ladder-to-city-of-cambridge-massachusetts-fire-department), not this proxy. Vehicle dimensions, swept path, parking, signs, roadway rules, surveyed geometry/elevation, dynamic obstructions, ADA and fire access are unassessed. Never interpret this as a physical clearance or permission to construct or drive.

## Evidence
- Cambridge upstream pin `ef28514968ad23bfdd4b6868c049de1576118192`, exact public source archive hashes embedded in map.json. City GIS [curbs](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_curbs), [roads](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_roads), centerline [sources](https://github.com/cambridgegis/cambridgegis_data/tree/main/Trans/Street_Centerlines), 2018 flyover-based map; roads archive modified Nov 4 2025, curbs Aug 5 2025, centerlines Oct 29 2026. PDDL 1.0; public source archives preserved, no new citywide raw dataset committed.
- Coordinates: NAD83 Massachusetts Mainland State Plane US survey ft, EPSG:2249; subtract node 778 origin (749680.6299999952 E, 2963004.3900000006 N), multiply exactly 1200/3937 for m. Vehicle dimensions use international feet, 0.3048 m. The split centerline nodes 777 and 778 are real, not a fictional square corner. Only horizontal geometry used. Source crop is ±120 US survey ft, all body poses fit within crop by >0.5m. Public map resolution isn't survey accuracy.
- Six [pavement marking](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_pavementmarkings) records 24527–24532 from dated City public [archive](https://gis.cambridgema.gov/download/shp/TRAFFIC_PavementMarkings.shp.zip), SHA256 `1d8e2f5962987eb4cf82a86327d2546eeb676d1dede4182897f02600c0fc00fe`, metadata Aug 25 2025, PDDL. Marking polygon centers establish one line, end-center span 6.122608 m; line intersections with mapped **paved region** boundaries establish 8.563451 m. That span is not a field-measured pedestrian walk length. The illustrative tapered extension starts at the western paved edge (record 205, ring 0 segment 31), with 4.8 m base span and 2.4 m leading plateau; it translates along the crossing direction. It is not the City's proposed curb design. Its measured effect is only on that same line.
- The [Corcoran Park revised plan vol.2 p45](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/ahoreview/10corcoranparkphase1/corcoranparkphase1_vol2_revised.pdf#page=45), City planning March 2026, shows a related template turning from west Lawn north onto May, 18.4 ft labelled existing **curb radius** and an unnamed 40 ft vehicle template; schematic tracks amid observed parking. This project did **not** extract that template trajectory or reproduce the diagram. PDF checked Dec 25 2026, SHA256 `e3376a0e50982a6e94cc4067268b66cb61db2dd6527f2e067ec9ca4ae09ed937`; referenced only, not redistributed.
- Native source: public [MutinyBIM 702b1396f7872d344e6f062bf861fd12c7ef4f55](https://github.com/permitzip/mutinybim/tree/702b1396f7872d344e6f062bf861fd12c7ef4f55). Exact six source blobs in mutiny-pins.json. Native Civil receives the same declared front-axle polyline, constructed using approximate road tangents and a 12 m front-axle fillet chosen by a small illustrative coarse search. The solver returns 277 station poses at requested 150 mm spacing. No route search during interactive edits, no native saved-model claims. Source curb line records read using actual Civil pack, optional construction trial line separate. Native conflict detection samples near 1 m and is not taken as continuous proof. Native pose arrays identical for all seven executed depths, raw peak steering 30.8°, unsaturated.
- Independent browser checker measures the full rectangular body to curb segments, paved boundaries, and proposed trapezoid; distinguishes contact by inclusive edge/containment tests. It validates pose geometry and source pin; it does not emulate Mutiny. All endpoints checked (277 poses). Declared replay linearly interpolates rear location and shortest heading angle. Any body point moves at most half the rear chord plus half the heading delta times maximal corner radius to the nearer endpoint during one interval. Thus the smaller endpoint separation minus this bound conservatively excludes contact when strictly positive; otherwise "Not proven" unless an actual sample intersection exists. This is a proof for the **declared interpolation only**, not the vehicle's true continuous kinematics. Sampled rectangles/axle center traces aren't physical tire envelopes.
- Independent Python sample oracle rechecks body sample intersections/distances without sharing JS geometry code. The source GIS crop-ring clipping agrees with uncut source membership at 1,620 deterministic test points (512 seeded locations and all 1,108 native body corners); map corners and edges checked separately before interpreting absence of contact. No complete inventory of real obstacles.
- SHA-256 fixture bytes checked on load (WebCrypto) before presenting results. The page is not signed; malicious whole-page modification or issuer authentication is outside scope. An internally cached baseline is used only by the immutable, fixture-checked page, not as an independent editable data authority.

## Results (one constructed path, no search for maximum)
| Trial depth | Same mapped paved span | Native raw sampled screen | Independent declared replay |
|---|---:|---|---|
| 0 m | 8.563 m | no reported curb | baseline 0.894 m sampled min; conservative 0.774 m |
| 2.0 m | 6.563 m | no reported curb | extension 0.290 m sampled min; conservative 0.194 m |
| 2.2 m | 6.363 m | not run | 0.091 m sampled min; between-pose bound unresolved |
| 2.5 m | 6.063 m | trial curb hit | first body contact at station 31.65 m |
| 3.0 m | 5.563 m | trial curb hit | first body contact at station 29.40 m |

The nearest existing mapped curb witness in the baseline is `curb:8527:0:2` at station 26.4 m. Contact at a depth means this constructed maneuver intersects the trial polygon; it does not mean another maneuver is impossible. The slider intentionally does not offer a "max safe depth".

## Reproduce
Use Python 3.13 and Node 24. Directly open index.html in an ordinary modern browser with WebCrypto, or serve the repository from localhost and navigate to /examples/may-lawn-curb/. The viewer contains no external script requests.
```sh
cd examples/may-lawn-curb
python3.13 extract.py
# optional archive re-extraction, download separately using exact source link and hash above
python3.13 extract-markings.py /path/to/TRAFFIC_PavementMarkings.shp.zip
python3.13 scenario.py
# Optional native producer; requires compatible public Mutiny checkout and existing dependencies.
export MUTINY_ROOT=/absolute/path/to/pinned-mutiny-checkout
node --import "$MUTINY_ROOT/node_modules/tsx/dist/loader.mjs" produce.mts
node --test test-checker.mjs
python3.13 independent-samples.py .
python3.13 make_demo.py
# Optional DOM controls with an existing jsdom library.
JSDOM_PATH="$MUTINY_ROOT/node_modules/jsdom" node test-viewer.cjs
```
Local checkout does not contain a working Chromium executable (wrapper target missing); DOM tests exercise the real offline page's startup, matched truck state, presets, unknown state, witness jump, reset, play/pause, and hash refusal. They do not establish actual rendering, keyboard, touch or phone behavior. A human reviewer should open the desktop/phone view and drag the handle before release.

Michael Annable / Mutiny community contributor; agent-assisted implementation and independent QA. City of Cambridge GIS PDDL, Open Cambridge MIT, Mutiny public Civil producer external to this read-only example. A human owns review and submission.
