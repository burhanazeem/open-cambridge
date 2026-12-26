# How two neighboring lots get different results

On Harrington Road, two houses in Residence C-1 stand about 3 feet from a side line. The table calls for 5 feet. Under §5.40(4)(b), **one side can be smaller** if opposite side yards add up to at least 10 feet **and** every wall stays at least 10 feet from buildings on abutting lots.

| Mapped comparison | 6 Harrington Rd | 8 Harrington Rd |
|---|---:|---:|
| Closest side line | 2.9 ft | 3.0 ft |
| Sum of opposite side yards | 11.1 ft | 8.4 ft |
| Closest neighboring wall | 11.2 ft | 11.1 ft |
| Side yard result | Clears both tests on the map | Sum falls short by about 1.6 ft |
| Front gap | 5.6 ft | 1.5 ft |
| Neighboring gaps, averaged | 1.4 ft | 4.5 ft |
| Front result under §5.40(3) | Clears the lower minimum | Falls short by about 3 ft |

For number 6, the two neighboring gaps are about 1.28 ft and 1.48 ft. The first belongs to the Harrington frontage of a corner property addressed on Harvey Street. Averaging the measurements gives 1.38 ft, lower than the regular 10 ft minimum. Number 8 gets a different pair of neighbors. An eligible bay, a different legal building line or an earlier permit could change the interpretation. A survey and a wall-by-wall plan are needed to settle it.

## Reproduce the comparison

Use the December 23, 2026 snapshot. Match the FY2027 assessor GlobalID and the physical row in the [city building file](../buildings.md). Each of these mapped principal footprints is entirely within the corresponding parcel. Building identifiers can repeat.

| Address | Parcel GlobalID | Map-lot | Building row | City ID |
|---|---|---|---:|---|
| 6 Harrington Rd | `{ABFE69B2-26AC-400C-A097-026D8C07127C}` | 191-15 | 13529 | 34-14 |
| 8 Harrington Rd | `{AABAA824-CACE-48D2-BFD8-9A1898FA5A9D}` | 191-16 | 13517 | 34-17 |
| 40 Harvey St | `{84AAF55C-53A8-4A79-822F-970CA025964B}` | 191-89 | 13545 | 34-6 |

From the repository root with the project’s Python dependencies installed, run the following.

```sh
python3 -m unittest discover -s lots -p test_dimensions.py
cd lots
python3 - <<'PY'
from geometry import measure
from dimensions import evaluate
for parcel in measure():
    if parcel['loc'] in {'F_755629_2969907', 'F_755631_2969872'}:
        print(parcel['address'], parcel['neighbors'])
        for check in evaluate(parcel):
            if check['key'] in {'front', 'side'}:
                print(check)
PY
```

## Rule coverage

The basis is the City of Cambridge, Massachusetts [Zoning Ordinance](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance), [November 2026 Supplement 9](https://library.municode.com/downloadarchive/15643/489147) through Ordinance 2026-06. Page numbers below are PDF viewer pages. The dimensional tables, definitions and exceptions were read from a local text extraction of that edition on December 25, 2026. The [adoption register](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments) and [map index](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/maps) are separate sources. The supplement includes both 2026 active-use ordinances even though the register places them in its uncodified section. The register and supplement cover give different September dates. Both precede this snapshot. Later proposals are excluded. Verify dates and official copies with the City Clerk.

[The module](dimensions.py) compares mapped conditions with **ordinary new work**. Continuation, alteration, change of use and rebuilding can have different outcomes. Article 2 (pp. 40–41) makes lawful existence at the relevant time part of the definition of a nonconforming structure. No citywide parcel, building or assessor file establishes that history.

| Test and source | Implemented comparison | Still needs evidence |
|---|---|---|
| Lot and spacing, §§5.11–5.21, pp. 87–88 | No general minimum area or width. At least 20 ft on one qualifying street. Check combined townhouse frontage and the MXD exception. Between buildings without residences, take the greater of 10 ft and one sixth of their combined heights. | Legal lot, access rights, deed changes, grouping and every building pair. Without pair heights, only the 10 ft floor is checked. |
| District tables, §§5.30–40, pp. 104–113 | All 28 residence, office, business, industry and Open Space rows. Separate residential, religious, other and dormitory limits. Mixed buildings receive a residential story cap and a separate nonresidential height check. | Match occupancy by floor. The 16 dormitory adjustments exclude fraternities and sororities. Open Space has no residential row. Special plans and overlays can supersede the table. |
| Yards, §§5.24, 5.40(3–4, 15), pp. 92–94, 106, 109 | All street edges are fronts. Other edges on multi-street lots are sides. Apply the lower adjacent average to dwellings in eligible rows. Test opposite sides and wall separation separately. | Only directly adjoining portions may omit a required side or rear yard. Eligible alterations within walls existing January 1, 2025 can retain setbacks. Extensions face current tests. A nonresidential blank wall has different conditions. |
| Nonresidential yards, §§5.24.4, 5.40, pp. 93–94, 106–112 | Add height and projected wall length, then divide by the row denominator. Increase that denominator by two at heights up to 40 ft. Apply street-center offsets and minima. For a C-1 rear line add 1 ft to 20 ft per 4 ft of depth beyond 100 ft, capped at a 30 ft floor. | Confirm roof levels, wall planes and area weighting. Check C-2A neighbors across a way, C-2B underground and planting rules, residential buffers, parking and permits. |
| Height and stories, Article 2 and §§5.23, 5.40(2), pp. 37, 39, 46, 90–92, 106 | C-1 has separate limits of 45 ft and four stories. Six stories and 74 ft require at least 5,000 ft² and qualifying inclusionary compliance for residences. | Highest roof above mean grade, whether a story rises more than 4 ft above grade, rooftop exceptions and certified flood lift. Assessed fractions cannot resolve a zoning story count. |
| Floor area, §§5.25.1–5, pp. 94–98 | No ordinary table ratio cap for qualifying residential or religious floor area. For mixed use, divide covered nonresidential floor area by whole lot area. Sum area times ratio for each supported district on a split lot. | Footprint times floors is illustrative. Check attics, basements, balconies, courtyards, stairs, mechanical, green roof, insulation, bike facilities, parking, exemptions and use. |
| Open space, §§5.22, 5.40(1, 10–11, 18), pp. 88–90, 106–110 | Display unbuilt share and a paving-adjusted estimate. C-1 requires 30% total, with 15% private-standard and 15% permeable. A piece can serve both subtests but only enters the total once. | Surfaces, dimensions, slope, shade, planting depth and access. Roof or deck areas can qualify. BB-1 and BB-2 allocate 15% by floor-area mix and have a Green Street landscaping test. |
| Cambridge Street and Massachusetts Avenue, §§17.704–705, 17.804–805, 17.808, pp. 424–430, 434–444 | Seven district rows. Street-specific fronts, side and rear portions past 85 ft, conditional heights, active uses, inclusionary thresholds, upper setbacks, 15,000 ft² floorplates and open-space triggers. MAS-18 needs Porter Square PUD approval to reach 18 stories. | Verify April 27, 2026 frontage, later subdivision, 50 ft band, eligible activities, elevations, façade, access, landscaping, waivers and approved development parcel. |
| Conversions and municipal schools, §§5.28.2, 5.54, pp. 99–102, 113–116 | Separate calculations for the existing envelope and school thresholds. | Verify use, prior envelope, proposal, open space and permit findings. Neither exception is inferred in the citywide run. |

## Reading the flags

* A difference on a mapped check is an invitation to inspect the survey. It cannot establish how many buildings are unlawful.
* Measurement margins are 0.5 ft around yard and wall-gap thresholds, 1 ft at the frontage threshold and 3 ft around height. The screen checks whether up to 4 ft of certified flood uplift could explain an excess. It leaves room for the C-1 higher limit within 25 ft² below 5,000 ft² when eligibility is unknown. These are conservative screening choices. The ordinance thresholds are unchanged.
* A 5 ft inward and outward buffer gives a second distance for narrow projections. A shortfall within the 3½ ft allowance, plus the measurement margin, stays open if the remaining footprint could clear the line. The map cannot identify a bay or a full wall. The primary-street corridor test uses 4 ft and requires proof of placement above the ground story and coverage of at most half the façade.
* Neighbor averages require a usable principal footprint on each side on the same street. Unclear orientation, crossing footprints, missing inputs, uncertain uses, overlays and split zoning limit conclusions. See [the combined screen](screen.py) for final status rules.
* Table 5-1 and §5.40(7) differ on the rear-yard reference in C-3A and C-3B. Both stay under review. Section 5.24.4 refers to older table footnote lettering. The code uses current numeric minima where the text gives them. The C-1 depth adjustment uses continuous feet. Verify fractional depths and irregular lots with Inspectional Services.

## Using project records

The following Python functions need verified project facts. They are covered by [boundary tests](test_dimensions.py). Only the checks supported by the snapshot appear as measured comparisons. Distances are in feet unless the name says inches. Areas are in square feet. Percentage inputs are on a 0–100 scale.

| Function or input | How to supply evidence |
|---|---|
| `formula_yard`, `planes_meet` | Supply projected lengths facing one line and optional roof-level height and length pairs. Enter each plane’s distance, minimum and facing area separately. |
| `projection_allowed`, `insulation_allowed`, `flood_projection_allowed` | Verify feature type. For insulation, check the August 2, 2010 cutoff, wall retention, both 8 inch tests and final 3 ft clearance. For flood features check the 12 ft depth, elevation, roof and exposure to air. |
| `roof_exception`, `flood_bonus` | Verify feature type, occupancy, areas and 45° planes. Cap certified uplift by the 1% long-term flood elevation above grade and 4 ft. |
| `open_space_totals`, `private_space_eligible`, `bb_open_space` | Split overlaps into disjoint pieces. Check dimensions and slope separately from access and shade. Use only note 18 residential classes in the BB share. |
| `underground_garage`, `conversion_limits`, `school_controls` | Narrow calculations for §§5.25.3.22, 5.28.23–24 and 5.54. Eligibility and any discretionary findings require project records. |
| `upper_standards` | Supply district, street, elevation and certified lift to find street, residence-boundary and contiguous floorplate limits. |
| `evaluate(p)` | Optional inputs include `inclusionary_compliant`, `nonres_gfa`, `active_pct`, `primary_20260427`, `within50`, `porter_approved`, `side_fully_shared`, `rear_fully_shared`, `alteration_within_2025_walls` and `flush_blank_wall`. Set each only for the specific use, wall segment or building under review. |

## Try the open-space worksheet

Open **6 Harrington Rd → Test a plan → Check open space**. Add one hypothetical level yard of 750 ft² measuring 25 by 30 ft. Select the private standard, enter a slope of 0% and choose the planting option for permeable surface. The same yard meets each 421.24 ft² subtest on this parcel. Only 750 ft² counts toward the overall 842.47 ft², leaving 92.47 ft² to find. A separately qualifying 100 ft² shared deck measuring 10 by 10 ft would close the gap. These are examples of user inputs. The map cannot verify that this yard or deck exists or would fit.

[space.js](space.js) uses the mapped area and optional building footprint as editable starting values. A project’s legal zoning lot can differ from an assessor parcel. For a proposed plan replace the mapped footprints with the proposed combined footprint. Unassigned ground is what remains after subtracting buildings and all at-grade entries. It can include drives, walks and other ineligible land. The balance does not reconstruct shapes or detect overlapping entries. The worksheet never changes the map result.

* Enter disjoint pieces once and select all applicable categories. Split partial overlaps. For an at-grade piece within a larger qualifying private space, use that space’s full dimensions and only the piece’s area. Group identical balconies or decks by count. The worksheet checks each one before multiplying. For these structures and lower patios the worksheet checks private eligibility only. Review loggias and special public amenities separately.
* Apply Article 2 (pp. 42, 44–45) and §5.22 (pp. 88–90). Verify occupant access, sky exposure, qualifying canopy and open perimeter, public rights or visible public benefit, qualifying materials, soil and actual boundaries from the plan. Trees alone do not create ordinance-defined Shaded Area. Check obstruction exceptions for bicycles, planting, recreation, hives and flood features. The worksheet compares canopy area against private and public totals separately. For Green Area the shade denominator is the required Green Area, so a shaded claim stays provisional. Limited covers are capped at 25% of claimed Green Area.
* The permeable test uses the surface rule and the narrower of 5 ft and half the surrounding width for a walkway of other material. Article 2 identifies permeable space as a kind of Green Area. Confirm underlying conditions with Inspectional Services, particularly unit pavers and material depths. The worksheet flags a known depth conflict and leaves the displayed totals provisional. It does the same for conflicting access claims and aggregate shade or cover overruns. Resolve the claims by revising the pieces.
* C-1 applies both halves of §5.40(1). For permitted nonresidential uses verify the private standard exception. For C-2A supply the percentage after checking across streets under note 10. BB-1 and BB-2 allocate the 15% between the two uses by qualifying gross floor area and check their combined area once. Enter the Green Street strip separately under note 18 and mark each qualifying landscaped piece. Above 50% landscaping, the entire landscaping claim is excluded from the other tests. Confirm tree count, grade, accessible use and permit conditions under §§4.27.2–3 (pp. 57–58, 109–110).
* The Cambridge Street and Massachusetts Avenue tables apply to the tallest story count on the lot (§§17.705.2–3 and 17.805.2–3, pp. 426–428 and 437–438). The 10% public-access component is inside the 15% total. An amenity that is only visible cannot meet the access component. Other districts use the supplied total percentage. For split lots, special plans, waivers, overlays, extra green yard tests or multiple requirements, verify the applicable target and any additional tests independently.

Run `node --test lots/test_space.cjs` from the repository root. The [tests](test_space.cjs) exercise the numeric boundaries and conditional results. Display values are rounded after comparison.

## Outbuildings near a reduced side yard

The §5.40(4)(b) comparison now tests the nearest wall of any mapped building on an abutting parcel. A second measurement, `all_wall_gap`, includes outbuildings on the subject lot too. When the main building clears both tests but that second gap is 10.5 ft or less, the exception stays under review. Confirm the outbuilding classification and the walls to include before relying on the reduced yard. At 41 Prentiss St the first gap is 14.2 ft and the second is 6.3 ft in the December snapshot.

For that example use parcel `{4152BC68-A54E-49F3-B383-0F03F9D5584F}`, map-lot 154-29. Building row 11116 (ID 161-12) and outbuilding row 2249 (ID 999-2189) are both entirely within the parcel.
