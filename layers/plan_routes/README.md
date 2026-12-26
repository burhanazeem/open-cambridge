# Underground routes and overhead wiring from Cambridge plans

Open the [Broadway example](../../grid/#4,4~routes) or [look up from below](../../walk.html#point=3188,-3247~routes~beneath). Select a line to inspect its source. The ZIP links download City CAD archives. The PDF links open the relevant pages. In Walk, use **All** to compare these routes with water, sewer and drainage. The [River and Pleasant design study](../../examples/river-pleasant/) stays separate.

## Reading the results

These are historical drawing traces and proposals. Current location, installation, operation, ownership today and burial depth remain unverified. The evidence is horizontal. Walk uses flat ground and visually separated cylinders, with arbitrary depths and radii for these five categories. Gaps, crossings and apparent vertical ordering do not establish network connections, physical clearance or abandoned ends. This model is unsuitable for locating utilities or excavation.

The December 25, 2026 review covers 347 cells. Of these, 294 have at least one of the four utility reference fields, 250 link to candidate archives, and 248 link to at least one archive from which a DWG was parsed. The plan traces intersect 211 cells. There are 205 on-street entry points and six off-street views near grid edges. A drawing can extend into cells outside the street record that supplied its URL. An empty cell means the sources screened here did not yield a trace.

| Display layer | Traces | Cells |
| --- | ---: | ---: |
| Electric | 1,333 | 129 |
| Gas | 1,528 | 193 |
| Comcast | 31 | 7 |
| Verizon | 75 | 14 |
| Other telecom | 853 | 116 |

The [cell ledger](../../grid/route-coverage.csv) counts intersecting records. A single trace can span multiple cells, and separate drawings may describe the same installation. The 3,820 traces include five dashed proposals. Turning off **Include inferred burial** leaves 2,733 traces in 208 cells. The 1,087 inferred records have a separate overhead layer or, in the case of New Street, a gas line without an explicit burial label. [Conduits](../../grid/#4,8~routes~ducts) isolates 341 records in 52 cells with explicit duct or conduit evidence. This subset does not establish which cables occupy a duct.

## Review of the 194 original gaps

All 2,332 original geometries and IDs in [PR 95](https://github.com/burhanazeem/open-cambridge/pull/95) are preserved. The [gap ledger](../../grid/gap-review.csv) covers the other 194 cells, of which 143 have named streets, 142 have utility references and 100 link to parsed CAD archives. The review added 1,488 plan traces across the city. It placed traces in 58 previously unserved cells, including three where burial is entirely inferred. Of the remaining 136 cells, 51 have no named street, four have archive records only, one has no matched lead, and 80 have no usable alignment in the reviewed materials. These categories describe the review, not the actual presence of infrastructure.

- All 35 new Verizon and 14 new Comcast records are in cells already served by some plan geometry. They include the [Broadway duct banks and other carriers](broadway.md), [six Vassar runs](providers.md) with [two of those described separately](extra.md), and dashed proposals on Leighton Street and Glassworks Avenue. The design drawings do not prove installation. The unexpanded COMC and VRZ callouts on River and Memorial remain under Telecom. No extrapolation to the rest of a street or a provider footprint was used.
- [Other plan sheets](additional.md), [Irving and Scott](irving.md), [Montgomery and New](gas.md) and [Memorial Drive](memorial.md) document registration and individual alignments. **Archive** keeps [13 circa 1920 traces](historic.md) and three 2013 bridge crossings separate. These 16 records intersect 11 cells. Bridge crossings use a diagrammatic depth solely to keep them visible in the cutaway.
- The [drawing review](../../grid/drawing-review.csv) lists 2,424 additional links in 138 of the original gaps. We read 364 of 366 ZIP directories, screened text and metadata on 185 pages of 176 PDFs from 138 of 141 attempted sources, and [visually checked 47 linked files](sheet-checks.csv). The checks overlap. A further 1,943 files are catalogue entries only. Text screening does not read image-only annotations. The sheet log also includes one unmatched reference. [Hearing leads](../../grid/hearing-leads.csv) preserve street-level proposals and references to existing ducts for follow-up. They supply no geometry.
- The [record ledger](../../grid/trace-sources.csv) joins IDs, evidence, layers, affected cells and drawing links. `routes.cells` indexes every record. `coverage.counts` excludes records with `archive` set. The separate `direct`, `ducts` and `archive` entries hold filtered counts and viewpoints. Missing `direct` means the filter has no effect.

## Overhead wires

Open [Grozier Road in 3D](../../walk.html#point=-8186,853~fixtures~wires) or the [wire map](../../grid/#-10,-1~wires). The [survey checks](wires.md) found 420 spans totaling about 41,323 ft across 82 cells. The [347-cell inventory](../../grid/wire-coverage.csv) covers 1,689 known GIS poles and 353 further survey pole positions. Unknown GIS types and tree attributes cannot establish a support. In Walk, a single suspended cable uses a 29 ft illustrative attachment height. The model preserves the actual line endpoints separately from the display attachment points. No service drops, count of conductors, voltage or current connectivity are inferred.

## Check the evidence

- [Official drawing index](https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/31) and [City map configuration](https://www.arcgis.com/sharing/rest/content/items/82b6f93d150342ecb9643c37f1ca0db4/data?f=pjson). Electric, HistoricGas, Comcast and Verizon fields are street-level reference codes. Only an actual line in a drawing supplies vertices. The index also links separately to municipal archives.
- [Broadway, Prospect to Portland](https://www.cambridgema.gov/TheWorks/documents/BroadwayProspectToPortlandSurveyBase2012.zip). The drawing names NSTAR electric, NSTAR gas, Comcast and Verizon. Use the CEA-UTIL layer names and corresponding UG_ELEC_LINE, GAS_LINE, UG_FIBER_LINE and UG_TEL_LINE styles. The same DWG occurs in a second archive. The [Broadway utility sheet](https://www.cambridgema.gov/TheWorks/documents/Broadway20120412UT-1.pdf) provides visual context.
- [Alewife](https://www.cambridgema.gov/TheWorks/documents/Rte2atRte16_SurveyBase2014.zip). Underground CATV entity 8A62E carries three inline Comcast labels, handles 8A62F, 8A630 and 8A631. The other cable paths retain their original uncertainty.
- [North Point](https://www.cambridgema.gov/TheWorks/documents/9609-9424.zip). Drawing 9424.dwg has a proposed Verizon duct bank on layer prop_rev. Note FF85A and entity 104226 agree on the endpoint within 0.01 ft and the 126 ft length within 0.5 ft. The model omits the 31 ft stub beyond the sidewalk. No installation is implied.
- [Inman Square](inman.md) describes 16 manually traced existing-condition records on two pages. [Concord Avenue](concord.md) describes 20 historical traces and two proposed gas lines from three pages. Preserve their separate coordinates, including the 4.35 ft difference near the proposed tee. The registration residuals measure sheet alignment only.

## How the screen works

The [archive ledger](../../grid/route-cad.csv) preserves the GeoIndex object IDs, direct links, available SHA-256 hashes, archive member names, screening state and accepted record counts. The snapshot used the CAD field and ZIP names suggesting existing conditions, surveys, utilities, Verizon, Comcast or gas mains. The initial 20 MB archive pass was extended to 70 MB on selected additional files. Up to four of the largest eligible DWGs under 46 MB were examined per archive. Of 306 candidate archives, 247 yielded 539 parsed DWG members with 280 distinct hashes. Another 44 had ZIP directories screened only, eight had no eligible member, and seven downloads failed. A parser message can indicate unsupported content. Successful parsing covers supported entities only. This is a partial screening of the City's records.

The initial 50 CAD drawings and five PDF pages were supplemented by a second screen. Filename years are reference hints. Survey and commissioning dates need separate evidence. No date is assigned without a recognizable year. Automatically read CAD IDs end in the entity handle. Reviewed records keep source handles in the metadata or notes. The compressed pack includes the drawing name, record IDs, drawing and archive hashes, layer, line style and evidence basis.

1. Use native Massachusetts Mainland State Plane survey feet. Check the drawing against Cambridge GIS hydrants, inlets and manholes, or midpoints of water, storm or sewer runs against the corresponding GIS lines. Count distinct GIS matches within four feet. Require at least six and a median among these matches of two feet or less. These checks test drawing alignment only.
2. Match specific visible layers and line styles. Exclude overrides, symbols, text, buried-service labels without paths, overhead wiring, abandoned layers and external-reference definitions. Annotation evidence applies to the identified geometry only. Additional named carriers and unassigned telecom are grouped in Telecom.
3. Read open lines and polylines and sample bulged segments as circular arcs. Keep the original horizontal geometry. Screen for a street corridor using six points at even intervals along the line, a maximum offset of 40 ft and a median offset at most 28 ft. Require a 35–6,000 ft run, endpoint span at least 70% of its length, and approximate alignment with the nearest street. This reduces short service branches and removes some genuine crossings. The dimensioned North Point proposal and manually reviewed PDF traces use their own drawing limits.
4. On the second pass, include additional layer aliases and registration controls identified in `survey.py` and `build.py`. For bends and short intersections that fail the street test, require samples every six feet within 2.5 ft of road, sidewalk or bridge polygons. The minimum run for this test is 22 ft, or 12 ft for named lines or individually reviewed Anderson Bridge callouts. The extra automatic screen targets the original gaps, provider records and conduit layers. Reject overlaps above 78% within 1.5 ft across drawings, preserving distinct annotated runs and documented parallel lines.
5. Suppress duplicate shapes, substantially overlapping CAD copies and CAD runs largely duplicating the manual traces. Preserve separate parallel runs and unresolved gaps. Clip at the city boundary, store tenths of a foot east and north from (761000, 2963000), and intersect each line with the same 256 m cells as the [street grid](../../grid/README.md). Never turn reference streets into utility routes.
6. Preserve original installation uncertainty. For display only, center depths in feet are 2.1 for Comcast, 2.85 for Verizon, 3.25 for Telecom, 3.65 for electric and 4.45 for gas. Measured endpoint and diameter fields stay null. Proposed geometry uses six-foot dashes and three-foot gaps.

## Rebuild the selected sources

Use the project Python 3.13 environment, Node 24, curl and the boundary cache from the [grid rebuild](../../grid/README.md). Run from the repository root with a fresh scratch directory. The optional parser runs offline on the downloaded DWGs. The web viewer has no dependency on that parser.

```sh
mkdir -p ../route-work
npm install --prefix ../route-work --ignore-scripts --no-audit --no-fund --save-exact @mlightcad/libredwg-web@0.10.1
python3 -m layers.plan_routes.fetch ../route-work
python3 -m layers.plan_routes.build ../route-work/set ../inputs --out ../review-routes
python3 -m layers.plan_routes.validate_wires ../route-work/set grid
node --check grid/atlas.js
python3 check_project.py --viewer
```

The fetcher reproduces the selected sources in the pinned ledger. Use `--sample` for Broadway only. The full build requires all selected inputs. Changed hashes stop the download process for review. The local JSON inputs preserve individually reviewed geometry. The drawing and hearing inventories are pinned review snapshots. Compare all regenerated files with their copies in `grid/` before replacing them. Regenerate Walk with `python3 street_build.py` after viewer changes.

Credit City of Cambridge Public Works, GIS, Water and the survey teams named in the source sheets. No original CAD archives or complete plan sets are bundled here. Public access does not establish redistribution rights. Review terms, scope and privacy before publishing derived geometry.
