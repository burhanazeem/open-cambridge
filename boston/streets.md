# Boston streets from the drone

Launch over [the Harvard Bridge](../walk.html?quality=full&light=day#point=6007,-9528). Fly east across Back Bay, follow Boylston Street toward Copley Square and look down opposite the Boston Public Library. The finish line crosses the road between Exeter and Dartmouth. The memorials are on the north sidewalk, one before the line and one a block farther west. The illustrations show the permanent streetscape outside race day.

The drone can cross the Cambridge flight limit where the illustrated Boston terrain and roof index are loaded. The Boston land test retains a 300-foot margin along the outer map edges. Cambridge navigation, walking, driving, search, records and Geometry are unchanged. Paths in the drawing can include private drives and university grounds. They do not establish public access.

## Street sources

The references below were checked December 30, 2026. Coordinates use US survey feet east and north of (761000, 2963000) in EPSG:2249. The Commonwealth identifies MassGIS data as [public domain](https://www.mass.gov/info-details/massgis-frequently-asked-questions). Credit goes to MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts EOTSS.

| Source | What it supplies | Terms |
| --- | --- | --- |
| [MassGIS roads](https://www.mass.gov/info-details/massgis-data-massgis-massdot-roads) | The [state centerlines](https://services1.arcgis.com/hGdibHYSPO59RG1h/ArcGIS/rest/services/MassGIS_Roads_Hosted_Feature_Layer/FeatureServer/0) in Boston and Brookline. Dates vary by base segment | Public domain |
| City of Boston [Curbs](https://www.arcgis.com/home/item.html?id=35945c894a604bd49fca7a9f0e3f124a) | 2011 curb lines, Infrastructure OpenData layer 6 | [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/) |
| City of Boston [Sidewalk Centerline](https://www.arcgis.com/home/item.html?id=bbbf06c5327e476dacdcb3dc0c9b3ddb) | 2011 sidewalks, private walks and crossings, Infrastructure OpenData layer 5 | PDDL 1.0 |
| City of Boston [Open Space](https://www.arcgis.com/home/item.html?id=2868d370c55d4d458d4ae2224ef8cddd) and [Hydrography](https://www.arcgis.com/home/item.html?id=2b3c0fa13b1c468eb702a3645fcc6bcb) | Parks, plazas, ponds and canals. Survey dates vary | PDDL 1.0 |
| City of Boston [Street Address Management](https://www.arcgis.com/home/item.html?id=b6bffcace320448d96bb84eabb8a075f) | Boylston Street address points at 671 and 755, used to identify the two frontages | PDDL 1.0 |
| [MassGIS 2025 orthophotography](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery), [tile 19TCG285905](https://s3.dualstack.us-east-1.amazonaws.com/download.massgis.digital.mass.gov/images/coq2025_jp2/oq25_19TCG285905.zip) | Position of the two curb extensions, inlay centers, four lamp footings on each site and protected bike lane. The race paint appears incomplete in this view | Public domain. Measurements only |
| [MassGIS 2025 orthophotography](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery), [tile 19TCG240920](https://s3.dualstack.us-east-1.amazonaws.com/download.massgis.digital.mass.gov/images/coq2025_jp2/oq25_19TCG240920.zip) | Eliot Bridge approaches, riverside paths, service yard, turf and courts | Public domain. Measurements only |
| [USGS 3DEP, Central Eastern Massachusetts 2021](../docs/audit/bridges.md) | Existing bridge stations and deck profile, Boston terrain and high point returns | Public domain |

## From mapped lines to pavement

The baker combines route aliases by `BASESEG_ID` and keeps each side of a divided road separate. At 20, 50 and 80 percent along each suitable segment it measures the curb separation across the road. It uses the median of credible cuts, excluding large gaps and one-sided intersections. Where the curbs or classification are incomplete it estimates the width by road type. The two blocks of Boylston near the finish measure approximately 50 feet across.

The illustration contains about 4,500 road segments, 21,000 sidewalk and footpath segments and 2,400 marked crossings. Short paths, curb radii, colors, sidewalk widths and lane markings are simplified. The renderer leaves unmarked crossings unpainted. Some older paths may end at a newer structure. Interchanges appear in plan on the terrain, with the major tunnel stretches omitted. The hand-built river crossings keep their existing decks.

A 4,096 × 1,907 WebP carries the network and parkland into the distance. The drone draws nearby vectors on the same terrain through two world-aligned texture windows. One covers a 3,072-foot square and fades between 710 and 1,050 feet. Below 220 feet a second, 256-foot square sharpens paint near the camera to four samples per foot. Both textures have half the linear resolution on smaller screens. High uses the existing pavement grain and building contact shading. If the extra layer fails, the original terrain pass retains the street map.

## Eliot Bridge and Soldiers Field Road

Start at [Eliot Bridge](../walk.html?quality=full&light=day#point=-5460,-2168) and look northeast. The Boston end of the [measured deck](../walk/ELIOT-BRIDGE.md) sits several feet above the 200-foot terrain grid. The illustration subdivides the affected triangles and eases both lanes and sidewalks into the bank over 150 feet. The ramp meets the asphalt at 10.85 feet NAVD88 and the sidewalks at 11.40 feet. The drone samples the same raised triangles. The river path stays below the approach arch.

[Approach sections](eliot.py) use the state segment IDs with widths and lane counts checked against the 2025 flight. The grounds beyond the junction include a service yard, riverside pullout, open practice lawn, field hockey, two soccer pitches, football and eighteen tennis courts. The survey fixes the centers, orientation and approximate dimensions. Striping, field colors and access details are simplified. Seven treetop candidates fall on the pavement. Twenty-one more high returns in groups around the fields appear to be light standards, at about 40, 60 and 80 feet. The illustration suppresses the seven pavement candidates and shows the latter groups as masts with estimated lamp heads. It leaves the source data, mapped buildings and public access limits intact.

## Boylston Street

Street stations are measured east from the Exeter Street intersection using MassGIS segment 67088. The two sidewalk extensions center at roughly −427 and +187 feet, about 24 feet north of the street axis. The alignment of the paint gap in the 2025 bike lane puts the finish near +254 feet. These locations are estimates. The 2018 and 2023 views show oversized blue FINISH lettering on a yellow field beneath a smaller event name. The drawing uses this arrangement, with approximate colors and lettering and simplified unicorn profiles on the blue ends. It omits year-specific race numbers and sponsors. The illustration implies no affiliation or endorsement.

The eastern street views show a single angular granite marker with green metal bands and a sloping cap. The two western stones borrow the eastern shape and finish, including the estimated height. The compass inlay, brick paving and bronze lattice over blue glass also use the eastern views. The 2025 aerial survey locates the curve of each curb and the four lamp bases along its edge. Marker profiles, inlay dimensions, lamp heights and metalwork are illustrations. The paving follows the two laser-derived triangles within each ground grid cell. Lamps and stones contribute to the drone's obstruction height. The paving and finish paint leave that height alone.

The following openly licensed photographs informed the drawing. No image pixels ship in the model.

| Observation | Photographer and date | Terms |
| --- | --- | --- |
| [Finish stripe from the north sidewalk](https://commons.wikimedia.org/wiki/File:Boston_Marathon_Finish_line_%2841017489080%29.jpg) | MáVëRíC, June 15, 2018 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| [Paint and lettering, partial view](https://commons.wikimedia.org/wiki/File:2023_05_05_Boston_Marathon_Finish_Line,_BOston,_MA_%282%29_%2853101294999%29.jpg) | E's & D's Adventures in Life, May 5, 2023 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Eastern memorial [street view](https://commons.wikimedia.org/wiki/File:2023_05_05_Boston_Marathon_Survivor_Memorial,_Boston,_MA_%281%29_%2853101515430%29.jpg), [marker](https://commons.wikimedia.org/wiki/File:2023_05_05_Boston_Marathon_Survivor_Memorial,_Boston,_MA_%282%29_%2853101297154%29.jpg), [cap and metalwork](https://commons.wikimedia.org/wiki/File:2023_05_05_Boston_Marathon_Survivor_Memorial,_Boston,_MA_%284%29_%2853101103681%29.jpg) and [paving](https://commons.wikimedia.org/wiki/File:2023_05_05_Boston_Marathon_Survivor_Memorial,_Boston,_MA_%286%29_%2853101512735%29.jpg) | E's & D's Adventures in Life, May 5, 2023 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

## Rebuild

Use Python 3.13 with NumPy, SciPy, Shapely 2.1 and Pillow with WebP support. The street pass reads the checked-in Boston terrain, treetops and river. These commands leave the city records and the laser scan untouched.

```sh
python3 boston/fetch.py FOLDER --streets
python3 boston/streets.py FOLDER
python3 street_build.py
node --test viewer/boston-streets.test.mjs viewer/boston-eliot.test.mjs viewer/hand-drawn.test.mjs viewer/boston.test.mjs viewer/drone.test.mjs viewer/aerial-surface.test.mjs
```

The state and city layers are live. Keep a dated copy of the inputs for repeatable bakes. Review changed segments before refreshing the assets.
