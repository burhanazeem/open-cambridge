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
