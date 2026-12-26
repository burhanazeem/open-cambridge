# Zoned Capacity

[Explore the map](index.html). Search for an address or map–lot, choose a district, compare the base and conditional height options and try changing the average home size. The parcel list provides a keyboard alternative to the map. CSV exports include the selected district’s full set of records, including sites without estimates.

This is a **replacement scenario**. It assumes one connected building on an assessing parcel cleared for redevelopment. The model does not establish legal capacity, site availability, financial feasibility or a right to demolish. For the building standing today, use [Every Lot](../lots/). For an outer envelope before open space and use deductions, see [Michael McLean’s 3D comparison](../ZONING.md) from [PR #58](https://github.com/burhanazeem/open-cambridge/pull/58).

## Try these lots

| Lot | What to check at 900 ft² per home and 80% efficiency |
| --- | --- |
| [112 Berkshire Street](index.html#F_766939_2960510) | 3 existing homes. The modeled four-story layout gives 16 homes. Six stories gives 24 with inclusionary compliance. Both layouts reach the general inclusionary threshold. |
| [2336 Massachusetts Avenue](index.html#F_756426_2969462) | 33, 38 and 45 homes in the 7, 8 and 12-story designs. The middle tier requires inclusionary housing. The upper one also reserves active ground-floor space. Compare the stepped floors and public space at 12 stories. |
| [648 Cambridge Street](index.html#F_767688_2960762) | District boundary. Verify the zoning lot and §3.32 before assigning homes. |

## What the totals include

The FY2027 inventory has 12,920 parcels. The base controls use **5,533 sites**, so the two height scenarios compare the same locations. There are 8,973 modeled sites including two optional sensitivity groups. The 3,947 remaining sites have reasons for review and no assigned home count.

* The footprint of an existing building crosses the parcel line on 3,332 modeled sites. This includes small overlaps in the City geometry. Sites with a recorded share between 10% and 90% inclusive are marked shared. Others are edge contacts. Check the underlying rights and crosswalk.
* At least one option reaches 75,000 ft² of residential gross floor area on 174 modeled sites, including 66 in the first group. Verify the Project Review Special Permit and traffic study tests under §§19.22–23, Table 1, including mixed uses, credits, phasing, eligible districts and applicable exceptions. The toggle is a sensitivity screen. Other projects can also need review. Both boxes must be checked for a site in both groups.
* On the default set the City lists 13,653 homes. At the initial assumptions, base tiers give 56,491 homes. The best of the tested tiers gives 75,314. Neither figure describes a buildout of the entire city. Net change includes sites with fewer homes than today. An unknown current count is excluded from the paired comparison.

## Calculation and evidence

1. Join the [parcel inventory](../data/cambridge-parcels-fy2027.csv), [Every Lot](../lots/README.md) and [Walk](../ZONING.md) by LOC_ID within this snapshot. Check parcel GlobalID against the inventory. Use the City GIS area and district geometry. The land-use field provides the current count. The screen for a C-1 height increase uses the lower positive mapped and land-use areas, so disputed eligibility stays out.
2. Test ordinary multifamily use (§4.31.g and corridor substitutions), an unambiguous screened base district, no unresolved PUD or material overlay, known use in the modeled group, and at least 20 ft of likely continuous street frontage. Check the longest run on one street as well as Every Lot’s frontage estimate. Hold land-use mismatches, duplicate map–lot links, overlapping parcel polygons over 1 ft², multipart sites and incomplete zoning coverage. Treat institutional controls and basement conversion routes as outside this new noninstitutional project. Review small contacts individually.
3. Use the [height and yard tiers](../data/zoning-rules.csv) from the [envelope generator](../envelopes.py). Model only tier endpoints. Do not apply nonresidential FAR to a residential project. Compare scenarios by whole homes, breaking ties in favor of the lower tier. The most productive layout can be below the legal envelope. Assumed heights, layouts and eligible conditions can differ from actual plans.
4. See [the floor model](PLATES.md) for private courts, open space, active uses, façade recesses, upper floors and design limitations. In a covered district, a first layout of 25,000 ft² or more reserves at least 15% for green or permeable space on site under §19.59. Assume a qualifying public way nearby for the §19.51 street test. Keep this reserve even if the smaller design falls below the trigger. §19.52 edge planes, long street walls, access, slope, flood, historic and building-code constraints need plans. The Cool Score figure is a target under §22.94.1, without any assumed credits.
5. Subtract the active-use reservation once. Multiply the remaining residential gross area by the chosen living-space share. Divide by average net home area and round down once per building. The 80% and 900 ft² defaults are editable design assumptions, with no claim that they are observed local averages or legal minimums.
6. Test the §11.203 height condition separately from the Article 2 size test of 10 homes or 10,000 ft² of housing. Reserve 20% of modeled dwelling net area where triggered. It remains in total housing area. The model does not assign specific income tiers or affordable units. Verify bedroom mix, aggregation, credits and actual plans.
7. Each CSV row records the selected assumptions, inclusion status, holds, parcel ID, ordered floor areas, active-use deductions, home count, signed change, affordable net area and Cool Score target. An explicit parcel tier overrides the global option for that row until you leave the parcel. In the offline copy the link column is relative to the file. No search or address is sent to a server.

Read the [City ordinance](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance), [adopted amendments](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments) and [district maps](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/maps). The snapshot uses the November 2026 supplement through Ordinance 2026-06. Pending changes, discretionary increases, alternative yards, special approvals, project-specific exceptions and Affordable Housing Overlay designs are outside these schedules. City GIS dates and provenance are in [the source register](../data/source-dates.csv).

## Reproduce

Use Python 3.13 with the repository requirements for spatial work, and Node 24. After changing parcel measurements rebuild Every Lot. After changing Walk rules rebuild the envelopes and regenerate the Walk bundle as described in [the project README](../README.md). Then run these commands from the repository root.

```sh
python3 capacity/build_capacity.py
python3 -m unittest capacity.test_plates
python3 capacity/build_capacity.py --check
node --test capacity/model.test.cjs
python3 check_project.py --viewer
```

The offline check verifies input hashes, complete coverage and schedule invariants without importing GIS libraries. It does not recompute the geometry. A separate standalone HTML can be built and tested with local Chrome and playwright-core.

```sh
python3 capacity/build_capacity.py --check --standalone /tmp/Zoned-Capacity.html
node capacity/browser-smoke.cjs /tmp/Zoned-Capacity.html
```
