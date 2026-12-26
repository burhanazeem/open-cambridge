# Use Cambridge in a game or simulation

[Download the Berkshire Street block](https://burhanazeem.github.io/open-cambridge/examples/berkshire/7_3.glb) and open it with a glTF 2.0 importer. The file has 126 named building volumes, roads, walks, driveways and paint. Its [companion JSON](https://burhanazeem.github.io/open-cambridge/examples/berkshire/7_3.json) includes all 128 mapped footprints, 97 parcel pieces grouped by ID, 179 street trees and 26 lights. Two footprints have unknown heights. The [index](https://burhanazeem.github.io/open-cambridge/examples/berkshire/index.json) gives the source dates, checksums and location.

**Try a hit test.** Aim down at the roof of `b6156`. In this simple scene it sits 12.466 m above level ground. The node's `source_row` points to footprint 6156. Its overlap list links to lot 37-48 at [112 Berkshire Street](https://burhanazeem.github.io/open-cambridge/baseline.html#lot=F_766939_2960510&row=6156&dates=1). The mapped 40.9 ft peak differs from the April 2010 roof model's 35 ft. The flag `peak_gap_5ft` travels with the building. A renderer can show the dated model while a game uses an inexpensive collision shape. Treat both as approximations.

## Export another place

From the repository root with Python 3.13, install the [pinned dependencies](../requirements.txt) in a virtual environment. The build reads the bundled files offline. Use a fresh output directory for each snapshot. The index lists the files in that build.

```sh
python3 -m pip install -r requirements.txt
python3 -m layers.scene --out /tmp/berkshire
python3 -m layers.scene --lot F_767721_2957281 --neighbors 1 --out /tmp/kendall
python3 -m layers.scene --all --out /tmp/cambridge
```

Pick a `loc_id` from the [parcel table](../data/cambridge-parcels-fy2027.csv). The first command after setup selects the 256 m cell containing the Berkshire parcel's label point. The second includes one ring of neighbors. Use neighbors when a site extends across a boundary. The full export covers the source extent including the fringe outside Cambridge.

## Stream nearby cells

The [tile helper](tiles.mjs) has no engine dependency. Its `nearby` function returns the tiles intersecting a window between two positions. The [Three.js adapter](../viewer/load-city.mjs) loads and places those files, shares pending requests, retains the previous set if a load fails and disposes of geometry and materials when a tile leaves the window. Here is a minimal use inside a Three.js scene with lights and a renderer. Serve the files together over HTTP. Use the directory containing the exported index as `city/`.

```js
import { loadCity } from "./viewer/load-city.mjs";

const city = await loadCity(scene, new URL("./city/index.json", location.href));
const here = [1792, 30, 768]; // city metres over the sample tile
const ahead = [1892, 30, 768];
await city.update(here, 125, ahead);
// Update the window as the camera moves. On teardown call city.clear().
```

A single GLB is centered locally. For multiple files add each tile's `offset_m` once. The adapter already does this. Cells are spaced 256 m apart. Each whole building belongs to the cell containing its footprint centroid. This leaves overhangs and avoids duplicate hits. A standalone cell can have buildings projecting past its edges or missing neighbors. Parcel and street surfaces are clipped to the cell. Merge parcel fragments by their global ID.

Use `bounds_m` in the index to find candidate tiles. The horizontal bounds cover the GLB meshes and any JSON outlines without a solid, including those that cross a cell edge. The vertical bounds describe the GLB alone. For a footprint query, read the candidates’ JSON files and test the point against `parts` in tile-local coordinates. A tile can match the search even when its GLB has nothing at that point.

## Rendering and editing

For a moving camera, turn on static batching. Three.js [merges geometry](https://threejs.org/docs/pages/module-BufferGeometryUtils.html) within each tile by shared material. For a click or collision query, pass the actual ray hit to `buildingAt`. It uses the hit triangle to find the original footprint record in either mode. Surface hits return null.

```js
import { loadCity, buildingAt } from "./viewer/load-city.mjs";

const city = await loadCity(scene, new URL("./city/index.json", location.href),
  { batchBuildings: true });
await city.update([1792, 30, 768], 125);
scene.updateMatrixWorld(true);
// After setting a Three.js Raycaster from the camera and pointer
const [hit] = raycaster.intersectObject(scene, true);
const record = buildingAt(hit);
if (record) console.log(record.source_row, record.overlaps, record.review_flags);
```

The Berkshire sample used 133 draw calls with individual objects and 9 with batching in one overhead WebGL test. Both views drew 7,516 triangles and matched across all 720 × 600 pixels. Draw calls measure submissions to the renderer. Actual frame time depends on the device, view and lighting. The option affects the external loader only. It leaves the GLBs and the illustrated walk unchanged.

For an editor that needs to hide or move one building, keep the default individual meshes. [Blender's glTF importer](https://github.com/KhronosGroup/glTF-Blender-IO) can also be used to author details offline. Import the tile as a scale and position reference. Export a new detail separately, keep the tile offset, footprint row and source digest alongside it, and include the observation date and asset license. Check its alignment and cost in the browser. Keep the original collision volume and geographic records independent of art changes.

## Read the data

- **Position.** The shared origin is 761000 ft east and 2963000 ft north in EPSG:2249. One US survey foot is 1200/3937 m. X points east, Y up, Z south. Use `cityPoint` and `gridPoint` for conversion. Y measures height above the display plane. These exports do not use the [terrain layer](../data/terrain.json), which gives ground elevation in NAVD88 feet.
- **Identity.** Pin the index and check its hashes. Pair the footprint snapshot with `source_row`. City building IDs can repeat. Pair the parcel snapshot with `parcel_globalid`. Each `overlaps` entry gives the parcel ID and the percentage of footprint area. Keep all positive intersections, even if a tiny share displays as zero. Ownership and zoning lot status require independent evidence.
- **Collision.** For each building, `parts` holds polygons in tile-local [x,z] metres. Each polygon starts with the exterior ring, then holes. Close each ring implicitly. A non-null `mesh` links to a closed ground-to-peak prism and its metadata in glTF node extras. Use its triangles or decompose the footprint for physics. A convex hull can fill a courtyard. The application chooses collision groups, clearance and response. Missing heights, overhead walks and special structures remain outlines. A missing solid gives no assurance of open space.
- **Streets.** The ground is flat in this export. Colour and small drawing offsets separate surfaces. Tree and light points have no observed dimensions in this export. Add seasonal foliage, weather, roof detail, vehicles, gameplay and player state separately. Save changes as overlays against a particular index. Keep the source records intact.
- **Coverage.** The December 23, 2026 build contains 386 cells, 12,920 parcel IDs, 18,234 footprint rows, 17,943 solids and 22,904 parcel links. Dates differ by layer. The [source register](../data/source-dates.csv) distinguishes revision dates from observations. The [detailed roof collection](../walk/MESHES.md) has its own credits and dates. The exported GLBs use only the city’s 2D layers and mapped peaks.

## Check a release

```sh
npm ci --prefix viewer --ignore-scripts
node --test viewer/scene.test.mjs
node viewer/check-city.mjs /tmp/cambridge
```

The tests cast a ray at a real parcel, query the sample’s two footprints without solids, cross a seam, simulate a failed load, and check resource release. The full check verifies the input and output hashes, footprint rows, heights, ring counts, parcel links and overlap shares. It checks that the indexed bounds include every GLB mesh and every outline without a solid. It then moves a camera window 6.2 km east in 50 m steps. On this release it loads 51 distinct tiles with at most nine mounted at once. This tests loading and identity. It does not measure frame rate or model a safe flight path.

Source geometry comes from the City of Cambridge, Massachusetts. Preserve the dates and source links in the index. See [parcels](../PARCELS.md), [footprints](../buildings.md), [streets](../STREETS.md) and the [project code license](../LICENSE).
