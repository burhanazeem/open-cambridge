# Commercial roof details in illustrated Walk

For snapshot `cambridge-2026-12-23`, 2,002 rooftop survey features passed the plan and height checks on 374 eligible commercial footprints. These include 1,526 fan records, 17 generator records, 369 other rooftop structures and 90 solar outlines across eight roofs. Counts describe the fitted source records before Walk applies distance limits, mesh availability and custom building exclusions. A record can represent a bank of equipment. Individual fan disks and solar module counts are illustrative.

## Sources and limitations

Checked 2026-12-26. The City of Cambridge GIS [Rooftop Mechanicals](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_rooftopmechanicals) and [Rooftop Solar Panels](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_rooftopsolarpanels) dictionaries credit WSP. They describe a one-inch-to-40-foot basemap from the April 12 and April 22, 2018 flights. Both list a last modification of 06-09-2020 and [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1.0/). The two shapefiles contain 10,827 mechanical and 2,111 solar features citywide. Their outlines, mechanical types and `TOP_GL` values guide the illustration. The solar layer itself identifies the feature class even where the type field is blank.

[Walk's City 3D meshes](../walk/MESHES.md) supply the roof surfaces. See [model dates and credits](../walk/tiles/models.csv) by footprint row and building ID. Host and equipment dates can differ. Neither record establishes current installation or occupancy. Housings, vents, colors, mounts and solar subdivisions are interpretations. The illustration leaves the source layers and geometry view unchanged.

## Matching and display

[The commercial index](commercial.py) checks building IDs and parcel shares against [all overlaps](../data/building-parcel-overlaps.csv). The roof builder requires the whole survey polygon inside exactly one building with a matching index entry and a City mesh. It skips known construction years after 2018. A one-part polygon must fill at least 86% of its minimum oriented rectangle. The rectangle is quantized, inset and tested again against the outline. Overlapping placements are omitted. The entire rectangle must sit on the highest intersecting mesh triangles within 0.025 feet of a common level. This excludes sloping roofs, stepped edges and courtyards.

Walk expresses each plane relative to the building base. `TOP_GL` measures the surveyed highest point above local ground. Ground references and survey years vary. The builder skips differences below −2.5 feet or above 12 feet for mechanicals and 4 feet for solar. Differences below 0.65 feet receive a shallow 0.2-foot cap to avoid doubling a modeled structure. The remaining heights approximate the difference. Walk adds terrain height separately to every instance. Each batch uses at most two instanced meshes for all rectangular pieces and round fans. Where the waterfront model owns a separate roof, its fittings are batched separately.

[The fitted index](commercial-roofs.json) maps snapshot footprint row to `[building ID, Walk tile, features]`. An optional fourth entry lists zero-based indices of features that also fit the matching Memorial Drive study mesh. The builder checks coverage and level again on those triangles and permits a height difference below 0.012 feet. Each feature stores `[kind, source row, east, north, angle, length, width, support level, rise]`. Kind 0 denotes solar, 1 a fan, 2 a generator and 3 another structure. Source rows are one-based in the pinned shapefile for that layer. Coordinates are EPSG:2249 relative to 761000 east and 2963000 north in US survey feet. Distances use tenths of a foot except support level in hundredths. Angles use milliradians counterclockwise from east. Every rendered piece carries its footprint row in `userData.instances` and its source row in `userData.rooftopFeatures`, positive for mechanicals and negative for solar.

- **340 River St** uses building 681-5, row 4213, tile E-4. Parcel 128-72 accounts for 99.975% of the footprint and 128-30 for the remainder. Solar row 100 reports a 44.0-foot top above ground. It receives a shallow cap on the 45.19-foot model plane.
- **4 Canal Pk** uses building 468-4, row 5508, tile H-3, parcel 8-61. Mechanical row 3360 reports a fan at 85.9 feet above ground. Its model support is 85.82 feet.
- **55 Cambridge Parkway** uses building 552-6, row 15768. All nine fitted features sit on the 126.08-foot tier, clear of the lower terrace.

## Reproduction

Use Python 3.13 with the root [requirements](../requirements.txt) and Node 24 with the viewer dependencies. From the repository root, keep the unmodified downloads outside the worktree. The builder checks SHA-256 over the sorted DBF, PRJ, SHP and SHX contents of each ZIP and verifies tile hashes. Omit the roof builder's `--check` flag to regenerate the fitted JSON.

```sh
cache="$(mktemp -d)"
curl -fsSL https://gis.cambridgema.gov/download/shp/BASEMAP_RooftopMechanicals.shp.zip -o "$cache/RooftopMechanicals.zip"
curl -fsSL https://gis.cambridgema.gov/download/shp/BASEMAP_RooftopSolarPanels.shp.zip -o "$cache/RooftopSolarPanels.zip"
python3 viewer/commercial.py --check --audit "$cache/overlaps.json"
python3 viewer/commercial-roofs.py --sources "$cache" --check
node --test viewer/commercial-roofs.test.mjs
```
