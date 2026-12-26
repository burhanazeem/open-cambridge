# Buildings along Memorial Drive

This is a shared illustration layer for Memorial Drive and Walk. It uses the same local coordinates, source rows and building IDs as the [Walk snapshot](sites.dat). The [renderer](../viewer/memorial-buildings.mjs) draws the building cache in 128 spatial blocks with a shared material. The original footprint, parcel, model, inspection and survey records stay separate.

## Coverage and limits

The [generator](memorial-buildings.py) selects municipal footprints within 1,200 US survey feet of the [westbound centerline](memorial-route.json). The [audit](memorial-buildings-audit.py) checks all 2,027 features in that corridor. All 1,641 BLDG features have a representation. A feature may be part of a larger building.

| Representation | BLDG | Other features | What it preserves |
| --- | ---: | ---: | --- |
| [Registered model](tiles/models.csv) | 1,460 | 107 | Walk tile vertices and triangle layout, including distant roofs, outbuildings and a gas station |
| [Historical City model study](memorial-buildings-studies.csv) | 76 | 0 | Original unscaled model despite conflicting peak data |
| Footprint extrusion | 78 | 0 | Walk footprint, courtyard rings and recorded peak |
| Estimated extrusion | 5 | 0 | Walk footprint with an illustrated height for a part sharing a suspect peak |
| LiDAR connector study | 3 | 0 | Walk footprint with local 2021 scan heights and a narrow shaft on row 17177 |
| LiDAR roof estimate | 4 | 0 | Walk footprint with an estimated upper roof height from class 6 laser returns |
| Redevelopment roof study | 2 | 0 | Two mapped outlines and the upper roof levels of one City model at 325 Main |
| Peer height estimate | 6 | 0 | Walk footprint with a height inferred from other buildings |
| Shared roof estimate | 2 | 0 | Separate Walk footprints with heights inferred from one earlier combined model |
| [Separate MIT landmark](../viewer/memorial-landmarks.mjs) | 5 | 0 | Individually illustrated volumes at Killian Court |
| Omitted | 0 | 279 | 237 outbuildings, 34 mobile structures, seven overhead walkways and one construction feature without registered models |

The 1,743 cached forms exclude the five separately drawn MIT rows 17066, 17068, 17067, 17172 and 17173. Heights use locally level ground. The Walk convention brings a floating model down to its lowest vertex and clamps vertices below the ground plane to −0.15 feet. Body peaks may therefore differ from the model catalog. The audit flags 115 body peaks differing from the footprint layer by at least 15 feet. Those differences can reflect older geometry, a shared parcel peak, a tower or a different ground datum. The CSV shows the competing measurements so reviewers can assess the discrepancies.

All models and openings are for visualization. The detailed roof and facade references cover selected places only. Materials, windows, floor rhythms, doors, steps, trim, later landmark details and ground leveling remain illustrations even on registered geometry. Older models can disagree with the street today. The [exterior hints](FACADES.md) and [source dates](../data/source-dates.csv) describe the supporting records.

### Peak conflicts and estimates

A single mapped peak can make every wing of a campus or court the height of its tower. The 76 historical studies are reviewed candidates from pinned E-3, E-4, F-4 and G-4 OBJ archives. They fail the Walk registry peak test and remain outside that registry. The generator requires at least 78% intersection over union and the same building ID for 74 models. Rows 16564 and 17171 lack a catalog building ID and require at least 91% overlap. All require a centroid gap of at most eight feet and a unique overlap of 50% or more among tested footprints. Two Peabody Terrace model IDs share the same vertex set and date for row 16941. The cache keeps the first triangulation.

| Study | Footprint peak, ft | Model peak above catalog ground, ft | Footprint overlap |
| --- | ---: | ---: | ---: |
| New House 3505 | 171.5 | 62.3 | 92.8% |
| Mather low wing 16615 | 150.6 | 61.5 | 95.7% |
| Eliot House 16957 | 144.8 | 85.9 | 96.4% |
| Lowell House 17923 | 55.7 | 175.0 | 95.5% |

The registered Mather tower remains distinct from its low wing. Dunster House retains its full registered lantern with shallow arched recesses, cornices and red clock faces inspired by a [Dunster exterior photograph in TIME](https://time.com/6302097/harvard-emphasizes-affirmative-action-ban/). The renderer colors the upper stages of the towers separately.

The generator lists five illustrated estimates under `EAVES`. For six missing peaks it uses the median catalog height of the five nearest registered BLDG peers in this corridor with the same primary parcel use and between half and twice the footprint area. The CSV names the contributing rows. The two remaining footprints at 8–46 Carleton Street each overlap more than 98% of their area with a common 2020 model, `CAM_UJIE6-5BCBJ-VY1K2`. The generator estimates a separate height for each by accumulating projected roof triangles from highest to lowest mean elevation until they cover half of that footprint. These estimates, 43.6 and 315 feet, preserve the height distinction while keeping today's separate outlines. No estimate changes the base data.

### Independent roof checks

A review of the 85 initial peak flags found one additional affected footprint, row 15501 at 325 Main Street. Testing the other 107 blocks that initially used their mapped height uncovered 29 more where that value disagreed with independent aerial evidence. The [supplemental list](memorial-buildings-supplement.csv) documents these 30 additional footprints separately. The revised cache therefore has 115 peak differences. The count compares render geometry with the unmodified footprint peak field. A flag means the measurements differ and says nothing by itself about which measurement better represents the building.

The check used [USGS 2021 Central Eastern Massachusetts LiDAR](https://www.fisheries.noaa.gov/inport/item/69417) collected March 20 to April 24. The independent measurement process was as follows.

1. Read the [USGS public EPT hierarchy](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/ept.json) from root through level 10 inclusive. Sample all intersecting nodes for each footprint envelope expanded by 65 survey feet, using a vertical range from −20 to 150 meters. Transform horizontal positions from EPSG 3857 to 2249. Convert elevations from meters to US survey feet using 3937/1200.
2. Select class 6 building returns more than 2.5 feet inside each Walk footprint. Subtract the median elevation of class 2 ground returns outside the polygon and within 35 feet. Expand the ground search to 65 feet where fewer than 60 ground samples remain. Report the median and upper percentiles of these heights. Report sparse results under 20 roof or 30 ground returns. Flag variable grade when the 90th percentile ground elevation exceeds the 10th by more than five feet.
3. Compare these distributions against the stepped roof profile and [spring 2025 MassGIS orthophotography](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery). The 99th percentile can miss a thin spire or include equipment and nearby structures. Construction, sloped ground, survey registration and later changes can all affect interpretation. Avoid lifting whole wings to a single tall return.

For 25 supplemental studies the City geometry met the same ID and overlap criteria, and the catalog peak was within ten feet of the independent 99th percentile. The imagery check included the roof garden beside 325 Main, the low terrace at 350 Third and the [MIT graduate tower above the renovated Main Street buildings](https://capitalprojects.mit.edu/projects/kendall-square-site-4). Four other City models were too far from their mapped outlines. Rows 16954, 16730, 16975 and 16699 retain their Walk footprints and use the 95th percentile as an estimate of the upper roof. The supplemental list includes the comparison models for these rows for review only.

Three checks illustrate why a tall return may need further scrutiny. At Smith Center, the 99th percentile for 16977 falls from 123.3 to 36.0 feet when the sampled area is inset twelve feet instead of 2.5. The highest points follow the edge of the adjoining tower. At 16955, only 54 of 2,880 roof points exceed the model peak by more than five feet and these occupy a small cluster. At 17053, 95% of the returns are at or below 50.2 feet, near the 47.6-foot study. The localized higher features remain unresolved. All three retain their historical studies.

For the East Campus connectors, 770 roof returns on row 17024 give a median of 18.6 feet. The 227 returns on 17177 have a 27.2-foot median. A small southeast cluster reaches 77.7 feet at the 99th percentile, near the separate narrow 2018 City model CAM_5DJ04-CVPEC-0J4BD. The study approximates that feature separately. Beside MIT building 7, row 17174 has 521 roof returns and a median of 71.6 feet. These heights apply only to the illustrated blocks.

At Kendall, [the Cambridge Redevelopment Authority](https://www.cambridgeredevelopment.org/projects/325-main-street-google) documents the replacement building completed in 2022. The 2021 survey captured construction, including high outliers. The G-4 City model CAM_T9OSN-WRHA5-ZDH2O dated September 30, 2020 covers parts of rows 15501 and 17167. The generator clips its 268.1, 244 and 50.2-foot upper roof plates to the individual mapped outlines, with a 19-foot base under the larger footprint. On the smaller footprint the 244-foot support covers 99.998% of its area, so the illustration extends that support to the boundary. The clean OBJ rebuild checks these upper roof traces against the original model. The building spans two separately selectable sites, both retained in the cache.

At the hotel near Amesbury Street, row 16559 has no class 6 returns in 2021. The 2025 image shows a white pavilion. The April 2018 hotel mesh CAM_BVLUN-7KF6M-W421S on row 3476 already models the vault. Its projection covers over 99% of the pavilion footprint. The illustration reuses that section, from 11.1 feet to 20.9 feet, on the separate footprint. When both parts are shown, only the overlapping low triangles of the hotel are skipped during rendering. The original mesh is unchanged.

## Sources and visual references

The [City of Cambridge GIS](https://www.cambridgema.gov/gis/3d/3ddata) 3D models used here date from April 14, 2010 through April 8, 2023. Of the 1,643 meshes, 1,479 credit CyberCity 3D, 141 credit CyberCity 3D with Harvard Planning modifications and 23 have blank author fields. The separate Carleton and Kendall references credit the City as editor. See [3D source terms and selection](MESHES.md). The 2D data are credited to City of Cambridge GIS under [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1.0/).

Selected references checked December 25, 2026. No source photographs are included.

| Scene | Reference and interpretation |
| --- | --- |
| Baker House, row 15706 | [MIT List Visual Arts Center](https://listart.mit.edu/art-artists/baker-house-1949) describes the red-brick curve at [362 Memorial Drive](https://housing.mit.edu/residences/baker-house). The scene uses six floors with warm divided frames. |
| West Campus, rows 3477 and 3505 | [MIT List, Next House](https://listart.mit.edu/art-artists/next-house-dormitory-1971) and [MIT News, New House renovation](https://news.mit.edu/2018/mit-students-welcomed-back-renovated-new-house-0903) informed the masonry wings, light framing and horizontal glazing. |
| Rivermark, rows 16589 and 4155 | [Homeowner’s Rehab, Inc.](https://www.homeownersrehab.org/properties/rivermark) shows the later red-orange and dark panel cladding. The underlying geometry dates to 2010. |
| Harvard river houses | [Mather tower](https://media.thecrimson.com/photos/2023/11/30/141633_1367349.jpg), [Eliot clock](https://media.thecrimson.com/photos/2010/03/07/152501_1229149.jpg) and [Lowell belfry](https://thumbnails.thecrimson.com/photos/2021/10/07/203639_1351915.jpg.2000x1333_q95_crop-smart_upscale.jpg) in Harvard Crimson photographs informed the concrete bands and crown finishes. [Harvard Housing](https://www.huhousing.harvard.edu/our-properties/peabody-terrace) shows the pale gridded Peabody towers. Individual balconies remain approximate. |
| Riverbend Park frontage | A [984 Memorial Drive listing photograph](https://ssl.cdn-redfin.com/photo/52/bigphoto/608/72908608_1.jpg) and [Maloney’s 1010 Memorial Drive](https://www.maloneyrealestate.com/condo-developments/1010-memorial-drive-condos) informed the courtyard apartments and pale high-rise framing. |

## Rebuild and inspect

Run from the repository root with Python 3.13, the pinned requirements and Node 24. The offline generator reuses only individually hashed historical studies from the shipped cache. For a clean regeneration from the [pinned City archives](mesh_sources.json), use `python3 walk/memorial-buildings.py --obj-cache vendor/mesh-cache` in place of the second command. It downloads missing archives, checks their hashes, recomputes the 76 studies and checks the Carleton roof estimates and Kendall upper roof traces. Rebundle the viewer after changes.

```sh
python3 walk/memorial-route.py
python3 walk/memorial-buildings.py
python3 walk/memorial-buildings-audit.py --csv Memorial-Drive-building-audit.csv
node --test viewer/memorial-buildings.test.mjs viewer/memorial-heights.test.mjs
```

The audit reads the original [municipal shapefile](../buildings.md), snaps each corridor polygon to Walk's 0.1-foot grid and compares full geometries. It checks row, building ID, type, peak, parcel links, model assignment, tile hashes, registered vertices and triangles, historical study digests, footprint overlap and estimates. It reports the station along the road, distance to the footprint, address hint where available, source IDs, dates, peak discrepancies and review flags. It does not measure the five separate landmark volumes or any decorative overlays. Visual checks of selected streets complement these data checks.

The [visual review](memorial-review.md) documents the original 85 rows. The file `memorial-finishes.json` provides selected finish choices by row. The generator checks each associated building ID before applying its finish.

Each JSON record contains the one-based source row, rounded road distance in feet, finish family, floor hint, registered-mesh flag, flat east/north/height triples in tenths of a foot, triangle indices and building ID. Model coordinates retain hundredth-foot precision. The origin is (761000, 2963000) in EPSG 2249. Some building IDs repeat, so match the source row and confirm the ID. Each rendered block records triangle offsets and source rows in `userData.buildingRows`.
