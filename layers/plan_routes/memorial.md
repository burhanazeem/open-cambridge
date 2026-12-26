# Memorial Drive at the River Street Bridge

This sample covers the Cambridge approach in grid cells (-1,7) and (-2,7). It preserves a gap between two surveys from different years. Neither source establishes present service, ownership, vertical position or continuity across the gap. The bridge portions cross the river on the bridge alignment. An illustrative cutaway depth must not be interpreted as depth below the riverbed.

## River Street, 2022

[City of Cambridge, River Street Infrastructure and Streetscape Project, EX-1.01, page 37](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb2.pdf#page=37) is an existing-conditions sheet plotted April 15, 2022. Traces follow its labeled gas, electric and telephone banks. The telephone callout reads T VRZ QL-B. The drawing does not expand VRZ, so it stays in generic Telecom. The adjacent 115 kV lines are separate surveyed traces. No individual wires, private service drops, signal circuits or unlabeled connections are inferred.

Render the page with Poppler at 4200 pixels on its long side. Controls use the crop origin (600,580), with pixel y increasing downward. Match five named storm structures to [Cambridge DPW manholes](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/13) and [Cambridge catch basins](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/17) in the Walk grid. Local coordinates use Massachusetts Mainland US survey feet minus 761000 east and 2963000 north.

| ID | Crop x | Crop y | Walk x | Walk y | Residual ft |
| --- | ---: | ---: | ---: | ---: | ---: |
| D55DMH0560 | 647 | 108 | -1078.3 | -5957.6 | 0.70 |
| D55DMH0280 | 510 | 531 | -1070.7 | -6028.7 | 1.15 |
| D55CBN0018 | 450 | 403 | -1087.0 | -6013.8 | 0.45 |
| D55CBN0010 | 413 | 763 | -1067.6 | -6070.1 | 0.46 |
| D55CBN0014 | 1336 | 484 | -950.0 | -5965.3 | 0.37 |

The least-squares similarity transform is (x + iy) = (-1181.63788 - 5985.27763i) + (0.14825603 + 0.06860732i)(u - iv), where u and v are crop pixels. Control RMS is 0.69 ft. Several structure IDs farther east differ substantially between the plan and newer GIS, so the trace is limited to the intersection and immediate approach.

## River Street Bridge, 2013

[MassDOT project 605527, River Street and Western Avenue Bridge Rehabilitation, utility plans sheet 23](https://www.cambridgema.gov/-/media/files/cdd/transportation/projects/bridges/riverstandwesternave/605527riverwestern75reduced.pdf#page=23) is a January 2013 design-stage document. The selection uses only two individually labeled 115 kV routes and the 30-inch existing gas line marked for replacement. It excludes the adjacent proposed gas line and upper electric conduit. These are historical plan records.

Render at 5100 pixels on the long side. Match the two perpendicular work limits at their intersections with the station baselines. Use uncropped image pixels. River Street 110+30 at (3720,1996) has easting 760102.3348 and northing 2957041.3039. Memorial Drive 502+00 at (2279,3133) has easting 759976.8347 and northing 2956814.7241. A two-point similarity fit gives 7.0867 pixels per foot. The independent 100-foot interval between stations 106 and 107 measures about 708 pixels. There are no redundant point controls on this sheet. Allow several feet of uncertainty on both plans from survey age, tracing and registration. Unsuitable for utility location or excavation.
