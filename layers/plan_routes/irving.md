# Irving, Scott and Kirkland streets

The [City’s Scott and Irving survey archive](https://www.cambridgema.gov/TheWorks/documents/ScottIrvingSurveyBase2012.zip) contains `IrvingSt_SurvBase2012.dwg` (028-1). Its filename supplies the year. The legend identifies G, E and T as gas, electric and telephone. The drawing lists several historic utility plans. It does not establish ownership or current status.

The shared EX-UTIL layer includes multiple systems. Only the following individual lines were retained. Each has a specific diameter or duct-bank label 0.71–2.64 ft from an endpoint. These distances refer to CAD text origins. Retired lines and untyped adjoining segments are excluded. Breaks at labels and between drawing entities remain open.

| Street | CAD line → inline text handle | Interpretation |
| --- | --- | --- |
| Kirkland | E2E1 → E2E2 | Six 3.5-inch electric ducts |
| Kirkland | E2EF → E2F0 | Two 4-inch PVC telephone ducts |
| Kirkland | E368 → E33A | 16-inch low-pressure gas |
| Irving | E4B6 → E365, E4FD → E366 | 4-inch low-pressure gas |
| Scott | E57E → E319, E624 → E31A, E300 → E31B | 18-M.T.D. telephone bank |
| Scott | E7DE → E394, E588 → E395, E374 → E396 | 4-inch low-pressure gas |

Use plan_routes.build.line on each listed handle, subtract 761000 east and 2963000 north in Massachusetts Mainland US survey feet and round to 0.001 ft. The registration screen found 12 independent controls within four feet, with median separation 0.92 ft. Eleven evenly spaced samples on each retained segment were within 29 ft of the street network. All 11 lines fall inside Cambridge and total about 1,331 ft. Precision is for reproducibility only. No depth or installed condition is established.

Elsewhere, the short Pleasant Street gas branch 1FFBD may be a service. The North Point electrical traces entering cell 14,2 are remote from the nearest street. Both were excluded.
