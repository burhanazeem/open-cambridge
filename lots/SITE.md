# Project review, Cool Score and permit records

Open a parcel and choose **Try a project or check an exception**. The two worksheets use the selected parcel as a starting point. Editing a plan stays in this tab and leaves the parcel’s result unchanged.

* **Calculate a Cool Score** starts with the mapped lot area. It fills in the total open-space requirement only where the district screen supplies it. Try the City example or enter a landscape plan. Reset restores the parcel.
* **Check a proposed project** screens a new building, addition or change of use. Enter the area created or changed by that project. For an addition, enter percentage growth relative to the original footprint. For example, adding 600 ft² to a 1,200 ft² footprint is 50%.
* **Permit and project records** links to City files and selected City database fields. Check the decision, plan, affected unit, appeal status, conditions, dates and later amendments before interpreting any record.

The rule references use the City’s [Cambridge Zoning Ordinance](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance), [November 2026 Supplement 9](https://library.municode.com/downloadarchive/15643/489147). Pages refer to the PDF viewer. Sources checked December 25, 2026. The [current online code](https://library.municode.com/ma/cambridge/codes/zoning_ordinance) and [adopted amendments](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments) can change.

## Cooling and flood protection

For a concrete example, search **112 Berkshire Street**, map-lot 37-48. A lot area of 7,316.924 ft² with a 30% requirement gives a target of 2,195.0772 weighted ft². Two new canopy trees within 20 ft of a street contribute 1,960. Add 240 ft² of qualifying high planting in that band to reach 2,200. This is an example design. The GIS data cannot establish planting depth, tree health or a roof rating.

The [City’s climate resilience page](https://www.cambridgema.gov/cdd/zoninganddevelopment/sustainabledevelopment/climateresiliencezoning), [Cool Score guide](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/greenbuildings/climateresilience/march2024updates/2024mar_cool_score_guidelines.pdf) and [March 2024 example](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/greenbuildings/climateresilience/march2024updates/2024mar_coolscoresheetexample.pdf) explain the required drawings. The example produces 4,556.2 weighted ft² divided by 2,085.6 ft², or about 2.18. `test_cool.cjs` reproduces the sheet and tests every weight independently.

| Rule | Calculation and evidence |
|---|---|
| §§5.22.5, 22.92 and 22.97, pp. 90, 616–618 | Green Factor covers new buildings, additions increasing footprint by at least 50%, new surface parking and Green Building Projects. The standard took effect 90 days after adoption. Check the permit date, vesting and any special permit under §22.95. |
| §22.94.1 | Target = total lot or Development Parcel area × the greater of 20% and the required total open-space share. Confirm which lots, zoning rules and exclusions control. The browser allows corrections to both inputs. |
| §22.94.2 | Count qualifying trees once. Measure other qualifying features in ft². Split features into the two street-distance bands. The street includes its sidewalk. Within 20 ft, eligible contributions double except high-SRI paving, which gets zero there. Use current canopy spread. The understory rows omit exactly 10 ft, so the worksheet flags that gap in the instructions. |
| §22.94.3 | Divide weighted area by target. The ordinary minimum is 1. For preservation or rehabilitation with neither footprint enlargement nor building expansion, enter the existing score. The minimum becomes the lesser of 1 and that score. Blank sheets return no score. Calculations use unrounded values. |
| §22.93.1 | Separately check roof portions. For new roofs or replacement of **more than** half an existing roof, initial Solar Reflectance Index (SRI) must reach 82 where slope is below 2 in 12. Solar components and green roof area are excluded. Historic relief needs the specified certificate or adverse-effect determination. |
| §§5.16, 5.25.2(c), 22.82–85, pp. 87, 95, 613–615 | Flood resilience covers Green Building Projects and new foundations for new buildings or additions growing the footprint at least 50%. It also supplies one route to exclude below-grade area from gross floor area (GFA). The alternative under §5.25.2(c)(i) uses ceiling height below 7 ft. |
| §22.84 | Protect occupiable space to the 10% annual-chance elevation. Protect residential habitable space and listed critical equipment to 1%. For above-grade stories compare finished floor, for below-grade stories compare adjoining grade. Check effective permanent or passive barriers and flood recovery. Small entrances below the 10% level can qualify for recovery if they provide access up to protected space. At exact equality on the height test, seek review. |

`site_rules.flood_protection` accepts verified elevations in a common datum and an effective barrier height. It leaves equipment protection and missing elevations unresolved. `climate_triggers` assumes current, ordinary work. Earlier DPW approval with timely permits and continuous progress can retain older elevations under §22.83.2(b). Check the [DPW regulations](https://www.cambridgema.gov/-/media/files/publicworksdepartment/stormwatermanagement/floodviewerupdate2025/november2025finalregulations.pdf), [layer definitions](https://www.cambridgema.gov/-/media/files/publicworksdepartment/stormwatermanagement/floodviewerupdate2025/fv2025faqlayerdefinitions_final20251104.pdf) and [FloodViewer](https://www.cambridgema.gov/services/floodmap).

## Project thresholds

The project worksheet evaluates an ordinary, single-phase proposal under current rules. Choose homes, general office, retail, medical office, hospital, preschool or school. Housing can also be combined with general office or retail. The same gross-area input is used for several size tests. Where area definitions differ, run each affected test separately with the correct quantity. Enter new qualifying units and dwelling **net** floor area separately. Check prior work, common control, other uses and district-specific conditions independently.

* **Inclusionary housing.** Article 2 p. 40 and §11.203 pp. 197–201 use 10 units **or** 10,000 ft² of residential GFA, inclusive. Count qualifying construction, increases, conversions and occupancy after at least two years without residential use. Resolve the Development Parcel or adjoining land held in common control or ownership within the 12 months before or five years after the first permit application. See the [City plan form, p. 2](https://www.cambridgema.gov/-/media/files/cdd/housing/inclusionary/ihpplanform.pdf#page=2). Current projects generally reserve 20% of dwelling net area on site. Check comparable units, distribution, tenure, family sizes, affordability restrictions and any City-approved residual contribution. Voluntary participation can apply below both size thresholds.
* **Earlier approvals.** `affordable_area` accepts the special permit date, or building permit date if no special permit. December 1, 2016 through June 30, 2017 uses 15%. Earlier permits return unknown. Resolve any protected PUD amendments first. The family-sized unit calculation uses the market-unit ratio and, for townhouse or multifamily projects with at least 30,000 net ft², one unit per 6,000 required affordable net ft² rounded half up. The greater minimum controls.
* **Housing contribution.** Article 2 pp. 39–40 and §11.202 pp. 196–197 cover at least 30,000 ft² of listed qualifying nonresidential uses. Below 60,000 ft² total GFA the first 30,000 ft² are excluded from the initial basis. `incentive_basis` also handles later qualifying increases. Check municipal and government exclusions, former uses, same-use reconstruction with a permit within three years, and the rate applicable at the first building permit or payment if no permit is needed. The worksheet gives area only.
* **Affordable Housing Overlay (AHO).** The [AHO](https://www.cambridgema.gov/home/cdd/housing/housingdevelopment/aho) has its own eligibility, affordability, design and review requirements. It excludes Open Space districts. Approved qualifying projects are exempt from §11.203. Ordinary project results do not cover this alternative. For confirmed eligible projects, `aho_limits` implements §11.207.5.2 pp. 206–208. Supply the most permissive applicable district standards, including allowable permit and bonus standards, and fixed rear setback. Check square and front-lot-line corridor definitions on pp. 27–28. The parcel screen flags mapped street or overlay clues. It does not delineate the Elm–Windsor area or establish legal frontage. Confirm the three Map 81 exceptions, any adjoining taller building, pre-existing contiguous green area, area bonus, State Register preservation and abutting public space. Existing-building and parking modifications in §§11.207.5.3–6 need separate review.
* **Project Review.** §§19.22–23 pp. 448–452 distinguish a new single use at the threshold from a use change or subsequent permit **over** it. Mixed projects trigger when the sum of each use’s quantity divided by its threshold exceeds 1. In BA, BA-1, BA-2, CAM and MAS, 20,000 ft² of new nonresidential GFA can separately trigger a permit without a traffic study. For CAM and MAS confirm excluded Active Uses under §§17.707.1 and 17.807.1. The worksheet applies them only to the project review calculation. Verify district and public-way scope, parking exclusions, mixed uses, special districts, the 2000 common-ownership rule, prior five years of work, unbuilt permits, reconstruction credits and phased or grandfathered approvals. The Python `table_threshold` also supports bed, seat, acreage, parking and fueling quantities and automatically reviewed uses. Supply an automatic key only when that use is present. Unresolved categories, including the university parking inventory, require separate review.
* **Consultation and design.** §§19.42–47 pp. 462–469 and §§19.51–510 pp. 470–476 distinguish staff, public and Planning Board procedures. The worksheet checks the 2,000 and 50,000 ft² thresholds and the 25,000 ft² design trigger. Verify other consultation requirements including five new parking spaces, exterior alterations, special planning districts, residence-district public street distance and any Planning Board permit. `advisory_procedures` and `site_plan` accept additional facts. For change of use with site work, check §19.51.2(3) separately. Confirm the tree study, massing, setbacks, active façade, glazing, historic resources, equipment and open space. At 253 Walden Street the screen points to §19.44 and its incorporated agreement.
* **Green building.** [Article 22 review](https://www.cambridgema.gov/cdd/zoninganddevelopment/sustainabledevelopment/article22greenbldgrequirements) depends on work and permits. Check Article 2 pp. 37–38, §§10.49, 19.510 and 22.20. For covered new work or substantial rehabilitation of at least 25,000 ft², `green_requirements` handles LEED Silver below 50,000 ft² and Gold at or above it, Passive House and Enterprise Green Communities. Verify commissioning, including enhanced standards where offered, credentials, modeling and Net Zero Narrative. Check embodied emissions reporting for current covered projects at least 50,000 ft² without housing. Existing district rules may add requirements.
* **Green roofs.** §22.35 pp. 604–606 independently covers new structures of 25,000 gross ft² or more. Exemptions include AHO and buildings with a majority of units permanently reserved at or below 100% of area median income. Exclude areas steeper than 3 in 12, occupant or public space, parking decks, listed equipment, service access and code clearances. Of the remaining plan-view area, at least 80% must be green, biosolar or solar. Where listed uses account for at least half of GFA in a nonmunicipal building, use green or biosolar. Confirm any special permit reduction, payment and operation plan.

The parcel report displays conditional prompts using land-use labels, estimated floor area, location and linked records. Those clues alone cannot confirm the work, date or applicable permit path. Project and permit records never give a parcel a pass or mismatch.

## Data sources and matching

All additional inputs below were retrieved December 25, 2026. The City’s [FY2027 parcel inventory](../data/cambridge-parcels-fy2027.csv) and [address aliases](../data/addresses.csv) supply the keys. The runtime requires **both** assessor GlobalID and map-lot. Nonstandard and duplicate inventory map-lots are excluded.

| City source | Input records | Matched rows | Distinct parcels |
|---|---:|---:|---:|
| [DPW FloodViewer, promulgated November 4, 2025](https://www.cambridgema.gov/-/media/files/publicworksdepartment/stormwatermanagement/floodviewerupdate2025/fv2025_parcels_final20251104.pdf) | 12,953 | 12,492 | 12,492 |
| [Development Log, November 9, 2026](https://data.cambridgema.gov/d/p7te-amec) | 393 | 172 | 159 |
| [Article 22 review, December 16, 2026](https://data.cambridgema.gov/d/ay64-ymwq) | 156 | 123 | 115 |
| [Planning Board special permits](https://www.cambridgema.gov/specialpermits?viewAll=true) | 413 | 221 | 191 |
| [Board of Zoning Appeal, OpenGov, December 25, 2026](https://data.cambridgema.gov/d/urfm-usws) | 772 | 716 | 611 |
| [BZA, EnerGov 2013–2020, November 11, 2026](https://data.cambridgema.gov/d/hywr-5av2) | 1,084 | 952 | 763 |
| [BZA, legacy 1990–2013, November 11, 2026](https://data.cambridgema.gov/d/mytq-5qzr) | 4,207 | 3,035 | 2,195 |

**Flood.** `flood.csv` requires a unique map-lot in both sources and an exact nonempty CDD address or address alias. All 241 PDF pages and all data-row counts are checked. Each printed long-term flood elevation (LTFE) is compared with the higher 2070 projection from precipitation and sea level rise / storm surge. Values are elevations in feet above Cambridge City Base. A blank corresponds to N/A. Of 12,492 matches, 3,944 list both annual chances, 3,170 list only the 1% elevation and 5,378 list neither. The remaining 428 inventory features have no verified match. Neither N/A nor an unmatched parcel establishes safety. The 116 matched FEMA 100-year entries prompt separate review under §20.70. The effective July 8, 2025 maps, Flood Insurance Study and amendments control. The CSV records the physical source PDF page including the cover.

**Projects and cases.** `projects.csv` holds 5,219 leads on 3,351 parcels, including 4,703 BZA leads on 3,160. These are records across sources. One project may appear repeatedly or cover more than one lot. Development Log matches require both the published map-lot and an address match. Other sources require a unique address match. Normalize case, whitespace and ordinary street suffixes. Never expand a range or move a point to a nearby parcel. For BZA addresses remove the Cambridge postal suffix and explicit unit number. Mark the latter as a unit match. Skip damaged legacy IDs. Keep the application outcome, filing year when available and court appeal flag separately. Dataset workflow completion alone does not establish a granted decision. No applicant identity or narrative is included in the project table.

Examples worth checking are [PB-319](https://www.cambridgema.gov/specialpermits/pb319) and [BZA-1167668](https://www.cambridgema.gov/-/media/files/inspectionalservicesdepartment/bzadocuments/605concordavebza1167668documents.pdf) at 605 Concord Avenue. The latter concerns a veterinary clinic. At 112 Berkshire Street the [BZA-119814 application](https://www.cambridgema.gov/inspection/Calendar/-/media/18A0E0E298EA41A5B24E7A6FC9A282E8.ashx) illustrates why a unit match cannot establish relief for a whole building. Absence of a record can reflect address changes, boundaries, data coverage or strict matching.

## Reproduce and verify

Run from the repository root with Python 3.10+ and Node 20+. The offline tables are in this directory. Rebuilding the flood table also needs Poppler’s `pdftotext`.

```sh
python3 -m unittest discover -s lots -p test_site_rules.py
node --test lots/test_cool.cjs lots/test_project.cjs
python3 lots/site_rules.py --source-urls
```

To compare fresh source downloads with the snapshot, run the following. The CLI prints the exact query URLs, including selected fields and sort keys. The tests compare 840 project scenarios to Python and check both table digests.

```sh
inputs="$(mktemp -d)"
python3 lots/site_rules.py --source-urls | while read -r name url
do
  curl --fail --silent --show-error --location "$url" -o "$inputs/$name"
done
python3 lots/site_rules.py --flood "$inputs/flood.pdf" --check
python3 lots/site_rules.py --projects "$inputs/log.csv" "$inputs/article22.csv" \
  "$inputs/board.html" "$inputs/opengov.csv" "$inputs/energov.csv" "$inputs/legacy.csv" --check
```

`site_rules.py` pins the SHA-256 of the source PDF, each selected CSV and the sorted Planning Board case tuples. The City feeds are live. Changed inputs require fresh verification of versions, coverage, joins and sample decisions. Only after review, update the source hashes, omit `--check` to write the tables, update the output tests and rebuild the app data.

| Snapshot file | SHA-256 |
|---|---|
| `data/cambridge-parcels-fy2027.csv` | `bafab051bf88f0a732cda46656c9197ab91c3b03ac3e01d8a48daf79248d604a` |
| `data/addresses.csv` | `03c8946674c15fdea2a58bcfcee0fdb900da69e51824d5e72e46ea0fe6e4aa88` |
| `lots/flood.csv` | `1da3d0913ec33e14cac91216966bce5ffc57e085fb3d37315cf48dc7b40c5466` |
| `lots/projects.csv` | `9e48c95c2dfa037a0359715b0b203f21f786056ba34776f37c29795ca54e516f` |

## Solar panels and wind turbines

In **More site rules**, use this worksheet for one system. It relies on plans, permits and actual use. Its results stay separate from the lot screen. The sources below use [Supplement 9, §§22.60–75](https://library.municode.com/downloadarchive/15643/489147#page=606), pp. 606–612. Checked December 25, 2026.

### Solar access

* §5.23.1(e), p. 90 generally excludes solar elements ordinarily placed on a rooftop for direct sun from height limits. This exception only concerns those elements. Confirm [building permits](https://www.cambridgema.gov/en/services/buildingpermits), the building itself and any local historic review separately.
* §§22.62–63 cover systems converting sunlight for space heating, hot water or electrical power. For registration, the building permit must be at least one calendar year old. Every sun-exposed component must be at least as high as the **base district maximum minus 5 ft**. A 45 ft maximum gives a 40 ft minimum. The worksheet uses the permit issue date and defaults the review date to today in Cambridge. It flags the following February 28 for a February 29 permit.
* Table 5-1 heights only provide starting values. Check use, district boundaries and exceptions with the City. Enter the legal maximum and the height of the lowest sun-exposed component measured from the same grade. The GIS peak cannot establish either.
* Request the public solar registry from [Inspectional Services](https://www.cambridgema.gov/inspection/zoning/). The worksheet cannot verify registration, affected properties or actual shadows. Under §22.64 a special permit or variance requires the deciding board to consider impacts on registered systems. The ordinance offers no guarantee of continued sunlight. See §10.32, p. 187 and §19.33(6), pp. 458–459. The latter refers to §22.80, which now covers floods. The solar definition used here is in §22.63.

### Wind turbines

* Under §22.72, the Planning Board generally must approve turbine height and location by special permit. The turbine itself has no fixed height ceiling or minimum yard on that route. District yards still apply to accessory equipment unless waived. Verify special district and overlay rules separately. Prepare plans, elevations, context, laydown options, screening, equipment and operations details, maintenance, removal cost, noise and shadow analysis, and at least two views including a recommended street view. The Board considers visual effects, flicker, noise, vibration and open space as well as §10.43.
* §22.73 provides a limited exception. All equipment, including testing and monitoring equipment, must be in C-3, C-3A, C-3B or SD-6. Confirm the system serves only educational or instructional purposes as an accessory to the college uses in §4.56(c)(4–6), a related dormitory under (c)(8), or a qualifying public science education museum under (i)(2), pp. 78–79. Power may serve the institution. Confirm the principal use separately.
* The turbine must be building-mounted. Measure from the existing supporting portion to the highest point including upright blades, even on an overheight building. The limit is 40 ft. Above 10 ft, keep at least that measured turbine height from public street lines and boundaries of lots the institution does not own. At 10 ft or lower, §22.73.3(3)(b) removes this minimum. Apply (3)(a) separately at every height. Keep every turbine part 200 ft or more from residential structures outside the institution’s ownership and control. Exclude transient accommodations.
* Under §22.73.4 initial permits last at most two years. Request each two-year extension in writing before expiry. Confirm continuing compliance and no identified nuisance or hazard over the previous two years.
* §22.74 bars principal commercial power sales in residential districts. Occasional surplus sales or credits to the local utility and cooperative sharing across adjacent properties are distinguished. Confirm special district classification, particularly SD-6 where §17.61, p. 396 generally imports C-3 rules.
* Both routes require separate review of appurtenances, signs, lighting, finishes, combined noise, access controls and maintenance. Allow room to lower the turbine clear of city streets and neighboring lots in other ownership. Arrange inflation-adjusted removal surety based on an engineer’s estimate by permit issuance. The Board may waive laydown and surety requirements by special permit. Removal duties can arise from one year of disuse, more than 100 days of failure without substantial repair steps, or missed extension requests. After 150 days without removal the City may remove hazardous equipment at owner or operator expense. The worksheet does not certify these obligations or engineering safety.

Run `node --test test_energy.cjs` from `lots/` to check coverage of dates, registration thresholds, review triggers, district suggestions, commercial sales and both distance rules.
