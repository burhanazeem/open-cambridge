# Pavement markings across Cambridge

The illustrated Walk adds 15,564 short bicycle strokes and 1,553 lettering strokes to the [street layer](../STREETS.md). These counts describe line parts, including individual dashes, wheel outlines and strokes of letters. The layer also identifies 662 pairs of stripes for a yellow finish and includes 26 small green bike lane areas at nine sample sites. Geometry mode retains the original snapshot. No markings change routes, traffic rules or municipal records.

## Recorded lines

The City of Cambridge [pavement markings dictionary](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_pavementmarkings) describes a photogrammetric basemap with April 12 and 22, 2018 flights. The layer revision is August 25, 2025. Dates for individual strokes are unknown. The [street manifest](street-sources.json) lists the original download, checksum, retrieval date, [PDDL terms](https://opendatacommons.org/licenses/pddl/1-0/) and separate versions of roads, sidewalks and centerlines. References checked December 26, 2026.

[The offline generator](neighborhood-paint.py) reads that same archive. It recovers PM-TEXT and PM-BIKE lines omitted by the base renderer, leaving out pieces under 0.1 foot and retaining bike parts shorter than eight feet. It simplifies at 0.055 foot, rounds to the same tenths of a US survey foot as the map, and checks the line against road polygons, excluding walks, footpaths, islands and the Harvard Bridge, Reid deck and Alewife Brook studies. Coincident strokes and lines already in the [Mass Ave study](AVENUE-PAINT.md) are skipped. When that study is off, the renderer can still use its existing stroke file.

The [supplement](neighborhood-paint.json.gz) groups strokes by 256-foot tile. Each tile gives east and north indices, bicycle rows and text rows. A row gives the one-based source row and a flat list of east and north coordinates from (761000, 2963000) in EPSG 2249. For example, rows 83359–83365 depict parts of a bicycle at Hampshire and Prospect. The [draw routine](../viewer/neighborhood-paint.mjs) uses an estimated 0.21-foot width for symbols and 0.34 foot for lettering and longer straight dashes. It places the strokes in the ground batch before terrain subdivision.

## Color interpretation

Cambridge supplies no paint color field. The 627 automatically selected PM-LANEMARKER pairs must be at least 15 feet long and on roads, with centerline samples within six feet of a mapped road axis. The shorter must be at least 92% as long as its partner. Samples along the inner 90% of both lines must stay 0.52 to 1.6 feet apart with median spacing at most 1.4 feet. Ambiguous partners are omitted. Each pair stores the source row, zero-based street polygon index and start point for each stripe. Only exact matches to the original computed outline qualify. The renderer colors the original triangles and leaves the two Hampshire and Prospect approach pairs to the [existing plan](../viewer/intersection.js).

The City's [2026 orthophoto service](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer) provides a visual comparison. The [Cambridge Street export](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=766132,2960959,766392,2961219&bboxSR=2249&imageSR=2249&size=520,520&format=jpg&f=image) shows yellow center paint and white SCHOOL lettering near source rows 34166–34167 and 78541. [Huron Avenue](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=752514,2963707,752774,2963967&bboxSR=2249&imageSR=2249&size=520,520&format=jpg&f=image) shows yellow along the middle near rows 39339–39340. These samples support an illustrative color choice. Other pairs may differ.

An additional 35 pairs use visual checks of the 2026 imagery. [Brattle Street west of Ash](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=757295,2962139,757625,2962469&bboxSR=2249&imageSR=2249&size=660,660&format=jpg&f=image) has yellow on rows 91664 and 91665, slightly outside the six-foot search. The remaining 34 are short double dashes through Hampshire at Norfolk, Columbia, Windsor, Bristol and Portland. The OBSERVED list in the generator gives each pair’s first row. The second immediately follows. At Windsor, row 89059 lacks a marking type, so its unpaired neighbor 89058 keeps the base color. To inspect the dashes, use 56-foot squares around the centers below, at 448 pixels per side, as in [the Norfolk detail](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=764896,2960456,764952,2960512&bboxSR=2249&imageSR=2249&size=448,448&format=jpg&f=image).

## Green patches

The GREEN table in the generator gives local centers, square export widths in feet and hand-fitted endpoints in pixels. All exports are 680 pixels square, north up. Each link opens the reference. The renderer uses straight strips clipped to the road mask and places these below the white markings. Extents, green tones and wear are estimates. No aerial imagery ships with the viewer.

| Place | East, north in local feet | Detail |
| --- | --- | --- |
| [Inman Square](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=763939,2961207,764279,2961547&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 3109, −1623 | Angled crossings and approach |
| [Hampshire and Norfolk](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=764754,2960314,765094,2960654&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 3924, −2516 | Green under the bike symbols and across side streets |
| [Hampshire and Columbia](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=765118,2959915,765458,2960255&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 4288, −2915 | Approach and faded crossing areas |
| [Hampshire and Windsor](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=765499,2959497,765839,2959837&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 4669, −3333 | Crossings by Windsor and Portsmouth |
| [Hampshire and Bristol](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=765767,2959203,766107,2959543&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 4937, −3627 | Small green spans between crosswalks |
| [Hampshire and Portland](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=766316,2958601,766656,2958941&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 5486, −4229 | Green on approach and through junction |
| [Brattle and Ash](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=757537,2962144,757737,2962344&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | −3363, −756 | Wide green strip across the junction |
| [Brookline and Allston](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=762220,2955667,762420,2955867&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 1320, −7233 | Visible portion between tree shadows |
| [Broadway and Third](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=768408,2957359,768608,2957559&bboxSR=2249&imageSR=2249&size=680,680&format=jpg&f=image) | 7508, −5541 | Southern green strip only. The other alignment differs from the GIS dashes. |

Street work since the survey can leave paint out of step with the current pavement, particularly bicycle buffers. The patches are examples and leave gaps. Use the City’s current plans and conditions for travel or design decisions.

## Reproduce

Run these checks from the repository root with the project Python requirements and Node 24. Omit `--check` to rebuild the supplement, then [rebuild Walk](../README.md#rebuild-the-snapshot).

```sh
python3 walk/neighborhood-paint.py --check
node --test viewer/neighborhood-paint.test.mjs viewer/avenue-paint.test.mjs viewer/paving.test.mjs
```
