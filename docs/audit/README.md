# What the Cambridge map can tell us

[Illustrated review](index.html) · [Utility review list](utility-review.csv) · [Streets and trees](streets.md) · [Traffic and transit](mobility.md) · [Buildings already studied](landmarks.md) · [Bridge profiles](bridges.md) · [Historic shorelines](shoreline.md)

Checked December 27, 2026. This review covers the mapped infrastructure and street inventories, selected site and historical records, and buildings with earlier individual treatments. The base parcel and footprint snapshot is December 23 and the street grid is December 25. Source dates vary. The live services can change after a check.

**High confidence** means that the specified bytes, geometry or attributes matched a cited source, or that a source explicitly supports a particular fact. **Moderate confidence** means there is an inference, such as estimating a pipe center from a diameter and two elevations. **Unknown** includes gaps, conflicts and generic dimensions used only to draw a scene. These are judgments about individual claims. They are not calibrated probabilities.

## Do the sewers line up?

[City gravity inventory](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/22) · [Manholes](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/13) · [Pipe sections and endpoint IDs](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/24) · [Interactive depth map](../../grid/#0,0~mains~depth~wet_gravity-128)

Of the **5,823 sanitary and combined gravity mains**, 3,396 line up with an in-service manhole in the inventory at both ends. Only **577** also support a center depth estimate at both ends. Adding storm drains brings those totals to 11,223 mains, 6,555 paired matches and 1,061 paired depth estimates. The three systems do different jobs. A combined main carries both sanitary flow and runoff. Counting segments says little about the area served, capacity or the frequency of overflows. See the [City’s illustrated explanation, May 2026, p. 7](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/135shermanstmultiusefacility/shermantankvirtualpublicmeetingmay2026_final.pdf#page=7).

| In-service gravity records | Total | Manhole matches at both ends | Depth at both ends | At one end | Neither |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sanitary | 4,094 | 2,675 | 552 | 958 | 2,584 |
| Combined | 1,729 | 721 | 25 | 98 | 1,606 |
| Storm | 5,400 | 3,159 | 484 | 919 | 3,997 |
| All | 11,223 | 6,555 | 1,061 | 1,975 | 8,187 |

**Horizontal checks.** The manhole check compares both original path endpoints with the structure labels in the main’s facility ID. It requires one in-service manhole with that ID, the same network code and identical XY coordinates rounded to 0.1 US survey foot. Of 22,446 ends, 16,470 pass. Another 5,261 lack a matching active manhole ID, 485 have a different system code at the same point, 167 match elsewhere, 53 have repeated IDs and 10 match the opposite end. A fitting, an outlet, a common structure or a change of system can explain a miss. The test cannot establish that a physical connection is broken.

**Vertical checks.** The DPW field domains specify inches for diameter, height and width. Surface and invert fields lack explicit vertical units and a datum in the layer definition. The River Street comparisons support interpreting the values as feet. We assume a common reference level for each pair. The invert is the inside bottom of the pipe. Subtract the invert and half the nominal diameter in feet from the manhole surface. Require a circular section, consistent endpoint fields, agreement of main and manhole inverts within 0.05 ft, at least 0.2 ft above the pipe crown and at most 50 ft to center. These are conservative screening choices. Discard clipped ends, zero elevations, sentinels and conflicting profiles. Unknown depth still needs a drawing position in Walk. [Display defaults and limits](../../grid/README.md#accuracy-and-limits) document those choices.

The December 27 DPW section overlay matched all 11,357 source lines by object ID, all shared selected attributes and entire rounded path. It is another view of the same inventory. Of the in-service records inside Cambridge, 9,634 have a circular code, 882 a different shape, 155 a missing code and 552 no overlay match. The overlay provides no independent survey. Of the 207 mains that lost estimates in the first pass, 137 lacked a supported shape, 53 had a downstream rise, nine had inconsistent endpoint labels, six had noncircular codes and two had inconsistent dimensions. A further four mains lost one estimate each after checking terrain. **279 endpoint estimates were withdrawn**, leaving 4,097. Thirteen clipped records also had stale estimate text removed. Original paths and identifiers were preserved.

**Review queue.** [287 distinct records](utility-review.csv) include 234 in-service gravity mains, 21 retired mains, 26 manholes and six catch basins. Reasons overlap. There are 93 endpoint label differences, 89 downstream rises over 0.05 ft, 47 nominal diameters on noncircular sections, 20 dimension conflicts, nine records matching a manhole at the opposite end, six inverts at or above the surface and 26 conflicts with both terrain sources. These are requests for a profile or a dated drawing, not findings of defective infrastructure. Unknowns without a conflict remain visible in the depth map. Walk now puts 97 combined and one sanitary outfall under their recorded network instead of showing all 341 as storm.

- [Main 1534](../../grid/#5,6~mains~depth~wet_gravity-1534) has a [32-inch diameter field and a 51 by 40 inch elliptical section](../../evidence/records/gravity-1534-section.json). Using a 16-inch radius would assign unsupported depths.
- [Main 1747](../../grid/#2,10~mains~depth~wet_gravity-1747) has its two named manholes at the opposite ends of the drawn path. [Main 141](../../grid/#6,7~mains~depth~wet_gravity-141) has a 0.30 ft downstream rise. Neither direction was automatically reversed.
- [William Street](../../evidence/records/river-william-sewer.json) and [Kinnaird Street](../../evidence/records/river-kinnaird-sewer.json) appear in the April 15, 2022 River Street drawing. The rim elevations differ from GIS surface elevations by 0.54 and 0.43 ft. The [June 24, 2024 revision](../../evidence/records/river-drain-installation.json) dates drain work to June through August 2023. The permanent sewer configuration needs a dated record of completed work and a vertical reference.

**Dates.** A populated installation field was present for 6,156 in-service gravity records during this check. Years may represent a batch entry or a later change. Other layers include January 1, 1753 and even year 9999. An explicit request in the inspector checks one live record’s identifiers, rounded path, and applicable system and status before offering a year. Dates before 1800, January 1, 1900 and future dates are withheld. The [seven River Street images](index.html#images) request the same area from Cambridge GIS only when selected. A layer year can differ from the flight or survey date.

**Never use this map to locate utilities, plan excavation, determine drainage capacity or establish a safe clearance.** No field surveys were made. Private service laterals are excluded. The 198 retained force mains have unreported status and the 673 abandoned gravity lines are outside the depth table.

## Dated sewer profiles

[Search by location or ID](index.html#sewer-plans) · [What the drawings establish](sewer-plans.md) · [Pipe ends and map links](sewer-readings.csv) · [Source editions](sewer-sources.csv)

The atlas shows the readings separately on both mains and manholes. A historic rim and pipe invert can give a useful dated depth even where GIS leaves either field empty. Select a particular branch at a junction. The manhole bottom or another branch can be at a different elevation.

## River Street drawings and GIS

The [28 selected readings](river-review.csv) come from the magenta sewer and green drainage callouts on the [April 15, 2022 existing-conditions sheets](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=37), EX-1.01 through EX-1.10. We read the labels and rim elevations on the original pages and checked the mapped locations against the named streets. There are 24 links by printed identifier. Eight have no usable GIS surface, including a position conflict at [Blackstone Street](../../grid/#-1,7~mains~wet_manholes-1244401). The S31SMH0010 symbol on p. 38 is roughly 15 ft from the same ID in GIS. See the [station check](sewer-plans.md#river-street). For the other 16 the median absolute difference is 0.245 ft, about three inches. One GIS record is abandoned. These are selected comparisons across different dates, not an accuracy test of a representative sample.

Four readings have no separate GIS pairing.

- [S31SMH0015](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=37) appears at two GIS points about 137 ft apart, [3964](../../grid/#-1,7~mains~wet_manholes-3964) and [1244403](../../grid/#-1,7~mains~wet_manholes-1244403).
- [D16DMH8215](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=41) differs from the nearby [D12DMH8215](../../grid/#2,6~mains~wet_manholes-6085). The similar number does not justify a match.
- The 19.77 ft reading at [Blackstone Street](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=44) repeats the same ID and rim on [page 38](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=38).
- [S23SMH2210 on Green Street](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=46) repeats the label from [River Street](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=42) in another place. We use only the River Street reading with the [GIS point](../../grid/#2,6~mains~wet_manholes-841) on River Street.

The [sheet index and readings](../../grid/river-evidence.mjs) are manual transcriptions. To verify the PDF edition, pairings, CSV and chart run `node docs/audit/river_review.mjs --pdf /path/to/riverstreetplansforweb1.pdf`. Omit the PDF option for offline checks. The [survey notes](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/riverstreet/riverstreetplansforweb1.pdf#page=6) describe several survey campaigns and use of GIS as a supplement. None of these comparisons changes the mapped geometry, status or depth.

## Checking reported overflows

The [DPW outfall layer](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/14) is an inventory of structures, including end walls and connections. Of the 97 in-service combined records on the map, 85 are coded as MWRA/private connections and 12 as overflows. The latter include regional facilities and a separate regulator record. The [City operations page](https://www.cambridgema.gov/services/combinedseweroverflows) and [annual report, Table 1](https://www.cambridgema.gov/-/media/files/publicworksdepartment/combinedseweroverflows/reports/2025_cambridge_cso_annual_report_signed.pdf#page=6) agree on seven open Cambridge sites. The page counts 11 permitted outfalls and the report discusses 12 outfalls and 11 regulators. We use the named open sites, without treating the inventory totals as equivalent.

| Receiving water | Site and map link | Reported activations in 2025 | Million gallons |
| --- | --- | ---: | ---: |
| Alewife Brook | CAM001 · beyond clipped boundary | 0 | 0 |
| Alewife Brook | [CAM002](../../grid/#-8,-10~mains~wet_outfalls-42) · 2A open | 0 | 0 |
| Alewife Brook | [CAM401A](../../grid/#-10,-8~mains~wet_outfalls-131) | 17 | 10.15 |
| Alewife Brook | [CAM401B](../../grid/#-8,-10~mains~wet_outfalls-136) | 2 | 0.04 |
| Charles River | [CAM005](../../grid/#-7,2~mains~wet_outfalls-109) | 6 | 0.53 |
| Charles River | [CAM007](../../grid/#-5,2~mains~wet_outfalls-46) | 0 | 0 |
| Charles River | [CAM017](../../grid/#11,6~mains~wet_outfalls-15897) | 0 | 0 |

[Table 8](https://www.cambridgema.gov/-/media/files/publicworksdepartment/combinedseweroverflows/reports/2025_cambridge_cso_annual_report_signed.pdf#page=25) gives activations and reported volumes separately from model scenarios and targets. CAM002, CAM401B, CAM007 and CAM017 include modeled intervals. The [365 daily rows](overflows-2025.csv) on pp. 48–59 sum to the annual volumes at all seven sites. At each site the count of positive days happens to equal its activation count. Across sites there were 25 reported activations and 17 distinct dates with volume. All three sites with discharges reported volume on September 6 and October 8. These counts do not measure separate storms. The CAM401B year discrepancy is documented [with both dates](../../evidence/records/cso-401b-dates.json). [MWRA and neighboring cities](https://www.cambridgema.gov/departments/publicworks/combinedseweroverflowreporting) have separate reporting responsibilities.

- CAM001 (DPW 127) falls about 31 ft outside this boundary. [CAM002B](../../grid/#-8,-10~mains~wet_outfalls-3484) is coded abandoned while its regulator is listed as temporarily closed. [CAM009](../../grid/#-4,3~mains~wet_outfalls-55) and [CAM011](../../grid/#-2,4~mains~wet_outfalls-39) are coded in service but temporarily closed. Neither GIS code determines operation.
- [CAM401A-REG](../../grid/#-7,-6~mains~wet_outfalls-158) has no separate result. CAM017 appears in both a combined record and a [storm record](../../grid/#12,6~mains~wet_outfalls-63) about 46 ft away. Results belong to the site. A shared label alone cannot identify a discharge point.
- The [River Street update on p. 31](https://www.cambridgema.gov/-/media/files/publicworksdepartment/combinedseweroverflows/reports/2025_cambridge_cso_annual_report_signed.pdf#page=31) reports five acres of sewer separation complete. The project description still gives September 2026 as an anticipated date. This supports a change in the catchment but leaves individual pipe alignments and the completion date open.

To check the signed PDF, download the [2025 report](https://www.cambridgema.gov/-/media/files/publicworksdepartment/combinedseweroverflows/reports/2025_cambridge_cso_annual_report_signed.pdf) and run `python3 docs/audit/overflows.py --report /path/to/report.pdf` with Poppler installed. The [script](overflows.py) checks the file hash, column order, dates, daily volumes and graphic.

## Stormwater footprints

The City’s [stormwater practice layer](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/27) describes features intended to treat runoff. The [underground structures layer](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/28) can describe the same site in engineering terms. Of 634 practice polygons and 961 underground structures, **360 pairs** have identical vertices in identical order after rounding to 0.1 ft. Checking both again at five decimal places on December 27 gave a maximum separation of 0.00173 ft between corresponding vertices. The atlas draws one polygon for each pair and links both records.

**High confidence in the spatial match. Limited confidence in the dates.** The installation years agree for 188 pairs, differ for 24, appear in only one layer for 134 and are missing from both for 14. We read `Installed` and `INSTALLDATE` as UTC calendar years. Midnight on January 1 can otherwise shift to December 31 in Cambridge. Many dates are the first of a month. Even matching years cannot establish the day the work happened.

- [Structure 274199](../../grid/#7,3~mains~wet_structures-274199) is a Cultec system dated [2018](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/28/query?objectIds=274199&outFields=OBJECTID,Type,INSTALLDATE&returnGeometry=false&f=pjson). [Practice 862](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/27/query?objectIds=862&outFields=OBJECTID,Type,Installed&returnGeometry=false&f=pjson) describes detention and gives 2016. A product and a function can both apply. The dates could describe different work.
- [Structure 769075](../../grid/#5,8~mains~wet_structures-769075) says infiltration with no installation year. Practice 482 says detention with a year of 2020. The date stays with its own record.
- Across all 360 pairs, 28 type labels differ after ignoring spaces, underscores and capitalization. That count includes spelling differences and missing information. It is not a count of mapping errors.

[Paired records](../../layers/grid-references/stormwater.csv) · [Reproducible comparison](../../layers/grid_stormwater.py). After downloading the wet-network extracts, run `python3 -m layers.grid_stormwater --fetch ../new-inputs/city-wet` to check the dates, labels and polygon joins. This comparison contributes no depth or operating status.

## Comparing ground elevations

Of 7,237 in-service manholes and catch basins with usable surface readings, **6,489 had enough terrain evidence for comparison**. We looked for the nearest City terrain vertex within 20 ft in three layers from the April 12 and 22, 2018 flights. These were [terrain points](https://www.cambridgema.gov/gis/gisdatadictionary/topography/elevation_dtm_points), [spot elevations](https://www.cambridgema.gov/gis/gisdatadictionary/topography/elevation_spotelevations) and [breaklines](https://www.cambridgema.gov/gis/gisdatadictionary/topography/elevation_dtm_breaklines). At each mapped structure we also interpolated between four values in the 10 ft USGS export, before the display model smooths the ground or fills low spots. The [USGS project report, PDF pp. 5–6, tables 1–2](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/metadata/MA_CentralEastern_2021_B21/MA_CentralEastern_2_2021/reports/Central_East_MA_NIR_lidar_Report_Final_Signed.pdf#page=5) dates the survey to spring 2021 and specifies meters. We converted those values to US survey feet.

Both terrain sources use the North American Vertical Datum of 1988 (NAVD88). The [City flood guide, p. 4, note 2](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/floodviewer2022faqandlayerdefinitions.pdf#page=4) puts City Base zero 11.65 ft below NAVD88. The [River Street survey notes, p. 6](../../evidence/records/river-survey-reference.json) use 11.66 ft. Add the offset to a NAVD88 height to express it on City Base. Neither source identifies the reference of each GIS entry.

| Result | Manholes | Catch basins | Total |
| --- | ---: | ---: | ---: |
| Missing close vertex, ground sources differ by over 1 ft or four USGS samples span over 1 ft | 549 | 199 | 748 |
| Within 1 ft of both using +11.65 ft | 4,480 | 942 | 5,422 |
| More than 5 ft from both using either City offset, within 5 ft of at least one without an offset | 36 | 34 | 70 |
| More than 5 ft from both with all three offsets (0, +11.65, +11.66) | 23 | 3 | 26 |
| Remaining comparisons | 848 | 123 | 971 |

**Four endpoint depths were withheld.** Among the 26 readings that missed both terrain estimates by more than 5 ft under the two references tested, only two manholes would otherwise have supplied a depth estimate. [Manhole 3194](../../grid/#-9,-2~mains~wet_manholes-3194) affects mains 2785 and 7213. [Manhole 65](../../grid/#-3,2~mains~wet_manholes-65) affects mains 4614 and 620631. Each opposite end is evaluated separately. [Manhole 5228](../../grid/#7,4~mains~wet_manholes-5228) illustrates why we keep original readings. It reports 203 ft where the two terrain estimates are 9.44 and 8.60 ft NAVD88. The discrepancy cannot establish a decimal correction.

**Could older plans use another reference?** Yes. A [January 27, 2014 sewer separation plan, sheet C-33, note 5](https://www.cambridgema.gov/-/media/files/publicworksdepartment/stormwatermanagement/annualreports/annualreportsept2021/d36sewersepsummarymemofeb232016.pdf#page=7) uses the National Geodetic Vertical Datum of 1929 (NGVD29) for existing conditions. It puts NGVD29 zero about 10.84 ft above City Base. [FEMA’s Middlesex County study, table 19, printed p. 331](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/femafirmmaps2025/floodinsurancestudies/25017cv004d.pdf#page=76) gives a countywide average conversion of −0.8 ft from NGVD29 to NAVD88.

As a separate sensitivity check, we added 0.8 ft to each NAVD88 terrain value in the [96-row review table](ground-review.csv) and compared it with the reported surface. Three of the 26 would then fall within 5 ft of at least one terrain estimate. The smaller absolute differences are 4.97 ft at [manhole 3417](../../grid/#-10,-8~mains~wet_manholes-3417), 4.61 ft at [manhole 5767](../../grid/#0,8~mains~wet_manholes-5767) and 4.93 ft at [area drain 1254071](../../grid/#-9,-3~mains~wet_catch-1254071). **The four withheld depths remain unresolved.** This county average is approximate. We have no evidence that these records came from that plan or used NGVD29. The sensitivity check leaves the table, GIS values and map classifications unchanged.

Ground, curb and rim elevations can differ. Road work, bridges, shifted points and legacy data can produce apparent conflicts. The thresholds are screening choices. The [calculation](../../layers/grid_surface_check.py) uses the [pinned inputs](../../layers/grid-references/surface-screen.json) and GIS locations rounded to 0.1 ft. The extra decimal places aid reproduction. Row and vertex numbers start at 1. No terrain value replaces a survey.

## Coverage beyond gravity mains

| Area | What was checked | What remains open |
| --- | --- | --- |
| [Street grid](../../grid/sources.csv) | All 43 street input checks and 19 original wet-network extracts matched. The wet sources held 80,759 rows before clipping, exclusions and duplicate overlays. 78,981 wet records remain. Adding the DPW section overlay brings the source catalogue to 64. The three base packs contain 333,051 records across 347 cells. | Records can describe the same asset. A map line can cross multiple cells. Current service, surface condition and completeness need other evidence. |
| [DPW projects](https://gisserver.cambridgema.gov/arcgis/rest/services/DPWAGOLLayers/MapServer/0) and [drawing references](../../grid/drawing-review.csv) | 1,653 IDs, paths rounded to seven decimal degrees and seven selected project attributes matched. The map retains 1,652. All 82 referenced City CAD archives and selected DWG members matched their hashes. 161 other distinct plan and image URLs returned the expected content types. | A link check cannot validate the sheet contents. A project, petition or drawing reference cannot establish installation. |
| [Electricity, gas, telecom](../../layers/plan_routes/README.md) and [overhead wires](../../grid/wire-coverage.csv) | The plan and overhead packs reproduced, including 3,820 traces, five proposals, 16 additional archive traces and 420 overhead spans. | 136 cells lack qualifying route traces. Burial is inferred for 1,087 traces. Depth, wire height, sag and current service are unverified. |
| [Streets, cycling, lights, trees and parking](streets.md) | Rebuilt source matches, 31,355 tree records, 3,938 block faces, eight parking comparisons and dated imagery. The corrected Cambridge Street benchmark is 173 spaces. | The parking model gives 179 there. Surface materials and signs can be illustrative. Verify current restrictions locally. |
| [Transit, traffic, tunnels and vehicles](mobility.md) | The City traffic replay matches 24,420 movement records. The [traffic check](mobility.md) also covers 42,048 averages and 7,477 crash records. Rail and bus paths, history and grades were checked against schedules, maps and reports. | Three traffic intervals are missing. Exact underground dimensions, some fleet details and live positions remain uncertain. |
| [Charles River bridges](bridges.md) | 70,128 lidar returns and a March 20, 2021 flight record support the two revised road profiles. | The lower railroad structure remains schematic. Neither river clearance nor any rail height was verified. |
| [Historic water](shoreline.md) | Dates checked on 24 sheets. The 20 highlights cover 126.6 ha. | Direct overlay gives 147.18 ha. Neither figure is a surveyed amount of land filled. |
| [Ground elevations](../../data/terrain.json) | A fresh [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) response for the March–April 2021 Massachusetts project reproduced all 32,499 samples. | The 125 ft grid averages terrain and fills 577 low samples. The utility scene uses flat ground. These surfaces cannot resolve curb drainage or local flooding. |
| [Flood and site records](../../lots/site_rules.py) | The [November 4, 2025 FloodViewer table](https://www.cambridgema.gov/-/media/files/publicworksdepartment/stormwatermanagement/floodviewerupdate2025/fv2025_parcels_final20251104.pdf) and project sources reproduced 12,492 parcel rows and 5,219 project leads. Seven site overlays reproduced 3,423 entries. Ten ordinance PDFs matched [the pinned editions](../../envelopes.py). | These are source and extraction checks. They do not establish present law, entitlement, building compliance or a flood prediction for a property. |
| [Earlier individual building work](landmarks.md) | 3,110 building footprints and 90 other structures were checked by snapshot, ID and parcel overlap. Online comparisons covered 591 assessment profiles, 109 case records and 389 permit records. | 273 missing meshes and 654 peak differences of at least five feet remain flagged. The earlier review opened 47 example aerials. See also the [civic site comparisons](../../walk/CIVIC.md). Most façades and heights have no independent visual or survey check. |

Simulated weather, traffic movement between observations, hypothetical streets, shadows and zoning scenarios remain illustrations or model outputs. The checks above do not establish every individual feature, date or historical scene.

## Places and permits

The [food](https://data.cambridgema.gov/d/iect-ma2e) and [food truck](https://data.cambridgema.gov/d/qweb-m8r8) feeds changed after the December 25 cutoff. Applying the cutoff before choosing the latest filing prevents a newer renewal from erasing the older record. A fresh comparison matched the retained City fields for 717 places and all 44 truck records including stops. The map preserves the original OpenStreetMap attribution and snapshot. The 145 listings sourced only from OpenStreetMap, business hours, current openings and precise entrances were not independently confirmed.

Four institutional permits had been presented as ordinary food storefronts. We excluded [Y2Y Harvard Square](https://www.y2ynetwork.org/harvard-square), a shelter, [Neville Center](https://www.nevillecenter.org/our-center), a nursing facility, the [Harvard Faculty Club](https://www.hfc.harvard.edu/membership), a membership club, and [Samberg Conference Center](https://scheduling.mit.edu/Pages/Organization/RoomUseGuidelines.aspx%3BorganizationId%3D19593), an event venue. This display filter makes no determination about who may enter a venue or whether it holds a valid permit.

## Recheck the evidence

Use the [project setup](../../README.md#rebuild-the-snapshot) and [grid dependencies](../../grid/README.md#rebuild-and-verify). Offline checks include the exception ledger, depth graphic, report table, traffic graphic, selected footprint ledger and viewer tests. Run from the repository root.

```sh
python3 check_project.py --viewer
python3 journey/build.py --check
python3 checksums.py
```

For an online comparison use a fresh directory. Changes in the public sources require review. None of these checks replaces the map or publishes data.

```sh
python3 -m layers.fetch_grid_streets ../new-inputs
python3 -m layers.fetch_grid_water ../new-inputs/city-wet
python3 -m layers.terrain --fetch ../usgs2021.bsq
python3 -m layers.grid_surface_check ../new-inputs --raster ../usgs2021.bsq
python3 docs/audit/grid_review.py --inputs ../new-inputs --projects --drawings
python3 docs/audit/surface_sources.py --fetch
python3 docs/audit/landmarks.py --online
python3 -m layers.storefronts --fetch ../new-inputs/permits --checked 2026-12-25
python3 docs/audit/permits.py ../new-inputs/permits
```

The [mobility guide](mobility.md) has feed-specific checks. To regenerate the exception CSV and map after reconciling source changes and the report table, run `python3 docs/audit/grid_review.py --write`. For the [landmark ledger](landmarks.csv), use `python3 docs/audit/landmarks.py --write`. Source terms vary, especially for City plan sheets. Review rights and privacy before sharing new material.
