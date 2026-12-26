# Inman Square · Cambridge Street

The City of Cambridge's April 2019 Inman Square Intersection Safety Improvement Project bid plans show conditions before reconstruction on [EC-2, PDF page 12](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/inmansquare/inmansq_ifb_compiledplans.pdf#page=12) and [EC-3, page 13](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/inmansquare/inmansq_ifb_compiledplans.pdf#page=13). The [legend and survey notes, page 3](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/inmansquare/inmansq_ifb_compiledplans.pdf#page=3) identify WSP fieldwork in December 2016 and BSI Engineering utility tracing in December 2017. The notes call utility locations approximate.

This sample follows electric (E), gas (G) and telephone (T) lines and the center of two marked electric duct banks along Cambridge Street near stations 100+00 to 104+60. Distinct overhead wire, trolley track and service symbols were excluded. Parallel runs represent separately drawn lines. The number of active pipes or cables is unknown. Traces stop at the end of the selected stretch, at a sheet boundary, or where identification becomes uncertain. Endpoints are drawing limits and do not establish network terminals. No owners, occupancy, depths or current operating status were inferred. All records are historical and unsuitable for excavation or utility location.

## Registration

Render each page with `pdftoppm -scale-to 4480 -x 290 -y 970 -W 4090 -H 1110`. Pixel coordinates increase right and down from the crop origin. Both sheets share the same orientation and station baseline. Align station 102+00 and the common match line by adding 2767.06 pixels to EC-3 x, with no vertical shift. Split shared lines once at the common edge, x = 3530.06 on EC-2 and x = 763 on EC-3.

Match six [Cambridge DPW manholes](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/13) using the sewer (S) and drain (D) symbols and adjoining network geometry. Fit a least-squares similarity transform to those six controls. Two [City hydrants](https://www.cambridgema.gov/GIS/gisdatadictionary/Infra/INFRA_Hydrants) (H) are independent checks. Coordinates below use the project's local Walk grid in Massachusetts Mainland US survey feet, with 761000 subtracted from easting and 2963000 from northing. IDs refer to the local grid records.

| Symbol and ID | PDF page | Pixel x | Pixel y | Walk x | Walk y | Residual ft |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| S1267 | 12 | 1889 | 299 | 2689.7 | -1462.0 | 0.35 |
| D4127 | 12 | 1880 | 461 | 2686.2 | -1474.5 | 0.64 |
| S1312 | 13 | 2180 | 300 | 2918.9 | -1500.2 | 0.36 |
| S1313 | 13 | 3091 | 307 | 2986.8 | -1512.5 | 0.12 |
| D4125 | 13 | 2157 | 590 | 2913.0 | -1522.5 | 0.66 |
| D412921 | 13 | 848 | 573 | 2815.5 | -1503.3 | 0.92 |
| H674 | 12 | 2405 | 124 | 2730.8 | -1455.2 | 0.59 |
| H83 | 13 | 1628 | 745 | 2871.2 | -1530.0 | 3.15 |

For aligned pixel coordinates (u,v), the transform is

```
x = 2551.45332376 + 0.07498386586 u - 0.01254546655 v
y = -1415.88740668 - 0.01254546655 u - 0.07498386586 v
```

The fit gives 0.07603 ft per pixel and a 0.57 ft root mean square residual at the manholes. These figures measure registration only. The western end extends roughly 140 feet beyond the first manhole, and the larger hydrant discrepancy is 3.15 feet. Allow several feet or more for registration, manual tracing, historic utility record uncertainty and changes during reconstruction. Coordinates rounded to 0.1 ft do not establish survey accuracy.
