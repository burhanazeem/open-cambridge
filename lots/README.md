# Every Lot

**Would the same building fit under Cambridge zoning today?** [Open the map](index.html), start typing an address, or choose **List**. A street name brings up the full street. Choose **All findings** to see specific mismatches or measurements awaiting verification. You can download just that selection.

This tool compares the recorded use and mapped buildings with selected new-construction rules. A tax parcel may be part of a different legal lot. A building that falls short of a current requirement can be entirely lawful. For a specific decision, confirm the survey, occupancy, permits, applicable dates and governing law with [Inspectional Services](https://www.cambridgema.gov/inspection/zoning/).

## Try it

| Address | What to look for |
|---|---|
| [8 Rockingham St](index.html#F_761436_2955031) | Front 6 ft against about 8 ft after averaging adjacent setbacks. Side 1.6 ft and rear 2.3 ft against 5 ft. Select each measurement to find its rule, then highlight the line on the map. |
| [6 Harrington Rd](index.html#F_755629_2969907) and [8 Harrington Rd](index.html#F_755631_2969872) | Both houses have about 3 ft on the narrow side. Only number 6 clears both parts of the paired-yard exception in the model. [Check the arithmetic](DIMENSIONS.md). |
| [648 Cambridge St](index.html#F_767688_2960762) | CAM-6 and C-1 cross the same parcel. Show the 25 ft band to see the distance test. Verify the 1981 ownership and the rule for each part. |
| [102 Western Ave](index.html#F_762182_2958221) | Two yard flags. The front distance also warrants attention, but one neighboring building crosses an assessor line. The screen leaves the front average open. |

Under **Test a plan**, explore the yard exceptions for a dwelling on a single-frontage residence lot, try the existing-building questionnaire, check proposed open space, calculate the Cool Score or enter project quantities. Additional sheets cover paid stays, signs, lighting, hens and bees. In **Use lookup**, pick an activity and expand the parking and loading schedule. Changing a worksheet never changes the citywide data. A new parcel starts with fresh inputs.

## What the categories mean

| CSV code | Map label | Decision |
|---|---|---|
| `flag` | Possible mismatch | At least one comparison still raises a concern after the applicable modeled exceptions and evidence checks. Other issues can remain unresolved. |
| `review` | Needs review | No retained flag and at least one important missing fact, boundary question, unresolved principal test or insufficient positive evidence. |
| `match` | No mismatch found | At least three passes and no unresolved core use, height, story, FAR, spacing, frontage, yard, active-use or applicable building-limit comparison. This says nothing conclusive about open-space eligibility, accessory buildings, flood protection, cooling or prior approvals. |
| `outside` | Other land | Assessor right-of-way or water feature retained for completeness. |

Each row in a lot report is a separate comparison, condition, record lead or question. `pass` means that one modeled check cleared. `info` is context, an optional route or a project trigger. `review` asks for missing evidence. A reference difference is a yard, height, unbuilt or permeable share, or estimated FAR outside its comparison range on a **review** row. It can coexist with other, stronger flags. Clipped buildings frequently touch a parcel edge at zero feet. The verify filters preserve those comparisons without counting them as established shortfalls. Counts overlap by reason. Never add them to count lots.

See [the exact aggregation](screen.py) and [current totals](coverage.json). All 12,920 source rows have an outcome. The 935 split rows include 13 outside the lot screen. Among the 922 other splits, four have no mapped district exceeding half the lot. The checker never assigns a split parcel a conformance decision from its largest district alone.

## Sources and date

Reviewed December 25, 2026 against the City of Cambridge [Zoning Ordinance and article index](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance), [November 2026 Supplement 9](https://library.municode.com/downloadarchive/15643/489147) through Ordinance 2026-06, [zoning maps](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/maps) and [Massachusetts General Laws c. 40A §6](https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section6). The article links open the publisher's current text. Page numbers count from the cover of the November full PDF. Check [subsequent adoptions](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments), effective dates, the City Clerk and state law. The December amendment proposals are excluded.

The base inventory is the December 23 Open Cambridge [parcel snapshot](../data/cambridge-parcels-fy2027.csv). [Source dates](../data/source-dates.csv) identify the City's individual revisions. The FY2027 assessment parcel layer was revised September 29, CDD land use July 28, base zoning October 5 and overlays March 2, 2026. Those dates describe the layers, not when every building was inspected. [District intersections](../data/parcel-district-intersections.csv) preserve smaller contacts. [Building evidence](../buildings.md) describes city identifiers and measured heights. [Site notes](SITE.md) document the separate DPW FloodViewer PDF and four sources of project and permit leads. A file match never establishes that relief was granted, recorded, exercised, still effective or applicable to this footprint.

## What is encoded

This is a coverage guide for all 23 articles. Each entry distinguishes computations from prompts. Many provisions require a plan, an application, a ruling or a dated chain of prior approvals. No exhaustive legal interpretation is claimed.

| Article and PDF pages | What runs | What still needs evidence |
|---|---|---|
| 1 · 23–26 | Defines scope of the new-work comparison and edition | Effective date, severability and conflicts |
| 2 · 27–48 | Lot lines, grade, stories, open-space categories and defined project measures used by individual tests | Legal lot, grade survey, occupancy and exact exclusions |
| 3 · 49–52 | District intersections, majority, portion areas and 25 ft distance band | Governing map, single ownership on June 29, 1981, relative restrictions, use and any approval |
| 4 · 53–86 | [Use tables](USES.md), 140 activity rows, conditional notes, institutional matrix and selected accessory and rental tests | Legal activities by floor, exemptions, original uses, discretionary findings and rental evidence |
| 5 · 87–116 | [Dimension tables and exception logic](DIMENSIONS.md), FAR, frontage, yards, height, coverage, spacing and open-space ledger | Projection eligibility, true wall planes, protected walls, floor areas, roof profile and finish materials |
| 6 · 117–160 | [Parking, loading and bicycles](#parking-and-loading), project report trigger | Plans, access, vehicle inventory, design, mixed activities, permits and curfews |
| 7 · 161–172 | [Signs and lighting worksheet](SIGNS.md), identification signs and selected business limits | Actual signage, frontage, location, lighting and exemptions |
| 8 · 173–178 | [Seven existing-use and building scenarios](EXISTING.md), including local and state timing issues | Lawful baseline, abandonment, work scope and actual decisions |
| 9 · 179–182 | Certificate triggers, nonconforming substitutions, permit and project leads and filing questions | Official records, completeness and enforcement |
| 10 · 183–192 | [Public notice worksheet](procedures.js), selected board and relief pathways, original decision conditions | No variance, appeal deadline or discretionary grant inferred |
| 11 · 193–222 | [Housing, AHO and incentive thresholds](SITE.md), [quick-service and cannabis worksheets](USES.md) | Affordability covenants, related projects, exceptions and program approval |
| 12 · 223–230 | Identifies planned-unit route and flags required decisions | Development parcel, approved plan and amendments |
| 13 · 231–334 | Mapped PUD subdistrict routes and selected standards | Plan-wide allocation, executed agreements, staging and public benefits |
| 14 · 335–360 | MXD and associated district use checks and plan prompts | Kendall Center development rights and approved boundaries |
| 15 · 361–372 | Cambridgeport use and district screens | Site-specific approved plans and allocations |
| 16 · 373–378 | North Point residential, office and retail paths | Prior use, plans and phased development |
| 17 · 379–444 | Special district substitutions, seven corridor schedules, frontage type, 85 ft cut, upper stories and active uses | Historical frontage, floor plans, storefront design, plan amendments and Porter Square approval |
| 18 · 445–446 | Prompts to retrieve traffic mitigation and construction plans | Conditions, implementation and continued compliance |
| 19 · 447–476 | [Project review, traffic and consultation thresholds](SITE.md), including different treatment of changes of use | Aggregation, exemptions, previous permits, design and traffic findings |
| 20 · 477–584 | [Overlay routing](USES.md), selected heights, transitions, square rules, floodplain and district checks | Exact subdistrict, individual parcel history, design, environmental and special permit findings |
| 21 · 585–596 | Flags potential transfer areas | Recorded sending and receiving rights, quantities and title |
| 22 · 597–618 | [Cool Score, roof, flood, solar, wind and green-building tests](SITE.md), project review thresholds | Planting, finish and elevation surveys, materials, exclusions and certification |
| 23 · 619 onward | [Urban agriculture worksheet](GARDEN.md), hen and bee permits, location and enclosure limits | Actual activity, screening, health approvals and site conditions |

Some detailed functions in the rule modules accept verified proposal facts only. The batch run never invents these facts from the year built or current parcel totals. Read the linked guides for Python-only tests and the assumptions of each worksheet.

## Geometry and evidence

1. Read the [public source layers](../sources/) in Massachusetts Mainland State Plane, EPSG:2249, in US survey feet. The assessor GlobalID identifies a parcel. The location ID opens a map view. Physical building row and city ID together identify an outline in this snapshot. Keep all holes and separate components. The browser sees simplified local decifeet only after the comparisons run.
2. Intersect each footprint with the parcel. Omit sub-square-foot contacts. Include clipped fragments in the ground union. Do not assign a primary building from a very thin overlap. Any retained principal crossing beyond numeric noise puts that parcel in review, including cases where most of the house is on this parcel. Use all mapped principal buildings for the closest wall. Keep outbuildings separate. Link stories and dates only on supported single-building matches. A GIS peak is a proxy for roof height.
3. Use shared boundaries and nearby named centerlines to infer fronts. Require an outward-facing, roughly parallel street within 80 ft and at least 4 ft of inferred street edge. Count each distinct frontage separately. A through lot can have two fronts. The remaining edges are sides on multi-street lots. Interior lots, irregular rears and uncertain angles need a survey. This heuristic cannot resolve every access easement, private street or legal building line.
4. Measure to the nearest principal outline. The front average requires a usable same-street neighbor on each side. Paired-side reductions also check distances to mapped buildings on abutting lots, including outbuildings. A five-foot inward and outward buffer is a sensitivity test for narrow projections. It cannot tell whether a feature is legally exempt. The corridor screen uses the most restrictive front margin and checks a separate line beyond 85 ft where applicable. The link on a rule card draws only the segment that matches its displayed measurement.
5. Keep small district contacts as notes under the [base data screen](../README.md). In split districts intersect the lot and building union with each district. For a mapped majority, intersect each other portion with a 25 ft buffer around the majority portion. This illustrates only geographic reach. It cannot establish a less restrictive provision, qualifying ownership or permission to extend the use. Four split building lots have no majority. Tiny display features can vanish in simplification.
6. Union all building footprints before subtracting driveways and paved parking to avoid double subtraction. Unbuilt ground and the residual after paving are proxies for different open-space questions. On single-district C-1 parcels with a main building, search the three largest remaining ground components. Try placing a 15 ft square near an inscribed-circle center using the street or longest edge as an axis. Grow faces on a half-foot grid, retaining a rectangle only when the unsimplified ground covers it. The result illustrates one possible area. The search can miss suitable spaces. Verify the location on a site plan. The [open-space worksheet](DIMENSIONS.md) also allows qualifying roofs, decks and patios.
7. Keep near ties in review. Typical screening margins are ½ ft for yards, 1 ft for frontage and 3 ft for height, with additional checks for projections, flood adjustments and conditional heights. The ground and permeable estimate filters use a ½ percentage point margin. These choices limit false precision. They confer no legal tolerance.

## Parking and loading

Use **Use lookup → Parking, bikes and loading** to try Article 6. The [schedule](transport.py) crosswalks 126 of 140 activities to a direct rate or a choice of facilities. The remaining 14 require classification. Read pp. 127–141, 148–149 and 152–159 of the November edition. The activity and parking tables do not always number uses the same way. A rate never authorizes an excluded use.

* §§6.31–36 set zero minimum accessory car parking and retain maximums. Choose the correct grouped column, calculate a cap on a single use and round halves up. Unknown cells, special approvals, fleet vehicles, accessible parking, permitted commercial uses in BA-3 and Open Space require separate attention. The Cambridge Street and Massachusetts Avenue districts use Business A under §§17.706 and 17.806 with a separate Planning Board loading waiver. Check project history for the parking report.
* §§6.70–83 assign a first bay, a second bay and further increments by group. For group F, 100,000 through just under 300,000 ft² gives two bays. For an eligible expansion use the incremental floor area. Confirm multiple-use aggregation, campus treatment, access, location and design separately.
* §§6.103 and 6.107 distinguish exemptions, separately rounded bike rates, outdoor area, school seats, sleeping rooms, beds, cars and homes. A 21-home multifamily building needs 22 long-term and 3 short-term spaces on the assumed facts. Check the separate 20-space length rule. When activity is uncertain, the lot screen omits the numeric schedule. The worksheet assumes one new building on one lot. An alteration has its own 15% and exemption tests.
* [Context checks](context_rules.py) show estimates for a few unambiguous CDD activity classes only. They use a gross-area approximation. [Browser calculations](transport.js) use your project inputs. Verify current cross-references, table footnotes, institutional programs, street design, commercial vehicle requirements, physical specifications and all discretionary decisions before relying on them.

## Certificates, hearing notices and decisions

Under **More site rules** use **Occupancy, permits and notice** to identify certificate issues under §§9.21–25. The nonconforming substitution branch tests the two identified use paths and the additional area, volume and violation limits. The Superintendent must make the determination.

For a variance or special permit hearing under §10.42.1, check every frontage and the actual installation. The worksheet tests distance from the street, dimensions, type size and 14 days of notice. It counts whole 500 ft increments above 200 ft and asks for clarification of partial increments. City-issued panels, the site plan, visibility, contents, posting through decision filing and prompt removal all require evidence. The special permit record can impose stricter yards than the base table. Inspect any approved traffic and construction program under §§18.10–20.

The variance standard and exercise period in the local text differ from [Massachusetts c. 40A §10](https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section10) as amended effective July 1, 2026. Also check [§9](https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section9) on special permits and [§16](https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section16) on repetitive petitions. Appeals, special legislation, tolling, specific conditions, extensions and commencement evidence can change the result. The worksheet does not calculate filing deadlines or infer that a permit is valid or expired.

## Reproduce the release locally

From the repository root, use Python 3.13, Node 24 and the pinned project dependencies. A browser with gzip DecompressionStream support can open the bundled page directly. No service, account, external map tiles, API key or geocoder is required. Source links require an internet connection.

```sh
python3 -m pip install -r requirements.txt
python3 lots/build.py --check
python3 -m unittest discover -s lots -q
node --test lots/test_*.cjs
npm ci --prefix viewer --ignore-scripts --no-audit --no-fund
python3 check_project.py --viewer
python3 -m http.server 8000 --bind 127.0.0.1
```

With Chrome and `playwright-core` available, the optional `node lots/browser-smoke.cjs` test opens the local HTML offline. Pass the exported HTML path as an argument to test the single file instead. It checks example parcels, address aliases and IDs, filters, keyboard controls, printing hooks, article navigation, worksheets, download contents and layouts from 320 to 1,420 px. The ordinary project suite does not need a browser.

Open [the local map](http://127.0.0.1:8000/lots/). To rebuild the data and export a self-contained page, one record per parcel and the full comparison table, run the following.

```sh
mkdir -p /tmp/every-lot
python3 lots/build.py --standalone /tmp/every-lot/Every-Lot.html \
  --csv /tmp/every-lot/Every-Lot.csv --checks-zip /tmp/every-lot/Every-Lot-Checks.zip
```

The zip contains the long CSV, the coverage audit and the source notes. Join on `parcel_globalid`. The summary columns distinguish flagged comparisons and unresolved reference differences. In the detailed CSV, `status` applies to that row, `screen` to the lot. The same rule family can appear multiple times, especially for permit records and district portions. `page` is a PDF page, and `url` is a supplemental link when available. For records, follow the actual case or project link.

[The builder](build.py) compares the decoded data with the checked-in version, avoiding compressor differences. A temporary measurement cache from `python3 lots/geometry.py /tmp/measure.jsonl.gz` can speed repeated rule changes via `--measurements /tmp/measure.jsonl.gz`. Regenerate it for every geometry or input change. Always run a final uncached check. Without geometry dependencies, the ordinary project suite still verifies every parcel, every displayed distance, status consistency, the compiled lookup and the worksheet tests. Synthetic geometry tests require the pinned packages.

For an ordinance change, first establish the adopted text, section, effective date and transition rules. Review the incorporated district rows, exemptions and cross-references. Add boundary tests and representative parcels. For a GIS refresh, revisit row identities, dates, duplicate addresses, district slivers and record matching before changing expected counts. Rebuild from source and inspect the deltas in [coverage.json](coverage.json). Follow [the contribution guide](../CONTRIBUTING.md) for source review, publication and the release inventory.
