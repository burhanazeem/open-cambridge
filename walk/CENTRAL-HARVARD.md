# Central Square to Harvard Square

Start [near the McDonough stores](../walk.html?light=day&buses=1#massave=diner). Open **Display → Live buses** for **Find Route 1** or **Nearest bus**. The first looks for a fresh Route 1 report and the second includes other routes. Either can move the camera beyond the current block. Click a vehicle to inspect the report. A loading message, retry message or empty result is possible. When the live layer is selected, Walk suppresses simulated road traffic.

## Transit at street level

Walk requests [MBTA vehicle reports](https://www.mbta.com/developers/v3-api) every 15 seconds for enabled layers. It omits positions older than two minutes. The travel between reports, lane offset, operating lights, driver silhouette, interior and finishes are illustrated. A bus can turn or leave the field of view after the camera moves. The route board prints a destination only where the recorded patterns agree for that direction. A stop name appears on the card when the reported stop ID matches the local list. Neither the next arrival nor the actual headsign is known.

The 40-foot body is a common illustration across bus routes. The split glass, white cap, belt stripe, running lights and front rack take cues from a [Route 1 bus on Mount Auburn Street in 2025](https://commons.wikimedia.org/wiki/File:MBTA_1_bus_on_Mount_Auburn_Street_Cambridge_December_2025.jpg). The renderer shares the bus mesh, using instanced numbers and reusable sign textures. Close detail gives way to the simpler profile and a route badge beyond 420 feet. The closest eligible report is selected by straight-line distance to the viewer, then snapped to the modeled street.

**Display → Live trains** uses the same [fleet record](../data/train-fleet.json) as the inspection cards. [Underground (X-ray)](../walk.html?light=day&trains=1&xray=1#massave=books) reveals the Red Line beneath Mass Ave at an estimated depth. Above ground, look for trains on the Longfellow crossing, at Lechmere and along the commuter lines. Green Line and commuter trains are visible elsewhere in the network.

- Near cars use the greater detail within 610 feet. Complete carriage lists select the number and order of Red and Green cars. Number ranges distinguish older Red equipment, the fluted Bombardier and the newer CRRC profile, and Green Line Types 7, 8 and 9. Unknown units use a representative silhouette. An unreported trailing car stays unnumbered.
- The two halves of a nearby Green Line car turn independently around a center truck. Both halves and the folding joint select the same car. Wire, rail heads, ties and guardrails follow the existing service line. The model does not establish track count, exact rail alignment, bridge construction or cable heights.
- The commuter consist is illustrative. Walk draws a locomotive leading six bilevel coaches without inferring actual push–pull orientation, car types or train length.

## Nine new camera stops

Use **Views → Mass Ave stops** to visit any of these views. Walking rejoins the same network. The named shop studies span several dates. Confirm current occupancy, interiors, opening widths and colors with more recent photographs before treating them as contemporary observations.

| Heading toward Harvard | Detail and evidence |
| --- | --- |
| [Cantab Lounge](../walk.html?light=day#massave=cantab) | Green panels, window notice, menu and selectable street trees. The [Central study](AVENUE-REFERENCES.md) explains the names. |
| [1369 Coffee House and Life Alive](../walk.html?light=day#massave=coffee) | Window displays, fanlights and contrasting brick and stone trim. |
| [Cambridge YMCA](../walk.html?light=day#massave=ymca) | [2017 south view](../evidence/records/avenue-820-ymca.json). Paired lights, stone caps, hanging marks and a three-bay entrance. |
| [902–912](../walk.html?light=day#massave=diner) | [Restored parapet](../evidence/records/avenue-mcdonough-parapet.json) and [two-sided liquor sign](../evidence/records/avenue-mcdonough-sign.json) from the Cambridge Historical Commission's 2023 preservation awards. |
| [928](../walk.html?light=day#massave=pammys) | Canopy, menu and restaurant glazing at Pammy’s. |
| [950](../walk.html?light=day#massave=dumpling) | Courtyard glazing follows the inset walls of City row 5235. The sign stays on the projecting wing. |
| [1007](../walk.html?light=day#massave=panels) | Grooves, paired corbels, and the dark squares shown in the [panel detail](../evidence/records/avenue-1007-panels.json). |
| [Arrow Street](../walk.html?light=day#massave=arrow) | Striped awning, display cases and tea shop along the Mass Ave face. |
| [Harvard Book Store](../walk.html?light=day#massave=books) | [2021 corner photograph](../evidence/records/avenue-1256-books.json). Jointed stone, book displays, two red decals and a hanging oval. |

Read the [southern study](AVENUE-SOUTH.md) for the original wall and business matches. The entrance layouts, displays, masonry details, window divisions and hardware are drawn approximations. Turn off **Mass Ave street details** or select **Geometry** to compare with the municipal data. No façade photo is used as a texture.

## Street trees

Click or tap a mapped street tree in the illustrated street view. The card uses the [Cambridge street-tree inventory](https://www.cambridgema.gov/GIS/gisdatadictionary/Environmental/ENVIRONMENTAL_StreetTrees) as recorded on November 30, 2026. It shows the common and scientific names, trunk diameter in inches and tree ID when available. At the Cantab stop, tree 15026 is a Callery pear, *Pyrus calleryana*, 7.3 inches. Trees may have changed since that export.

The supplement checks all 31,432 positions, diameters and source order against Walk. Nine crown forms cover 30,294 records using the short label or a recognized genus. The remaining 1,138 have a general silhouette and still retain their available names. Fan leaves, fine leaflets and needle sprays have separate atlas cells. Crown size, height, autumn color and branch structure are illustrative. Decorative plantings have no City record. A missing supplement leaves the ordinary greenery available without identification.

### Rebuilding

Use Python 3.13 with the repository requirements and Node 24. The compressed inventory is checked in. Only regenerate it from the exact City ZIP named in the grid source record. A newer ZIP requires refreshing the grid and street records together. After integrating other graphics changes, rebuild all derived bundles from the combined source.

```sh
python3.13 walk/tree_inventory.py /path/to/ENVIRONMENTAL_StreetTrees.shp.zip
python3.13 street_build.py
python3.13 check_project.py --viewer
```
