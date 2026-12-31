# Architecture tour

Open [Walk](../walk.html), choose **Architecture tour** in the places menu and pick a view. Try the florist on Brattle Street, Simmons Hall, the Kendall/MIT canopy, the two sides of the Main Library and the Registry of Deeds. You can move around, look up, switch to a roof view or select a building to see its parcel and the illustration note.

**Square and campus façades** in Settings controls these drawings. **Geometry** bypasses all building illustration layers. The Charles Circuit uses some of these façades along the course. The 38 higher education drawings require terrain in Walk and stay off in Circuit. The standalone Memorial Drive ride keeps its own scenery.

A link such as `walk.html?light=day#district=sever` sets the position, direction and light. Append `~roof` or `~roof~geometry` to compare the same place from above. Use `walk.html?districts=0#district=sever` to isolate the new layer while retaining earlier illustrations. The terrain fix for the river path is independent. These public views are composed for the camera. A viewpoint or an illustrated door gives no indication of actual public access.

[Civic buildings](CIVIC.md) adds individual neighborhood drawings, including the [new school on Vassal Lane](../walk.html?light=day#district=tobin) and [City Hall Annex](../walk.html?light=day#district=annex). Their source notes and count are separate from the original district groups below.

## Garden Street and Huron Avenue

Follow Garden Street from [Christ Church](../walk.html?light=day#district=christ) past [First Church](../walk.html?light=day#district=first-church) and the [Sheraton Commander](../walk.html?light=day#district=commander) to [Longy](../walk.html?light=day#district=longy). On the other side of Cambridge Common, [Harvard-Epworth](../walk.html?light=day#district=epworth) faces Massachusetts Avenue.

On Huron Avenue, compare the arched doors at the [Taylor Square Firehouse](../walk.html?light=day#district=taylor-square) with the turreted house by [Downey Square](../walk.html?light=day#district=downey). For the monuments and paving, see the [Cambridge Common study](cambridge-common.md) and [The Hiker](concord-avenue.md).

## How the buildings were chosen

I used destinations, campus entrances, transfers between transit and walking, storefronts and visibility from riding routes as proxies for visits. This is a selection of places likely to be seen, without measured pedestrian counts. I started with Harvard, MIT, Kendall and Central. I then looked for remaining generic walls at libraries, fire stations, shopping streets and stations. Multiple wings sometimes share one city object. A row count is not an institution count.

| Group and references | Footprint rows | Matched City meshes | Footprint models |
| --- | ---: | ---: | ---: |
| [Harvard Square, Yard, Brattle, Radcliffe and Huron](DISTRICT-HARVARD.md) | 68 | 55 | 13 |
| [MIT, Vassar Street and University Park](DISTRICT-MIT.md) | 49 | 43 | 6 |
| [Kendall, Lechmere and Cambridge Crossing](DISTRICT-KENDALL.md) | 43 | 34 | 9 |
| [Central, Inman, Porter, Broadway, East Cambridge, Alewife and Fresh Pond](DISTRICT-SQUARES.md) | 76 | 60 | 16 |
| [Riverside Boat Club](DISTRICT-RIVERSIDE.md) | 1 | 1 | 0 |
| [Magazine Beach](magazine-beach.md) | 2 | 2 | 0 |
| [DeWolfe Boathouse](dewolfe-boathouse.md) | 1 | 1 | 0 |
| [Taylor Square Firehouse](taylor-square-firehouse.md) | 1 | 1 | 0 |
| [Sheraton Commander Hotel](sheraton-commander.md) | 1 | 1 | 0 |
| [Harvard-Epworth United Methodist Church](harvard-epworth.md) | 1 | 1 | 0 |
| [Longy School of Music and The Hiker](concord-avenue.md) | 1 | 1 | 0 |
| [Francis T. Downey MD Square](downey-square.md) | 1 | 1 | 0 |
| [Weld Boathouse](weld-boathouse.md) | 1 | 1 | 0 |
| [Cambridge Boat Club](cambridge-boat-club.md) | 1 | 1 | 0 |
| [Society of Saint John the Evangelist](society-of-st-john.md) | 1 | 1 | 0 |
| [Cambridge Skating Club](skating-club.md) | 1 | 1 | 0 |
| [Longfellow House](longfellow-house.md) | 1 | 1 | 0 |
| [Higher education](../viewer/higher-ed/SOURCES.md) | 38 | 34 | 4 |
| **Total** | **286** | **240** | **46** |

The 286 entries include **282 buildings and four overhead walkway rows**. The latter are 3444, 3452, 15504 and 15695. The existing parcel URL system gives building rows a direct link. For the four walkways, use the live selection card for the specific row. Each group has its own source notes. The most detailed places have purpose-built openings and profiles. Other blocks use a fitted kit with a building-specific schedule. These illustrations express proportions, color and material. They contain estimated details, interiors, signage, roof features and equipment. No photographs were turned into textures.

## Keeping the base intact

The source is the [December 23, 2026 snapshot](sites.dat), SHA-256 `12099d029356052c91af0eef8224fe8fa08248dc96ab2bf01aa84012201e0c5b`. See [model matches](tiles/models.csv) and the [parcel layer](../data/cambridge-parcels-fy2027.csv). Use the footprint row, ID and type together, with all the parcel links in the record. Dates are per source. A new assessment or tenant does not date a roof.

- [The registry](../viewer/districts.mjs) checks identity and claims eligible walls before the distant worker. A missing expected mesh falls back to the ordinary view. The coverage tests check existing Mass Ave, Harvard, Memorial, pilot, landmark and circuit work. Rows claimed by those drawings are outside the new schedules. The citywide coverage CSV measures the existing base pass and is unchanged.
- The [face fit](../viewer/district-frames.mjs) groups connected wall triangles. It uses the footprint to determine outside and, where a raised wing projects over the ground floor, a vote from three cross-sections. Distances are local US survey feet. Windows, masonry, signs and shaped trim retain the original picking row. The store and gallery scenes behind the glass are invented. Selected entrances include short paving connections and the surrounding walks include a small [sample of bicycle racks](DISTRICT-SQUARES.md#frontage-kit-and-cycle-parking).
- Forty footprint illustrations have explicit height or underside adjustments. These operate on local display copies only when the source height still matches. Roof accents can extend above a shell. The parcel card identifies the illustration. Structure, overlap weights, public records, navigable surfaces and comparisons of zoning entitlements remain separate. Decorative stairs, ramps and doors have no new collision geometry.
- The Riverside Boat Club porch is open. The display copy moves its outer river wall back to the measured house wall and omits the two short ends. The City solid, picking and navigation footprint stay closed.
- The Kendall station displays a canopy instead of a solid wall under its roof. The dated construction fence is omitted only with the matching canopy and fence path. Its navigation footprint remains solid. Two adjacent Carleton studies, 18211 and 18213, are reused from [the waterfront schedule](memorial-buildings.json) when both relevant settings are on. They do not count toward the new studies.
- The new wall and window batches follow the same level floor as their building. Upright supports extend down to the local pavement on hills. Ground surfaces are triangulated on the terrain grid, including the long path triangles by the boathouse. Bare-earth data can be coarse at bridges and retaining walls.

## Review and rebuild

Follow the [project setup](../README.md#rebuild-the-snapshot). From the repository root, rebuild the pages and run the offline suite.

```sh
python3 street_build.py
python3 memorial_build.py
node viewer/circuit-build.mjs
python3 check_project.py --viewer
```

For a browser audit, serve the checkout locally and make Playwright Core available to Node. With Chrome and the Playwright WebKit engine installed, the following exercise the public controls and center selection at all [79 stops](../viewer/district-stops.mjs).

```sh
node viewer/check-districts.cjs http://127.0.0.1:8000/
PHONE=1 node viewer/check-districts.cjs http://127.0.0.1:8000/
BROWSER=webkit node viewer/check-districts.cjs http://127.0.0.1:8000/
node viewer/check-street-detail.cjs http://127.0.0.1:8000/
```

Compare street and roof views on the same light and camera. Check both the illustrated and Geometry versions and the parcel card. These tests exercise placement, selection and switching. They cannot establish present-day occupancy, as-built dimensions or photographic accuracy.
