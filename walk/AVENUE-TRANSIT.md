# Mass Ave bus shelters and stop signs

Checked 25 December 2026. The walk draws 22 shelter roofs and 38 surface stop signs. The two inventories have different dates. A shelter can stand without a nearby sign and vice versa. The scene is unsuitable for trip planning or assessing accessibility.

## Evidence

* [Cambridge GIS](https://www.cambridgema.gov/GIS/gisdatadictionary/Trans/TRANS_BusShelters) describes aerial mapping from April 2018. The [shelter shapefile](https://gis.cambridgema.gov/download/shp/TRANS_BusShelters.shp.zip) supplies the footprints, orientation and TOP_GL. We fit oriented rectangles to the roof polygons within 62 feet of the avenue centerline, allowing unnamed records but excluding other named streets. Rows 66 and 67 lack a positive height and use 8.6 feet. Old shelter identifiers cannot reliably join to contemporary boarding stops.
* [Bus routes](../data/bus-routes.json) preserves the [MBTA feed](https://cdn.mbta.com/MBTA_GTFS.zip) from 24 December 2026, Winter 2027 version D, covering 17 December 2026 to 3 April 2027. The sign numbers come from this snapshot. Only stops named for Massachusetts Ave within 65 feet of its axis qualify, including the numbered MIT stops 75 and 97. Underground Harvard platforms and stops on cross streets are excluded.
* Near Carl Barron Plaza and Prospect, [the Central Square project](../data/central-transit.json) makes the old layouts unreliable. We omit roofs 13, 20, 21 and 23 and stops 72 and 102 within 335 feet of local point (2250, −4600).
* [Porter in 2013](https://commons.wikimedia.org/wiki/File:Number_77_bus_at_Porter_station.JPG) by Pi.1415926535 informed the shallow curved roof and dark supports. The [MIT shelter design](https://www.lukez.com/projects/cambridge-bus-stop/) by Paul Lukez Architecture informed the steel canopy, glass screens and stone seating at the Broad Steps (row 4). Row 2 across the street uses a similar treatment by inference. [MBTA sign examples](https://www.acecma.org/wp-content/uploads/ACEC-TALC-MBTA-Better_Bus_Project_June_2025.pdf) informed the sign palette and lettering. The individual frames, benches, map diagrams and exact sign styles are illustrations. No reference photographs or map artwork are embedded.

## Placement and rebuilding

The builder searches the mapped sidewalk or island within 23 feet of the feed point and 3 feet of the road. It reserves a clear 0.8-foot radius at the sign and a 1.95-foot radius centered 2.9 feet behind it, accounting for building footprints, roads, shelters, trees, lights, street furniture and the walk's illustrated people. Stop 108 at Trowbridge lacks a qualifying position and is omitted. Actual sign locations and current curb conditions remain unverified.

Run from the repository root with Python 3, Shapely 2 and the repository's shapefile reader.

```sh
python3 walk/avenue-transit.py --fetch
node --test viewer/avenue-transit.test.mjs
```

Use `--raw DIRECTORY` instead of `--fetch` for a saved TRANS_BusShelters.shp.zip. The script checks the concatenated cpg, dbf, prj, shp and shx bytes against the pinned SHA-256. Review changed sources before replacing that digest. The JSON also records digests for the local route, site, street and street-life inputs.

Coordinates are US survey feet in EPSG:2249 relative to (761000, 2963000). Angles are radians from the east axis toward north. Roof fields are one-based shapefile row, east, north, angle, length, depth and source height. Sign fields are stop ID, east, north, angle and route IDs.
