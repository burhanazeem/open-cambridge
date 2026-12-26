# How to read a use comparison

A city land-use label is a clue to the activity on a parcel. To answer a question about a particular building, check the approved occupancy, which floors each tenant uses, the exact district boundaries, and the decisions covering the property. The lot report asks how the recorded activity compares with the rules for new work. Existing lawful uses may continue under Article 8. A difference on this screen cannot settle legality.

## Try three cases

The [parcel rows](../data/cambridge-parcels-fy2027.csv) are from the December 23, 2026 snapshot. Use the GlobalID to reproduce the join. A map and lot number or address can change.

| Parcel | Why the first answer can change |
| --- | --- |
| 23 Cambridge Parkway, 9-31, `{305C7C4E-BF6E-4C17-B8A7-F9ACECD51EBD}` | CDD code 300 suggests a hotel. Look up §4.31.1.b in C-3A. The grouped Residence column says SP. Footnote 7(b) allows this use by right in C-3A. A PUD-2 contact still calls for the approved plan and a check of the boundary. |
| 1868 Massachusetts Avenue, 177-34, `{58E85D9B-D411-4B81-8485-124395B2323F}` | Also coded 300. The parcel spans MAS-12A and C-1, and the PUD fields disagree. Section 17.803.1(c) lists hotels in the Porter Square PUD. Confirm the building location and the controlling development parcel. MAS-12A alone cannot establish that permission. |
| 1008 Massachusetts Avenue, 121-114, `{EB8242EB-DF3A-47E5-B6E3-D316FE91A0FF}` | CDD code 0112 describes housing with commerce on the ground floor. The parcel spans BB-1 and C-1. A count of 72 units says little about the shop. Check every activity, the applicable retail limits, and the first 45 ft along Green Street under §4.27.2. |

## Source and date

* The [City of Cambridge zoning ordinance](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance) and [November 2026 Supplement 9](https://library.municode.com/downloadarchive/15643/489147) were checked December 25, 2026. Page references below count from PDF page 1, including the cover. The table of amendments on pp. 639–640 includes the two corridor districts, the 2026 institutional amendment and both September active-use changes. The [City's adoption register](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments) lists these separately. The register and amendment table date 2026-06 to September 14, while the cover says September 19. Verify controlling dates with the City Clerk before comparing an earlier application.
* City GIS [FY2027 land use](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_landusefy2027) was revised July 28, 2026. The source DBF field `USE_DESCRI` helps distinguish a warehouse from a shop even where the broad label says commercial. Keep leading zeroes in use codes. A classification cannot identify every tenant, every accessory use, operation dates or a legal zoning lot.
* The City's [base districts](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_zoningdistricts) were revised October 5, 2026 and [overlay districts](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_zoningoverlaydistricts) March 2, 2026. See [layer dates](../data/source-dates.csv). Map contacts indicate where additional review may be needed. Check the [official maps](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/maps), including subdistricts and street alignments.

## Three ways to look up a use

[The Python module](use_rules.py) keeps the ordinance schedules separate from the comparison against a parcel.

| Function | What it answers |
| --- | --- |
| `table_status(zone, section)` | The literal §4.30 symbol on pp. 62–68. All 140 live rows and 10 printed columns expand to 3,920 district and activity pairs across 28 districts. The two unlettered residual rows are `4.35.other` and `4.36.other`. Deleted rows have no cell. |
| `use_status(zone, section)` and `table_notes(zone, section)` | The lookup applies explicit substitutions and shows conditions for verification. It also classifies all 140 activities in each of the seven CAM and MAS districts from §§17.703 and 17.803, pp. 422–424 and 432–433. These are separate lists with their own permit routes. |
| `evaluate(parcel)` | Selects a likely principal activity from the source data and adds applicable district, overlay and planned-development checks. Some source codes can represent several activities. A shop, food service, school, mixed-use building, research facility or parking operation can need a more precise classification. |

Under §§4.11–4.13, **Yes** is a by-right listing, **SP** requires the Board of Zoning Appeal and **PB** requires the Planning Board. **No** means the selected route excludes the activity. **Review** indicates a conditional result or missing evidence. A missing cell returns `None`. Permission to use a building and qualification as a ground-story active use are separate. A general office in CAM-6 illustrates the difference. It is listed by right in §17.703.1(f), and counting it as active requires a separate finding under §17.703.3(g).

The notes summarize material exceptions in §§4.20 and 4.40 on pp. 53–61 and 69–75. Check the actual text, particularly where older references conflict. Footnote 7 appears against lodging houses but addresses hotels. It omits C-1A and C-3B from its named hotel routes. The §4.28 studio district lists differ. Footnote 1 follows BA-3 in a grouped heading, read with §5.40(20). An apparent exemption still requires confirmation that the activity and site qualify.

## District and overlay checks

| Ordinance | What the lot screen does | What remains to verify |
| --- | --- | --- |
| Institutional uses, §§4.50–4.58, pp. 75–82 | In C-1, consider the 36 institutional categories, inside or outside the overlay, and three lot histories. For activities that can be identified, display the alternative results. | Confirm education or religious protection, category and ownership. Use the strictest applicable lot status. Look back 24 months for vacant lots. Check §4.51 authority and any required findings. |
| Planned units, Articles 12–13 and §17.808, pp. 223–335 and 442–444 | Recognize all 15 mapped PUD codes, including the subdivisions of PUD-3 and PUD-4. Give the development-site test and relevant ownership, frontage, plan or public-benefit conditions. | Obtain the approved plan and any modification. One assessor parcel can be a small part of a qualifying development. No individual parcel fails solely because it is smaller than a plan-wide minimum. |
| MXD, ASD, CRDD and NP, Articles 14–16, pp. 336–378 | Check dedicated use lists for selected mapped uses. Show the district floor-area ledger, open space, height or street-specific checks where applicable. | Verify controlling site plan, remaining allocations, public use of open space, easements, and building dates. |
| SD-1 through SD-15, Article 17, pp. 379–421 | Route all 18 mapped district labels to district-specific rules. Examples include SD-3 lot area and width, SD-8 front yard and SD-5 and SD-11 Memorial Drive yards. SD-2, SD-9 and both SD-10 variants refer residential dimensions to C-1. | Check permit history, subareas, conversions, transferred floor area, commitments, phasing and shared open space. SD-8A starts with IA-1 uses and C-1A dimensions. See [dimensional checks](DIMENSIONS.md). |
| Cambridge Street and Mass Ave, §§17.700–17.800, pp. 422–444 | Separate by-right, special-permit and Business B fallback uses. Show active-use and Cambridge Street formula-business checks. | Check approved tenant, front door, location, operation, permit findings, qualifying frontage and the precise district portion. |
| Article 20, pp. 478–581 | Split compound GIS names and combine overlapping contacts. Route both squares, East Cambridge, transitions, parkways, pathways, Alewife, Prospect Street, Memorial Drive, mixed-use residential, Lesley Porter and basement conversions to separate checks. | Verify the precise area covered, applicable route and waiver. For example, the Quadrangle route displaces Parkway standards. Check §20.63.3 for a principally one-, two- or three-family residence. A conversion under §20.620 needs building-level evidence. |

The combined [screen](screen.py) holds comparisons for review where a plan, split or material overlay might change them. Optional basement conversion, residential lots in the mixed-use residential overlay, a supported small-home Parkway exception and ordinary noninstitutional activities in an institutional overlay receive narrower treatment. A worksheet entry describing a limit without a measured value is a review prompt. The screen cannot establish compliance with a district-wide agreement or a discretionary board finding.

## Evidence that can change a result

These inputs are available to Python callers. The citywide run leaves unverified details open. The browser lookup uses the district and activity, without assuming individual application facts.

```python
from use_rules import institutional_status, table_status, use_status

assert table_status("C-3A", "4.31.1.b") == "SP"
assert use_status("C-3A", "4.31.1.b") == "Yes"
hotel = dict(eligible_area_pct=50, all_vehicle_entries=True)
assert use_status("C-2", "4.31.1.b", hotel) == "Yes"
assert institutional_status("c.8", inside=False, lot_status=3) == "No6"
```

* For hotels, measure the eligible area percentage and verify all vehicular entrances in the districts identified by §4.40(7). On Mass Ave, supply `in_porter_pud` and, for the separate MAS-12 route, `south_shepard_wendell`. Use MAS-12 for the latter area and entrance tests.
* For selected storefronts, footnote 59 requires ground-story space originally built and previously occupied for a nonresidential use, with no housing in the prior two years. The special permit follows the tenant and ordinarily lasts ten years. For craft shops, include storage in `shop_gfa_including_storage` and check `offsite_equipment_impacts` against the full list. A waiver or other route can still matter.
* For an institutional use, lot statuses 1, 2 and 3 mean residential, other and institutional respectively. `SP4` requires replacement and relocation, including the 10% low- and moderate-income provision. `SP5` allows same-category reuse by right or a permit on a finding of fewer adverse impacts. `No6` has a permit route for the same category or fewer impacts. Supply `same_category` and `fewer_impacts` only when documented.
* For a paid stay in an existing dwelling, supply a `short_term_rental` dictionary to `evaluate`. Sections 4.62–4.67, pp. 82–85, distinguish a stay under 30 days from transient accommodations. The code checks the ten-hour minimum, hourly and commercial restrictions, operator occupancy, owner-adjacent limits, absence over seven days, parties and bedrooms as evidence permits. Registration, inspection, insurance, tax, posting and recordkeeping stay open for review.

Home occupations, lodging, manufacturing, mixed activities, temporary uses and other accessory exceptions require operational facts under §§4.21–4.29 and 4.210. A use lookup alone cannot establish those facts. The module does not reconstruct an occupancy history, approve a variance or resolve conflicts between the maps, ordinance and an individual decision.

Run `python3 -m unittest discover -s lots -p test_use_rules.py` from the repository root. The [tests](test_use_rules.py) check table coverage, superseding notes, threshold boundaries, overlay exceptions and routing for all district and overlay labels in this snapshot.

## Short-term rental worksheet

Open **Check a short-term rental** to try one paid stay in an existing dwelling. The [browser worksheet](rental.js) uses the same facts and tests as `rental_checks`. Inputs stay in the tab. A parcel-wide unit count is a reminder to check the individual building. The worksheet has no occupancy or registration record for the property.

* For **My primary home**, confirm ownership or a primary lease with written consent from the owner and, where applicable, the condominium association. Check one operator-occupied unit. For individual rooms use the lower of three bedrooms or the lawful count. More than seven consecutive days away requires the whole unit for one party.
* For **Another unit in my building**, confirm the operator lives in the building as a primary residence, owns every unit and offers only one other unit. The building may contain at most four units. The entire rental unit goes to one party. If both rental types are offered, check each separately.
* Try a 10-hour stay with three lawful bedrooms, then increase the operator’s absence from seven days to eight. The room rule changes. A stay of 30 days falls outside this worksheet. Enter hours directly for a partial day.

Check [Cambridge Inspectional Services registration guidance](https://www.cambridgema.gov/iwantto/registerashorttermrental) and [§§4.62–4.67](https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART4.000USRE) on PDF pp. 82–85, checked December 25, 2026. Verify applicable housing permissions, certificates, inspections, notices and postings, insurance, taxes and fees. Check renewal after five years and upon operator or ownership change. Keep owner-adjacent records for three years. Separate restrictions can apply, including the adjoining-lot provision in [state law](https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section6). The worksheet cannot confirm approval.

Run `node --test lots/test_rental.cjs` from the repository root for the [browser rules tests](test_rental.cjs).

## Site checks inside the use lookup

Select one of the six affected rows to open the [additional site questions](specialty.js). The district result remains visible. Use verified addresses and measurements. The worksheet does not geocode a move, find nearby establishments or determine the legally correct measurement endpoints.

* **Quick-service food, §4.35.o.** A move within the same zoning district can qualify for the §11.32 special permit exception if the new site is within 500 ft and the establishment’s gross floor area does not increase. Verify that both sites lie within the same district boundary. Confirm the named owner or operator, approved foods and any changes requiring a new decision under §11.33. **Drive-in food, §4.36.b**, shares §11.31 special permit criteria. The worksheet leaves relocation for that use open to confirmation.
* **Cannabis retail, §4.35.s.** BA-1 requires maintained Economic Empowerment designation or Social Equity Program eligibility certification. These can also create an exception to the 1,800 ft separation from another cannabis retail store. The 300 ft distances to pre-existing schools and public youth facilities remain separate. A reduction requires a Planning Board special permit and findings.
* **Production, §4.37.n, and delivery operators, §4.37.o.** Both have a 10,000 ft² cap. Production also has the 300 ft buffers and needs a Planning Board special permit. A **courier, §4.32.l**, has a separate classification. For all four rows check site and license continuity and the required operations and parking approvals. Distances exactly on the exclusion boundaries stay under review.

See [Cambridge Article 11](https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART11.000SPRE), §§11.30 and 11.800 on PDF pp. 193–194 and 218–222 of the [November 2026 edition](https://library.municode.com/downloadarchive/15643/489147), and [City permit and state licensing steps](https://www.cambridgema.gov/iwantto/applyforacannabisbusinesspermit), checked December 25, 2026. Verify current applicant eligibility and any district, overlay, or project conditions with the City. Run `node --test lots/test_specialty.cjs` for the [boundary and routing tests](test_specialty.cjs).
