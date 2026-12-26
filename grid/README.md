# Cambridge street atlas

Select a square on the [map](index.html) or search a street. Outside Routes and Wires, Previous and Next traverse all 347 cells, west to east within each row, starting in the north. Choose a street in the cell before opening Walk to change the entry point. The City button fits the whole map.

- **Utilities** shows water, storm, sanitary and combined systems. Click a line or point to open its source. Retired features start hidden.
- **Streets** shows GIS outlines, pavement markings, accessibility, lighting, signs, trees and other fixtures. Zoom in to resolve the detail. A tree with an overhead wire attribute is evidence at a point only.
- **Routes** opens [traces from public plans](index.html#4,4~routes). The arrows jump between 211 mapped cells. Choose **3D routes** or **Below routes** and tap a line for the source drawing. **All** adds water, sewers and drainage. Dashed runs are proposed. Turn off **Include inferred burial** to hide records where burial was inferred. Choose [Conduits](index.html#4,8~routes~ducts) for identified duct runs. **Archive** isolates circa 1920 maps and 2013 bridge crossings with unknown elevations. See the [drawing methods](../layers/plan_routes/), [cell ledger](route-coverage.csv) and [CAD screening ledger](route-cad.csv).
- **Wires** opens [overhead surveys](index.html#-10,-1~wires). Choose **Walk 3D · Overhead wires**. The arrows visit 82 cells with documented spans. A further 148 cells have pole records only. Select a pole or wire in Street layers for the survey link. The Display menu controls the citywide layer during a normal illustrated walk.
- **Drawings** filters the City's [GeoIndex](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/31) by electric, communications, historic gas and water or sewer references. Codes and filenames belong to street segments. Check the source record if a municipal document link is unavailable.
- **Projects** links [DPW project segments](https://gisserver.cambridgema.gov/arcgis/rest/services/DPWAGOLLayers/MapServer/0) and nearby traffic plans. The library has 75 pages and 146 distinct PDF URLs. [Sheet limits and matching methods](../layers/grid-references/methods.md) distinguish intersection, partial-block and corridor references. Availability checks do not establish construction.
- **Walk 3D, X-ray and Below** enter the street scene. Drag to look, use WASD to move and click a feature to inspect it. Set street opacity and camera depth independently. Open Display → Street layers from a normal city street. The [River and Pleasant design](../examples/river-pleasant/) remains a separate local study.

## What the grid covers

Snapshot checked December 25, 2026. The [boundary](https://www.cambridgema.gov/gis/gisdatadictionary/boundary/boundary_cityboundary) encloses 18.4585 km² including water. The 256 m cells follow the scene grid. Count every positive-area intersection, including narrow pieces along the border. A named street provides an entry in 296 cells. Another 19 have off-street utility viewpoints. The other 32 are map-only. No records in a cell means that the listed sources supplied no match.

| In-boundary records or references | Cells | Records |
| --- | ---: | ---: |
| Mains, hydrant branches and blowoffs | 293 | 18,353 |
| Storm mains | 288 | 5,497 |
| Sanitary mains | 271 | 4,159 |
| Combined mains | 192 | 1,765 |
| Pavement markings | 308 | 91,030 |
| Installed 20 mph sign locations | 198 | 683 |
| Drawing index | 303 | 3,317 |
| Electrical references | 269 | 1,624 |
| Comcast references | 262 | 2,451 |
| Verizon references | 257 | 1,500 |
| Historic gas references | 118 | 943 |
| DPW project segments | 247 | 1,652 |

The [cell ledger](coverage.csv) contains display categories, drawing reference counts and walk availability. The [source audit](audit.csv) counts spatial matches per layer after duplicate overlays and exclusions. The [source catalogue](sources.csv) lists URLs, retrieval or source dates where known, checksums, counts and caveats. IDs are one-based shapefile rows or ArcGIS OBJECTIDs within the cited snapshot. Multiple records can describe one asset.

The three original compressed data files contain 333,051 source records, each stored once. A cell references each intersecting record once. Adding cell totals will double-count lines and outlines crossing the grid. A point on an internal grid edge is assigned to one cell. The terrain layers and alternative catch basin inventory are audited only. The DPW inventory supplies catch basins for display. Walk retains its own base geometry, tree and lamp rendering. The map carries additional detail including meter spaces, alternative statuses and stormwater practices.

The separate `routes.json.gz` file contains 3,820 plan traces from 77 distinct CAD members and 12 PDF pages. Five proposals are dashed. Telecom includes other named and unassigned carriers. Another 16 traces are in Archive only. The `overhead.json.gz` pack contains 1,689 GIS poles and 353 additional CAD pole symbols with 420 documented spans. One illustrative cable per span represents the survey line. Heights, sag, pole hardware and cable counts are unverified.

### Review a cell

- [The 194 original gaps](gap-review.csv) shows street names, candidate files, checks, newly added traces, archive records and overhead coverage. A zero is a limit of the evidence.
- [Record sources](trace-sources.csv) lists all plan and archive traces, wires and additional survey poles by ID. [Wire coverage](wire-coverage.csv) includes the [City pole inventory](https://www.cambridgema.gov/gis/gisdatadictionary/infra/infra_utilitypoles).
- [Drawing links](drawing-review.csv) distinguishes catalogue entries, ZIP listings, PDF text checks and individual sheet reviews. [Commission leads](hearing-leads.csv) are street references from petitions. None were used as route geometry.
- [Rebuild the additional layers](../layers/plan_routes/README.md) or inspect the [source matching and assumptions](../layers/plan_routes/wires.md).

## Accuracy and limits

The [Water Department](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/Water/MapServer/12) and [DPW](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/22) layers provide mapped horizontal geometry. Water includes 14,526 main records, 3,813 hydrant branches and 14 blowoffs. Service laterals, meters at premises and private service details are excluded. For the wet networks we retained 78,981 records after spatial clipping and filtering, including 3,040 retired records. The regional overlay repeats 627 gravity records. Another 360 footprints match across stormwater and structure inventories. Each of these pairs is represented once. Force mains with unreported status are labeled accordingly.

A gravity endpoint gets an estimated center depth only if an in-service manhole matches by unique facility ID, network and rounded position, and the inverts agree within 0.05 ft. Subtract the pipe invert and nominal radius from the manhole surface elevation. Reject sentinel or zero elevations, cover under 0.2 ft and center depths over 50 ft. Clipping discards endpoint estimates. This leaves 4,376 estimates across 3,246 records, with both ends supported on 1,130 records. A shared vertical datum is assumed. Walk interpolates between two supported ends and displays a single-ended estimate level. Other elevations are illustrative. Unverified water depth units and reference points preclude using those attributes for burial depth.

Walk uses a flat ground plane. Display depths in feet are 5 for water and fittings, 6 for access structures, 6.6 for storm drains, 8.5 for combined, 10 for sanitary and 12 for retired assets when no estimate exists. The camera initially sits 14 feet below grade in Below mode. Symbol dimensions, orientation, shafts, pipe collars, sign faces and lenses are illustrative. Small radii are exaggerated for legibility. Geometry does not prove connections. Do not use this model to locate utilities, plan excavation or assess accessibility compliance.

Check the [Eversource program](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/otherprojects/utilityreports/2025/61025_eversource.pdf#page=11), [Vicinity steam work](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/otherprojects/utilityreports/2025/61025_vicinity.pdf#page=9) and [street-specific drawings](../layers/grid-references/leads.json) for additional evidence. National transmission schematics and provider districts lack street-scale accuracy. Public records reviewed here did not establish a citywide distribution network for electricity, gas, fiber, cable or steam. Never convert a drawing index line into a pipe route. Check plan dates, stationing, alignments and installation status first.

## Rebuild and verify

Serve the repository root over HTTP. The map reads local JSON and gzip files using the browser's DecompressionStream. XY coordinates are local tenths of a US survey foot, east and north from 761000, 2963000 in EPSG:2249. The cell key is east index, south index. Surface outlines are simplified after spatial matching. Every data row has kind, source, ID, label, note, diameter in inches, start and end depth in feet, coordinate paths and optional references.

Use Python 3.13 with the project's requirements plus pyproj 3.8.0. From the repository root, choose a fresh input directory outside the checkout.

```sh
python3 -m layers.fetch_grid_streets ../inputs
python3 -m layers.fetch_grid_water ../inputs/city-wet
python3 -m layers.street_grid --work ../inputs --out ../review-grid
```

Compare the regenerated data to this directory before replacing it. The street fetcher checks pinned source hashes. The wet fetcher records exact query provenance and checks IDs and geometry. Live results may change, including dates of access. After a centerline update review the hand-checked [plan crosswalk](../layers/grid-references/extent-methods.json) against the new file. Keep the project catalogue and its [provenance](../layers/grid-references/provenance.json) together. See the repository rebuild instructions for Walk. Run `python3 check_project.py --viewer` and `node --check grid/atlas.js`.

Credit the City of Cambridge GIS, Public Works, Water Department and Traffic. Source terms vary. The [public map](https://www.cambridgema.gov/gis/interactivemaps/axisgis) and ArcGIS services provide public access. Separate redistribution terms for all service layers and plans have not been confirmed. Check before publishing derived datasets.
