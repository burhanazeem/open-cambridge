# Estimate a housing envelope

Open [112 Berkshire Street](https://burhanazeem.github.io/open-cambridge/walk.html?envelope=compare#F_766939_2960510~row-6156). On a building card, choose **Estimate what you could build**. Compare the shape with the mapped building or view the shape alone. Click the ground from Rooftops to select a lot without a mapped building.

Teal shows the base height and yard estimate. Amber marks **additional height subject to conditions**. Ordinary project requirements still apply within both colors, including possible inclusionary housing at 10 homes or 10,000 ft² of residential gross floor area. This is an outer shape on an assessing parcel. It cannot establish zoning-lot boundaries, legal use or a right to build. Check the [existing lot](lots/) and the [current ordinance](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance).

[2336 Massachusetts Avenue](https://burhanazeem.github.io/open-cambridge/walk.html?envelope=compare#F_756426_2969462) shows why the tiers matter. In this MAS-12 example the base estimate stops at 7 stories and 85 ft. Above either limit §17.804.2.2 requires inclusionary compliance. Above 8 stories or 100 ft, the primary-street active-use condition applies as well. The model stops at 12 stories and 145 ft. See §§17.804–805 and the September 2026 amendments.

## Rebuild it

[data/zoning-rules.csv](data/zoning-rules.csv) has one row for each of the 57 base districts on the City's map, with its section, ordinances and effective date. [envelopes.py](envelopes.py) applies those rows to the parcels.

```sh
python3 envelopes.py --fetch   # download the ordinances, rewrite the rules table, then draw every lot
python3 envelopes.py           # draw every lot from the saved table
python3 envelopes.py --check   # compare the viewer files with the table, offline
```

The first two need the packages in requirements.txt. The stored GIS layers allow offline regeneration without --fetch. `--fetch` also needs `pdftotext` from Poppler. It downloads ten City PDFs and stops if any differs from the version we read. After changing viewer code, run `python3 street_build.py`.

- **Read by the script:** 29 districts from Table 5-1 in [Ordinance 2025-1](https://www.cambridgema.gov/~/media/files/cdd/zoningdevel/amendments/2024/multifamilyhousing/250210ord20251multifamilyhousingzoningpetitionpartoneordainedasamendedfeb102025final.pdf).
- **Read by hand:** the Cambridge Street, Massachusetts Avenue and special districts. These are interpretations. `READ` in envelopes.py records the section behind each one, and complex sites still need individual review.

The City's [list of adopted amendments](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments) was checked on December 25, 2026. Ordinances 2026-05 and 2026-06, adopted September 14, 2026, were the latest to change housing limits. The script does not discover new amendments. Check that list, then update `ORDINANCES`.

## How a shape is drawn

1. Cut the lot where base districts meet. Follow the inventory’s screened district list, excluding intersections below the larger of 1 ft² and 0.1% of the lot. A cartographic tolerance cannot resolve a disputed boundary.
2. Identify candidate street lines from the City centerlines, exterior edges, neighboring parcels and private ways. Use Every Lot’s direction and distance tests. Flag less than 20 ft on the longest continuous mapped stretch on a single street (§5.21.2).
3. Apply front yards along streets and side or rear yards elsewhere, including modeled parkway, Memorial Drive and Prospect Street overlay setbacks. Stack height tiers with stepped upper floors. Discard components too narrow to contain a circle with a 5 ft radius. This is a drawing heuristic.
4. Separate the Cambridge Street and Massachusetts Avenue inclusionary and active-use gates (§§17.704–705 and 17.804–805). On mapped nonabutters, approximate the 50 ft restricted band from nearby primary lot frontages. Confirm street lines and any April 27, 2026 predecessor frontage. For C-1 use the lower positive GIS and CDD area to screen for the 5,000 ft² inclusionary height option. C-2A uses inferred adjoining and opposite districts for open space.
5. Show each remaining piece separately. Across all 12,920 parcels, 81 ways, rail or water polygons are outside this model. 12,293 have at least one drawn shape. No drawing does not establish zero capacity.

## Limits of the 3D view

- Open space, active-use floor area, upper floor area caps, facade recesses, circulation, cooling and access can prevent a design from filling the shape. Verify project thresholds and permits.
- Alternative yards for neighboring setbacks and paired side yards, §3.32 split-lot extensions, Affordable Housing Overlay projects, PUDs and discretionary relief can change the result. MAS-18’s 18-story route needs additional approvals.
- MXD, ASD, CRDD, SD-3, SD-6 and SD-12 require individual review. Open Space excludes ordinary housing. Special districts and existing approvals can impose other limits.
- Confirm housing use, grade, flood resilience, historic review, environmental constraints, building code, utilities, ownership and easements. A measured roof peak can differ from zoning height.

See [the parcel notes](PARCELS.md). At 112 Berkshire Street the roughly 48 × 152 ft lot leaves about 38 × 137 ft after 10 ft in front and 5 ft elsewhere, before open space.

## Compare a proposal

Uncheck **Show conditional height** to see only base tiers. The comparison uses the highest drawn portion, so heights on a split lot need not apply across the lot. Area budgets use the displayed tax lot area and round upward to whole square feet. No particular open space layout is implied. The drawing uses the elevation at the center of the parcel bounding box as an approximate base. Walls extend down on slopes to meet the ground. This does not establish surveyed grade or alter the displayed zoning height.

**Compare housing scenarios** gives a height-only reference under [§11.207.5.2.1(a) and (c)](https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART11.000SPRE_11.200INZOINHO). The separate 100% Affordable Housing Overlay (AHO) replaces district dimensions. It starts at 9 stories and 100 ft below a district residential maximum of 75 ft, or 13 stories and 150 ft at or above it. No reference is selected on splits or when the modeled district limits straddle that threshold. Qualification, special corridor and square allowances, other increases, yards and existing-building provisions need individual review. The ordinary footprint is never extruded as an AHO proposal.

Enter proposed stories and height. For units and residential gross floor area, use totals from lines 5d and 6d of the [City’s Inclusionary Housing Program form](https://www.cambridgema.gov/-/media/files/cdd/housing/inclusionary/ihpplanform.pdf#page=2). Check which existing units, conversions and phases to include. Reaching either 10 units or 10,000 ft² of residential gross floor area flags a project for review. District conditions may apply at smaller sizes. The comparison keeps your entries when you switch views of the same lot. Hiding it or selecting a different lot clears them. The entries do not change the drawing.

## Parcel site checks

The optional site card screens FY2027 assessing parcels against [City of Cambridge GIS data at ffae9d5](https://github.com/cambridgegis/cambridgegis_data/tree/ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91). See the [City data license](https://github.com/cambridgegis/cambridgegis_data/blob/ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91/LICENSE.md). Seven layers cover 1% and 0.2% flood hazards, wetlands, historic districts, neighborhood conservation districts, preservation records and Planning Board cases. The preservation layer includes agreements and restrictions as well as landmarks and easements. The case layer includes design reviews, advisory consultations and special permits. Identical case entries appear once per parcel. Distinct statuses remain visible. A case can be withdrawn or denied. Confirm the actual decision. The 0.2% layer also includes AE polygons, so only the explicit 0.2% subtype is used there.

The script projects longitude/latitude to Massachusetts Mainland US survey feet (EPSG:2249). An overlap of at least one square foot flags a parcel. This is a map tolerance. Wetlands also get a 100-foot proximity screen. Neither a hit nor a miss determines jurisdiction. No footprint is cut. Check current [Conservation Commission requirements](https://www.cambridgema.gov/services/conservationcommission), including floodplains and riverfront areas, and [2070 precipitation and coastal flood elevations](https://www.cambridgema.gov/cdd/zoninganddevelopment/sustainabledevelopment/climateresiliencezoning) separately. FEMA flood polygons do not determine the City's future design elevations.

To regenerate, install requirements.txt and pyproj==3.8.0, then run python3 site_checks.py followed by python3 street_build.py. The script can also read the same seven pinned files by basename with --cache DIRECTORY. Run `python3 site_checks.py --check` offline to verify parcel identities, flood values and overlap records against the pinned snapshot. Add `--cache DIRECTORY` to verify the seven file hashes and recompute the spatial joins. For a browser check, install Playwright and Chromium, serve the repository at 127.0.0.1:8000, then run node viewer/envelope.e2e.cjs http://127.0.0.1:8000 /path/to/screenshots. Screenshots are review artifacts, outside the production viewer.

The expanded site card also joins [Every Lot’s checked 2070 flood table](lots/SITE.md) by parcel GlobalID with a map-lot cross-check. Values in Cambridge City Base feet are annual-chance elevations, not site depths. Missing matches and matched N/A values stay distinct. These are not FEMA elevations. Check surveyed grade, proposed uses and effective DPW rules before applying any height adjustment.
