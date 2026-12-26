# Underground routes from Cambridge plans

Open the [Broadway example](../../grid/#4,4~routes) or [look up from below](../../walk.html#point=3188,-3247~routes~beneath). Select a line to inspect its source. The ZIP links download City CAD archives. The PDF links open the relevant pages. In Walk, use **All** to compare these routes with water, sewer and drainage. The [River and Pleasant design study](../../examples/river-pleasant/) stays separate.

## Reading the results

These are historical drawing traces and proposals. Current location, installation, operation, ownership today and burial depth remain unverified. The evidence is horizontal. Walk uses flat ground and visually separated cylinders, with arbitrary depths and radii for these five categories. Gaps, crossings and apparent vertical ordering do not establish network connections, physical clearance or abandoned ends. This model is unsuitable for locating utilities or excavation.

The December 25, 2026 review covers 347 cells. Of these, 294 have at least one of the four utility reference fields, 250 link to candidate archives, and 248 link to at least one archive from which a DWG was parsed. The routes intersect 153 cells. There are 150 on-street entry points and three off-street views near grid edges. A drawing can extend into cells outside the street record that supplied its URL. An empty cell means the sources screened here did not yield a trace.

| Display layer | Traces | Cells |
| --- | ---: | ---: |
| Electric | 758 | 85 |
| Gas | 1,098 | 139 |
| Comcast | 17 | 5 |
| Verizon | 40 | 7 |
| Other telecom | 419 | 71 |

The [cell ledger](../../grid/route-coverage.csv) lists counts and source links. Each distinct line or polyline is counted once across the city. An individual trace can touch multiple cells, and separate historical drawings can show the same installation. The 2,332 traces include three proposals drawn with dashes. Turn off **Include inferred burial** to remove 594 lines on surveys where a separate overhead layer is the basis for the underground interpretation. This leaves 1,738 traces in 152 cells. The filter preserves the actual drawn paths in either mode.

## Check the evidence

- [Official drawing index](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/31) and [City map configuration](https://www.arcgis.com/sharing/rest/content/items/82b6f93d150342ecb9643c37f1ca0db4/data?f=pjson). Electric, HistoricGas, Comcast and Verizon fields are street-level reference codes. Only an actual line in a drawing supplies vertices. The index also links separately to municipal archives.
- [Broadway, Prospect to Portland](https://www.cambridgema.gov/TheWorks/documents/BroadwayProspectToPortlandSurveyBase2012.zip). The drawing names NSTAR electric, NSTAR gas, Comcast and Verizon. Use the CEA-UTIL layer names and corresponding UG_ELEC_LINE, GAS_LINE, UG_FIBER_LINE and UG_TEL_LINE styles. The same DWG occurs in a second archive. The [Broadway utility sheet](https://www.cambridgema.gov/TheWorks/documents/Broadway20120412UT-1.pdf) provides visual context.
- [Alewife](https://www.cambridgema.gov/TheWorks/documents/Rte2atRte16_SurveyBase2014.zip). Underground CATV entity 8A62E carries three inline Comcast labels, handles 8A62F, 8A630 and 8A631. The other cable paths retain their original uncertainty.
- [North Point](https://www.cambridgema.gov/TheWorks/documents/9609-9424.zip). Drawing 9424.dwg has a proposed Verizon duct bank on layer prop_rev. Note FF85A and entity 104226 agree on the endpoint within 0.01 ft and the 126 ft length within 0.5 ft. The model omits the 31 ft stub beyond the sidewalk. No installation is implied.
- [Inman Square](inman.md) describes 16 manually traced existing-condition records on two pages. [Concord Avenue](concord.md) describes 20 historical traces and two proposed gas lines from three pages. Preserve their separate coordinates, including the 4.35 ft difference near the proposed tee. The registration residuals measure sheet alignment only.

## How the screen works

The [archive ledger](../../grid/route-cad.csv) preserves the GeoIndex object IDs, direct links, available SHA-256 hashes, archive member names, screening state and accepted record counts. The snapshot used the CAD field and ZIP names suggesting existing conditions, surveys, utilities, Verizon, Comcast or gas mains. The initial 20 MB archive pass was extended to 70 MB on selected additional files. Up to four of the largest eligible DWGs under 46 MB were examined per archive. Of 306 candidate archives, 247 yielded 539 parsed DWG members with 280 distinct hashes. Another 44 had ZIP directories screened only, eight had no eligible member, and seven downloads failed. A parser message can indicate unsupported content. Successful parsing covers supported entities only. This is a partial screening of the City's records.

Fifty selected CAD drawings and five PDF pages supplied geometry. Filename years are reference hints. Survey and commissioning dates need separate evidence. No date is assigned without a recognizable year. For CAD records the route ID ends with the entity handle. The compressed pack includes the drawing name, record IDs, drawing and archive hashes, layer, line style and evidence basis.

1. Use native Massachusetts Mainland State Plane survey feet. Check the drawing against Cambridge GIS hydrants, inlets and manholes, or midpoints of water, storm or sewer runs against the corresponding GIS lines. Count distinct GIS matches within four feet. Require at least six and a median among these matches of two feet or less. These checks test drawing alignment only.
2. Match specific visible layers and line styles. Exclude overrides, symbols, text, buried-service labels without paths, overhead wiring, abandoned layers and external-reference definitions. The two reviewed provider annotations above apply to their specific entities alone. Unnamed cable and telephone networks remain Telecom.
3. Read open lines and polylines and sample bulged segments as circular arcs. Keep the original horizontal geometry. Screen for a street corridor using six points at even intervals along the line, a maximum offset of 40 ft and a median offset at most 28 ft. Require a 35–6,000 ft run, endpoint span at least 70% of its length, and approximate alignment with the nearest street. This reduces short service branches and removes some genuine crossings. The dimensioned North Point proposal and manually reviewed PDF traces use their own drawing limits.
4. Suppress duplicate shapes, substantially overlapping CAD copies and CAD runs largely duplicating the manual traces. Preserve separate parallel runs and unresolved gaps. Clip at the city boundary, store tenths of a foot east and north from (761000, 2963000), and intersect each line with the same 256 m cells as the [street grid](../../grid/README.md). Never turn reference streets into utility routes.
5. Preserve original installation uncertainty. For display only, center depths in feet are 2.1 for Comcast, 2.85 for Verizon, 3.25 for Telecom, 3.65 for electric and 4.45 for gas. Measured endpoint and diameter fields stay null. Proposed geometry uses six-foot dashes and three-foot gaps.

## Rebuild the selected sources

Use the project Python 3.13 environment, Node 24, curl and the boundary cache from the [grid rebuild](../../grid/README.md). Run from the repository root with a fresh scratch directory. The optional parser runs offline on the downloaded DWGs. The web viewer has no dependency on that parser.

```sh
mkdir -p ../route-work
npm install --prefix ../route-work --ignore-scripts --no-audit --no-fund --save-exact @mlightcad/libredwg-web@0.10.1
python3 -m layers.plan_routes.fetch ../route-work
python3 -m layers.plan_routes.build ../route-work/set ../inputs --out ../review-routes
node --check grid/atlas.js
python3 check_project.py --viewer
```

The fetcher reproduces the selected sources in the pinned ledger. Use `--sample` for Broadway only. The full build requires all selected inputs. Changed hashes stop the download process for review. The two local JSON files contain the manual PDF vertices. Compare the three regenerated files with the copies in `grid/` before replacing them. Regenerate Walk with `python3 street_build.py` after viewer changes.

Credit City of Cambridge Public Works, GIS, Water and the survey teams named in the source sheets. No original CAD archives or complete plan sets are bundled here. Public access does not establish redistribution rights. Review terms, scope and privacy before publishing derived geometry.
