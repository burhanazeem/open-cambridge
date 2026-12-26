# Walking Massachusetts Avenue

Open **Views → Mass Ave stops** to jump to any of 39 locations on a continuous 4.51-mile walk. The route follows 112 connected City street sections from Alewife Brook at the Arlington line to the Boston end of the Harvard Bridge. Start at the Arlington line and press Walk to travel toward Boston, or start at the bridge end to walk back. The existing walker handles both directions and the split through Harvard Square. You can still turn off the avenue.

See [Central Square to Harvard Square](CENTRAL-HARVARD.md) for the nine new camera stops, selectable street trees and how to find a live Route 1 bus.

**Views → Walk Mass Ave** opens Prospect Street facing City Hall in Autumn sun. Drag to look around. The Frank’s, station entrance, City Hall and MIT views start across from the subject. Walking brings you back to the regular street line. Click a building to compare its illustrated finish and source values. The cards for 42 buildings have links to 56 images or source documents.

- **Display → Simulated street life** shows or hides [moving people and vehicles](STREET-DETAILS.md).
- **Display → Mass Ave street details** switches off the whole treatment, including its height estimates. Other citywide finishes stay available.
- **Geometry** restores the source view, including the original fallback heights. The parcel inspector keeps the City values in both modes.
- **Central Square** in Views still opens the separate camera study, including the 1916 comparison. No current business or street fixture is evidence for the historical model.

![Earlier draft on the left and the new walk on the right at Frank’s, Porter, Harvard, Central and MIT](mass-ave-route.jpg)

*These are renders at the same coordinates, headings and light preset. The earlier draft is commit fb12a5b. The first pass also has a [morning comparison at Prospect](mass-ave-comparison.jpg).*

### Photo checks in the third pass

| View | What the comparison revealed |
| --- | --- |
| [Frank’s](http://127.0.0.1:8000/walk.html?light=autumn#massave=franks) | Both earlier renderers missed the [dark arched fascia](../evidence/records/avenue-2310-franks.json) and [Rice Street corner sign](../evidence/records/avenue-2310-corner.json). The new lettering follows the two profiles in the City mesh. |
| [Porter](http://127.0.0.1:8000/walk.html?light=autumn#massave=station), [Harvard](http://127.0.0.1:8000/walk.html?light=autumn#massave=church) and [Central](http://127.0.0.1:8000/walk.html?light=autumn#massave=centralstation) | Boston Drive caught the silhouette of Porter’s glass entrance and more station furniture. [Photographs and headhouse footprints](AVENUE-TRANSIT.md) guide the entrances, T roundels and railings. The plaza finishes and depth of the stair openings remain approximate. |
| [Harvard Square and Beech Street](AVENUE-HARVARD.md) | Boston Drive picked up the bank sign above the parapet, the green panels at 1270 and the glass returns near Beech Street. The drawings now use the photographed façades and individually checked wall planes. |
| [Central](AVENUE-REFERENCES.md) | The Prospect Street windows and City Hall tower in the previous Open Cambridge version were already close to their references. Boston Drive better separated the shops at 757 and 765. The drawings now put each café on its own opening. |
| [Building 7](http://127.0.0.1:8000/walk.html?light=autumn#massave=mit) and [W11](http://127.0.0.1:8000/walk.html?light=autumn#massave=w11) | Boston Drive gave the portico more depth and kept the street wall low across the avenue. At W11 both versions suggested brick. [The campus and aerial views](AVENUE-SOUTH.md) show pale walls and roof monitors. The earlier four-story frontage is gone. |

## Scope and sources

The three drawing schedules cover **199 individual building rows** in the December 23, 2026 snapshot. In a street-level sweep, 157 received lettering and 42 were drawn without names. The lettering spans multiple dates. A drawn shop name does not establish current occupancy. Other blocks use generic, address-independent materials on suitable walls.

| Area | What to inspect | Local link after starting the server |
| --- | --- | --- |
| [Arlington boundary](AVENUE-BROOK.md) | Approach, reservation canopy and painted medians | [Alewife Brook](http://127.0.0.1:8000/walk.html?light=autumn#massave=arlington) |
| [Harvard Square through North Cambridge](AVENUE-NORTH.md) | 83 studies including the Coop, Read Block, Straus Hall, Porter Exchange and Pemberton Farms | [Harvard Square](http://127.0.0.1:8000/walk.html?light=autumn#massave=harvard) |
| [Prospect and Central Square](AVENUE-REFERENCES.md) | 43 studies from about 424 to 765 Mass Ave. Permit and business names conflict at 567 and 605. The illustration uses the business sites. | [Prospect](http://127.0.0.1:8000/walk.html?light=autumn#massave=prospect) |
| [City Hall, Mid-Cambridge and MIT](AVENUE-SOUTH.md) | 73 studies on either side of the original Central area, including City Hall, the post office, Harvard Book Store and Building 7 | [City Hall](http://127.0.0.1:8000/walk.html?light=autumn#massave=cityhall) · [MIT](http://127.0.0.1:8000/walk.html?light=autumn#massave=mit) |
| [Harvard Bridge](AVENUE-BRIDGE.md) | Two sidewalks, lamps, cycle lanes, turn arrows, a Smoot reference and a distant Boston backdrop | [Midspan](http://127.0.0.1:8000/walk.html?light=autumn#massave=river) |

See the [street furniture](avenue-life.md), [shelter and sign](AVENUE-TRANSIT.md) and [pavement](AVENUE-PAINT.md) notes. The transit illustration pairs a 2018 roof inventory with a newer MBTA feed. The street layer uses municipal geometry from several surveys. Wear, light phases, room layouts, people, cable runs, vehicle placement and the skyline beyond the mapped city are approximations. The network ends at the city data limits. No navigation into Arlington or Boston is added.

### Comparison with Boston Drive

We compared autumn views at 26 positions, using the local grid converted to latitude and longitude, a heading corrected for grid convergence and a 66° vertical field of view. The two viewers retain their own eye heights, light settings and map registration. Compare [Prospect](https://acoh64.github.io/Boston-Drive/?time=15.4&season=fall#-2372.68,-1275.97,0.89117,0.89117,0.08726646,66), [MIT](https://acoh64.github.io/Boston-Drive/?time=15.4&season=fall#-1538.87,-556.51,-1.15546,-1.15546,0.36,66) and [midspan](https://acoh64.github.io/Boston-Drive/?time=15.4&season=fall#-1337.15,-46.35,-2.79479,-2.79479,0.08,66). These links open a separate public application that may change.

Fine paint, cloud definition, building-specific windows, overhead lines and street activity made the largest differences at street level. This pass carries the storefront and glazing treatment farther, restores small paint strokes, extends mapped trees into the distance and adapts the layered sky. The comparison still favors Boston Drive for animated activity, the Boston skyline across the Charles and the continuity of street detail on some blocks. Photographs, municipal records and aerials take precedence over the comparison. For example, the 2026 aerial and earlier street photography support white bus lettering over asphalt on the bridge.

### Where height is uncertain

Across the route, 52 illustrated heights fill gaps in the City mesh coverage. The [northern notes](AVENUE-NORTH.md) list 17 and the [southern notes](AVENUE-SOUTH.md) list 15. The 20 Central Square estimates are listed below. Some adjacent footprint records share the same high peak even where photographs show different rooflines. For example, the footprint peak of 193.6 ft at the Savings Bank Building conflicts with the photographed three-story front. The illustration uses the earlier [Central Square study](../journey/central/README.md) for that building and the Dowse building. The remaining values represent approximate bands for the low-rise street wall, chosen from the block views and storey rhythm. A parcel assessment can describe only part of a building. These are drawing dimensions in feet, with no survey precision.

| Frontage rows | Illustrated height in feet, in row order |
| --- | --- |
| 16877, 17034 | 37.73, 42.65 |
| 17025, 16856, 17481 | 26, 30, 42 |
| 17164, 14236, 17031, 17029 | 37, 36, 34, 39 |
| 17162, 16876, 16874, 17800, 16878 | 34, 28, 33, 36, 31 |
| 16885, 16884, 16883, 16882, 16881, 16880 | 41, 38, 38, 39, 37, 31 |

The source arrays and model tiles stay intact. Both row and City ID have to match before an override applies. A registered model takes precedence. Four buildings also occur in the older architectural pilot. Only one version is drawn at a time, with the pilot returning when Mass Ave detail is off. Recheck the schedule, photos, parcel overlaps and tests after changing snapshots. A later roof survey, sections or a reliable 3D match would be better evidence.

## Rendering and reuse

The walk loads the illustration near Massachusetts Avenue. It tests the extent of a wall against its triangles and the road direction before placing windows. Street trim, panels and signs share batches with per-building selection IDs. At greater distances, simple footprint walls fill in the skyline. The illustrated skyline and people are hidden in Rooftops. The reflection and shading model samples the local roof field, so the outline of a neighboring building can move across glass as you walk. Reflected window patterns and room layouts are procedural. Phones use smaller fields, shorter traces and fewer figures.

We adapted parts of [Boston Drive](https://github.com/acoh64/Boston-Drive/tree/29f2db1478470846ac07c582601fb9fd8493440e), copyright 2026 acoh64 and Boston Drive contributors, under the [MIT license](../viewer/BOSTON-DRIVE-LICENSE). The build includes the notice in the distributed walk bundle.

| Boston Drive source | Open Cambridge implementation |
| --- | --- |
| `glazing/interior.js`, `daylight/curtain.js`, `cityFinish.js` | [Interior projection, blinds and reflected blocks](../viewer/avenue-glass.mjs) using [locally drawn room artwork](../viewer/avenue-rooms.mjs) |
| `daylight/overhead.js` | [Roof field and sky exposure](../viewer/avenue-light.mjs) adapted to the local survey grid |
| `atmosphere.js` | [Autumn sun](../viewer/lighting.js) with two procedural cloud layers and directional shading |
| `streets/asphalt.js`, `surface/film.js` | [Pavement shading](../viewer/avenue-asphalt.mjs) using Cambridge centerlines |

Boston Drive’s shop schedule was a secondary visual reference. No game models, logos, audio, database exports or photos were imported. See the [upstream credits](https://github.com/acoh64/Boston-Drive/blob/29f2db1478470846ac07c582601fb9fd8493440e/NOTICE.md).

## Reproduce the checks

Follow the [snapshot build](../README.md#rebuild-the-snapshot), then run the following commands from the project root.

```sh
python3 street_build.py
node --test viewer/avenue*.test.mjs
python3 check_project.py --viewer
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the street](http://127.0.0.1:8000/walk.html?light=autumn#street=central) and [the same camera without the new details](http://127.0.0.1:8000/walk.html?light=autumn&avenue=0#street=central). Check the 675 building card, turn around toward Essex Street and compare Geometry, Daylight and After rain. Return to the same intersection after visiting another part of the city. The general building coverage CSVs describe the base facade generator. The optional avenue illustration has its own tests.
