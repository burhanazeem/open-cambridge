# Pavement at street level

Walk extends the ground finish from Mass Ave and Memorial Drive to neighborhood streets. Charles Circuit and the standalone Memorial Drive ride retain their corridor finishes. Walk’s Geometry mode keeps the original city surfaces. The work does not change building records, routes, traffic rules or collision geometry.

## Walk around Cambridge

In **Walk → Display**, use **Detailed street surfaces** for pavement and ramp details. The separate **STOP signs (approximate)** switch is off by default. Turn it on or add `?stops=1` to a Walk URL to see 297 estimated signs. Geometry and the design and utility overlays hide these signs regardless of that setting.

The following links reopen each camera in daylight. Antrim and Berkshire open with the signs enabled. Switch to **Geometry** to see the original city shapes or **Rooftops** to check how the corner fits the block.

| Street view | Look for |
| --- | --- |
| [Ash at Brattle](../walk.html?light=day#crossing=ash) | Brick running bond, a concrete return and a green bike crossing |
| [Hampshire at Prospect](../walk.html?light=day#crossing=prospect) | Curb slope, iron warning panel and crosswalk wear |
| [Antrim at Broadway](../walk.html?light=day&stops=1#crossing=antrim) | Two sidewalk materials, an open tree well and a STOP sign |
| [Cambridge Street](../walk.html?light=day#crossing=cambridge) | Bicycle outlines, yellow centerlines and SCHOOL lettering |
| [Hampshire at Norfolk](../walk.html?light=day#crossing=norfolk) | Short double dashes, green paint and covers |
| [Berkshire at Cambridge](../walk.html?light=day&stops=1#crossing=berkshire) | Northbound stop bar and sign orientation |
| [Central Square](../walk.html?light=day#crossing=central) | A ramp meeting the Mass Ave street details |

### Sidewalk material and planting beds

The [sidewalk extractor](sidewalks.py) reads the City of Cambridge [sidewalks](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_sidewalks) archive identified in the [manifest](street-sources.json). The layer was revised February 13, 2026. Basemap photography dates to April 2018. Neither date indicates construction or inspection of an individual sidewalk. References checked December 26, 2026.

The extractor repeats the base clipping and checks every coordinate and the order of all 5,796 pieces before writing [the supplement](sidewalks.json.gz). Each label stores the one-based source row, type and optional axis in hundred-thousandths of a radian from east. Concrete (1) covers 3,405 pieces, brick (2) covers 1,767 and bituminous pavement (3) covers 503. The 105 blank, 9 bridge and 7 OPWALK pieces keep the generic finish (0). Artificial tile cuts on straight runs share the same paving direction. Curved corners use local edge directions. The 12,498 TREE-WELL records give 12,499 pieces shown as soil. Actual planting, grates and current condition vary.

The [City's sidewalk guide](https://www.cambridgema.gov/cdd/transportation/gettingaroundcambridge/byfoot/walking/sidewalkmaterials), DPW [brick plan 2524.8](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/specifications/2014files/sidewalk_brick_plan.pdf), [granite curb section 2524.1](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/specifications/2014files/sidewalk_curbsection_granite_vertical.pdf) and [standard details, PDF page 55](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/specifications/2022standarddetails/cambridgestandarddetails_all.pdf#page=55) informed brick orientation, granite edges and five-foot concrete scoring. The City's 2026 aerials at [Antrim](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=763141,2960152,763341,2960352&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) and [Ash](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=757537,2962144,757737,2962344&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) show changes in paving near the corners. The photographs serve as references only. The viewer generates all textures locally.

### At crossings

- [Neighborhood paint](neighborhood-paint.md) restores 17,117 short bicycle and lettering strokes. The original centerlines and bike markings guide the yellow and green color estimates.
- [Ramp details](TACTILE.md) describe 3,246 fitted panels and the visual slope at the curb. Exact grades, casting type and accessibility are unknown.
- [STOP signs](APPROACH-SIGNS.md) document the 297 estimated posts, historical Schedule B entries, corresponding bars and signal exclusions. The viewer does not model all controls.

## What comes from the map

- Road edges, curbs, paths and most paint come from the [street layers](street-sources.json). See the [Mass Ave paint notes](AVENUE-PAINT.md), [MIT crossing references](AVENUE-SOUTH.md) and [river path notes](memorial-paths.md) for the existing supplements and their limits.
- The [cover extract](paving-covers.json) uses the Cambridge DPW [Manholes service, layer 13](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/13) as preserved in the [project grid](../grid/README.md). The [source ledger](../grid/sources.csv) records access on December 25, 2026 and lists no separate license for this service. The extract retains only east, north, source ID and a standalone drive flag. Coordinates use tenths of a US survey foot from 761000, 2963000 in EPSG 2249.
- The [offline extractor](paving-covers.py) keeps in-service manholes within 57 feet of the Mass Ave or Harvard Bridge centerlines or either driving alignment. The lid must fit at least 1.4 feet inside a roadway after excluding walks, footpaths and islands. Centers closer than 2.8 feet are reduced to the first source row. The result contains 549 centers. The standalone drive uses 44 of these that also meet its corridor and road mask. These are surface drawings and do not indicate the full inventory or underground connections.
- For neighborhood streets, the sidewalk supplement adds 6,585 in-service manhole centers from the same grid, excluding roads within 1.4 feet of the polygon edge, sidewalk, footpath, island, driveway or parking area. The 2.8-foot spacing check includes the existing 549 centers. These estimates can omit covers near tile seams.

## What is estimated

The size, ironwork and tread of each lid are drawn. Wheel tracks follow the nearby alignment. Repairs, chips, weather stains, leaf fragments, concrete joints, individual brick layouts, bevels and the width of the runoff band are illustrations. They do not describe pavement condition on any particular date. The wet and dry views use the same world coordinates for these marks.

Walk and Circuit display the Reid overpass and rotary on one flat plane. [The deck finish](../viewer/paving-reid.mjs) follows the inner road edge at street snapshot polygons 49 and 50, counting from zero. It covers the lawn gaps beside and between the carriageways and continues the approach stripes with estimated offsets and ten-foot dashes. Under the deck footprint it hides parts of lower-level curb lines 3770 and 5725 and paint ring 32062. These are display copies. Geometry retains the original lower-level features, and the standalone drive retains its separate graded road.

## Rebuild and inspect

With the project Python 3.13 environment, Shapely 2, Node 24 and viewer dependencies installed, run from the repository root.

```sh
python3 walk/paving-covers.py --check
python3 walk/sidewalks.py --check
python3 walk/neighborhood-paint.py --check
python3 walk/tactile.py --check
python3 walk/approach_signs.py --check
python3 -m unittest walk.test_approach_signs
node --test viewer/walk-paving.test.mjs viewer/neighborhood-paint.test.mjs viewer/tactile.test.mjs
node --test viewer/paving.test.mjs viewer/grain.test.mjs viewer/avenue-paint.test.mjs viewer/memorial-{course,paths}.test.mjs
```

Omit `--check` to regenerate each extract from the checked-in inputs. Rebuild Walk with `python3 street_build.py` after changing the extracts. The [surface tile](../viewer/paving-grain.mjs) is generated on first use and shared within each viewer. It occupies 1 MiB before mipmaps. Paint, curbs and covers reuse the ground batches.

After building and serving the viewer, compare [MIT](../walk.html#massave=mit) and [Prospect Street](../walk.html#massave=prospect) with Geometry. Check the Reid deck around station 12,150 feet on Charles Circuit. In the standalone drive, inspect the underpass around station 4,220 feet and the bike lane near station 3,585 feet. Stations refer to distances along the respective game courses.
