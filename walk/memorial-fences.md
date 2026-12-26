# Memorial Drive boundary details

The race uses [City of Cambridge fences](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_fences) and [walls](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_walls). Both layers derive from WSP aerial mapping on April 12 and 22, 2018. Both City revision dates are April 15, 2020. See the [source dates and checksums](../data/source-dates.csv) for the December 23, 2026 snapshot. Geometry and metadata were checked December 25, 2026. The layers carry [Open Data Commons PDDL 1.0](https://opendatacommons.org/licenses/pddl/1.0/).

The [builder](memorial-fences.py) keeps selected lines within 175 feet of the drive, removes a buffer around the driving and [bike paths](memorial-paths.md), and cuts away streets, paths, parking, water, buildings and park fixtures. Remaining runs under five feet are omitted. This produces 206 fence runs, 3 guardrail runs, 82 hedges, 101 retaining wall runs and 86 other wall runs. A single municipal feature can yield several segments. These counts describe the rendering.

Rows in the [extract](memorial-fences.json) contain the kind (0 through 4 in the order above), width, one-based source row and a flat sequence of east and north pairs. Coordinates are tenths of a US survey foot from (761000, 2963000) in EPSG 2249. The source wall width is treated as feet, rounded to tenths, and constrained to 0.52–1.78 feet for the drawing. Iron pickets, stonework, clipped foliage, colors, heights, profiles, gaps and finishes are illustrative. No claim about present-day materials, access or safety follows from this layer.

After building the ground, path and park extracts, run these commands from the checkout using the project dependencies.

```sh
python3 walk/memorial-fences.py
node --test viewer/memorial-fences.test.mjs
```

The test samples the complete oriented boxes along the route, allowing for their width and for interpolation. Hide the group returned by [addFences](../viewer/memorial-fences.mjs) for a matched comparison. The original GIS layers, site information and driving controls are independent of the drawing.
