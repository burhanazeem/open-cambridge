# Pavement at street level

The illustrated Mass Ave and Memorial Drive views, Charles Circuit and standalone Memorial Drive ride share a ground finish. Walk’s Geometry mode keeps the original city surfaces. The work does not change building records, routes, traffic rules or collision geometry.

## What comes from the map

- Road edges, curbs, paths and most paint come from the [street layers](street-sources.json). See the [Mass Ave paint notes](AVENUE-PAINT.md), [MIT crossing references](AVENUE-SOUTH.md) and [river path notes](memorial-paths.md) for the existing supplements and their limits.
- The [cover extract](paving-covers.json) uses the Cambridge DPW [Manholes service, layer 13](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/13) as preserved in the [project grid](../grid/README.md). The [source ledger](../grid/sources.csv) records access on December 25, 2026 and lists no separate license for this service. The extract retains only east, north, source ID and a standalone drive flag. Coordinates use tenths of a US survey foot from 761000, 2963000 in EPSG 2249.
- The [offline extractor](paving-covers.py) keeps in-service manholes within 57 feet of the Mass Ave or Harvard Bridge centerlines or either driving alignment. The lid must fit at least 1.4 feet inside a roadway after excluding walks, footpaths and islands. Centers closer than 2.8 feet are reduced to the first source row. The result contains 549 centers. The standalone drive uses 44 of these that also meet its corridor and road mask. These are surface drawings and do not indicate the full inventory or underground connections.

## What is estimated

The size, ironwork and tread of each lid are drawn. Wheel tracks follow the nearby alignment. Repairs, chips, weather stains, leaf fragments, concrete joints, brick limits, bevels and the width of the runoff band are illustrations. They do not describe pavement condition on any particular date. The wet and dry views use the same world coordinates for these marks.

Walk and Circuit display the Reid overpass and rotary on one flat plane. [The deck finish](../viewer/paving-reid.mjs) follows the inner road edge at street snapshot polygons 49 and 50, counting from zero. It covers the lawn gaps beside and between the carriageways and continues the approach stripes with estimated offsets and ten-foot dashes. Under the deck footprint it hides parts of lower-level curb lines 3770 and 5725 and paint ring 32062. These are display copies. Geometry retains the original lower-level features, and the standalone drive retains its separate graded road.

## Rebuild and inspect

With the project Python 3.13 environment, Shapely 2, Node 24 and viewer dependencies installed, run from the repository root.

```sh
python3 walk/paving-covers.py --check
node --test viewer/paving.test.mjs viewer/grain.test.mjs viewer/avenue-paint.test.mjs viewer/memorial-{course,paths}.test.mjs
```

Omit `--check` to regenerate the extract from the checked-in inputs. The [surface tile](../viewer/paving-grain.mjs) is generated on first use and shared within each viewer. It occupies 1 MiB before mipmaps. Paint, curbs and covers reuse the ground batches.

After building and serving the viewer, compare [MIT](../walk.html#massave=mit) and [Prospect Street](../walk.html#massave=prospect) with Geometry. Check the Reid deck around station 12,150 feet on Charles Circuit. In the standalone drive, inspect the underpass around station 4,220 feet and the bike lane near station 3,585 feet. Stations refer to distances along the respective game courses.
