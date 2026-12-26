# Mass Ave pavement and street edges

Checked December 25, 2026. These are visual details for the illustrated walk. Streets, travel rules, curb geometry, bike routing and municipal records are unchanged. The scene combines multiple survey years. Do not use it for pavement dimensions, accessibility or determining current lane use.

## Painted lines

[Cambridge pavement markings](https://gis.cambridgema.gov/download/shp/TRAFFIC_PavementMarkings.shp.zip) supply the geometry. The [snapshot inventory](street-sources.json) and [street builder](../streets.py) pin the August 25, 2025 archive and CRS. The base viewer omits text and most bike strokes shorter than eight feet. [The supplement](avenue-paint.py) takes only features fully within 48 feet of Massachusetts Ave, leaving the Arlington approach and bridge to their own studies. It preserves the one-based source row for each part, simplifies to 0.055 feet and stores coordinates in tenths of a US survey foot relative to the same grid origin.

The supplement contains 3,240 bicycle strokes including wheels, heads and dashes, 182 pieces of road lettering and 33 lane lines with nearby parallel strokes. Counts describe line parts, not complete symbols. Warm paint is an interpretation for close pairs near the centerline. The source has no color field. Both stroke width and wear are illustrated. Underlying white paint can show through at a bend.

Rebuild with `python3 walk/avenue-paint.py --raw /path/to/city-archives` at the repository root. Add `--fetch` to retrieve a missing input. The [draw routine](../viewer/avenue-paint.mjs) puts these strokes into a single local batch.

## Color and separation

The color patches use the City's [2026 orthophoto service](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer). The drawing lists local centers and image points to allow visual rechecking. Each export spans 290 feet in both directions, north up, 580 pixels square, EPSG 2249. Add (761000, 2963000) to each center and subtract or add 145 feet per axis for the bounding box. No aerial image is shipped.

| Image center in local feet | Observation |
| --- | --- |
| [Prospect](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=763042,2958348,763332,2958638&bboxSR=2249&imageSR=2249&size=580,580&format=jpg&f=image) (2187, −4507) | Broken green strips through the intersection on either side of Mass Ave. |
| [Bay Street](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=761339,2959585,761629,2959875&bboxSR=2249&imageSR=2249&size=580,580&format=jpg&f=image) (484, −3270) | Green and blue curb strips, a striped buffer, white posts and paired yellow lines. |
| [Porter](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=758809,2966645,759099,2966935&bboxSR=2249&imageSR=2249&size=580,580&format=jpg&f=image) (−2046, 3790) | Green through the crossing and beside the station. |
| North Cambridge (−4430, 6431), Everett (−2143, 727) and Harvard Square (−1838, −1429) | Short green segments. The northern median near Woodbridge appears paved. |
| [MIT](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=765855,2956001,766145,2956291&bboxSR=2249&imageSR=2249&size=580,580&format=jpg&f=image) (5000, −6854) | Dull red inbound lane on either side of the crossing and a green strip opposite. |

The City's [Mid-Mass Ave project](https://www.cambridgema.gov/streetsandtransportation/projectsandprograms/midmassavesafetyimprovementproject) shows narrow white posts, diagonal buffer stripes and the double yellow line at 929. The [Porter Square project](https://www.cambridgema.gov/streetsandtransportation/projectsandprograms/portersquaresafetyimprovements) shows a white bicycle and arrow on a green field at Upland. The small runs of white posts estimate spacing and position. The green and blue areas have straight edges fitted visually to the images. They do not mark every protected lane. The [partial construction project](https://www.cambridgema.gov/departments/publicworks/cityprojects/2021/massave4massavepartialconstruction) is changing the corridor. No future design was substituted for photographed conditions.

The sixth and seventh streetscape views in the [City's North Mass Ave gallery](https://www.cambridgema.gov/cdd/economicopportunityanddevelopment/aboutcambridge/portersq/photogallery) help interpret paved medians and overhead lines. North of Porter, the illustration draws short spans between close, aligned utility poles in the existing inventory. The runs and sag are estimates. No electrical connections are recorded. A few narrow center islands get a tan cap where the generic land mask supplied grass. The individual tree records continue into the distance with less detailed crowns.
