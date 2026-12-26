# Broadway duct banks and communications linework

[City survey ZIP](https://www.cambridgema.gov/TheWorks/documents/BroadwayProspectToPortlandSurveyBase2012.zip) · member 001-0 in the [CAD inventory](../../grid/route-cad.csv). The drawing title in the filename supplies the year 2012. [Paired traces and named utility lines](broadway.json) retain the source entity handles. Dates, route extents and names refer to the survey.

## Distinguish the duct walls from the cable paths

The Verizon layer includes both underground telephone linework and paired, dashed outlines. Counting both walls as routes would add a fictitious parallel bank. For the nine banks below, each listed MTEXT insertion point lies inside the closed strip formed by the two HIDDEN2 edges of the layer CEA-UTIL VERIZON TELCO LINE. We required an explicit Verizon duct label. At a break in one edge, the other edge was limited to the projections of the shorter edge’s endpoints. After matching directions we averaged 101 equally spaced pairs of points along the two edges and simplified the resulting centerline at 0.03 ft. These points are derived from the drawing and do not represent measured positions below the road.

| Edge | Opposite edge | In-strip text | Designation in drawing |
| --- | --- | --- | --- |
| 405DC | 40A43 | 41546 | VERIZON DUCT-8 STD |
| 40A34 | 405D5 | 414EB, 414EC | VERIZON DUCT-8 STD |
| 40A34 | 40631 | 414B7, 414BF | VERIZON DUCT-8 STD |
| 40A34 | 41495 | 414C0 | VERIZON DUCT-8 STD |
| 40A47 | 40A46 | 4153B, 4153D | VERIZON DUCT-8 STD |
| 40A4F | 40A4E | 4156E | VERIZON FIBRE DUCT-10 |
| 413F1 | 40634 | 414C2, 414C3 | VERIZON DUCT-9 STD |
| 413F1 | 40635 | 414C4, 414C5 | VERIZON DUCT-9 STD |
| 413F1 | 40636 | 414C6, 414C7 | VERIZON DUCT-9 STD |

The nine centerlines have 909 of 909 samples on or within 2.5 ft of City road, bridge or sidewalk polygons. Their maximum distance to the nearest street centerline is under 14 ft. These checks establish consistency with the street. The single edge 41549 beyond the end of 4155E lacks a corroborating opposite edge, and nearby callouts do not place their text origins inside that pair. Neither was used to extend the route into the next cell.

## Other surveyed systems

The same drawing identifies Level 3 data, ATT telephone and NextG linework on explicit UG_TEL_LINE or UG_FIBER_LINE styles, and MBTA electric on UG_ELEC_LINE. All 14 visible open paths with those original styles passed the same pavement check at 101 positions each. The model keeps their survey names in the record and uses Telecom or Electric for display. A drawing label does not establish the present operator, how many wires share a duct or whether any run is still active. No distinct line was connected to another by interpolation.
