# What zoning allows on a lot

Select a building or an empty lot in the [street viewer](https://burhanazeem.github.io/open-cambridge/walk.html#F_766939_2960510~row-6156) and choose **Show what zoning allows**. **What's allowed** clears today's buildings off the lot and draws the largest housing shape its height and yard rules permit. **With today's building** makes that shape see-through, so you can see what stands inside it or rises past it. Click the ground from Rooftops to select an empty lot.

Teal volumes are allowed outright. Amber volumes need the condition named in the card, such as inclusionary housing or active uses on the ground floor. The shape is an estimate for one assessing parcel. It is not a permit decision, a zoning lot determination or a prediction of construction.

## Rebuild it

[data/zoning-rules.csv](data/zoning-rules.csv) has one row for each of the 57 base districts on the City's map, with its section, ordinances and effective date. [envelopes.py](envelopes.py) applies those rows to the parcels.

```sh
python3 envelopes.py --fetch   # download the ordinances, rewrite the rules table, then draw every lot
python3 envelopes.py           # draw every lot from the saved table
python3 envelopes.py --check   # compare the viewer files with the table, offline
```

The first two need the packages in requirements.txt and the internet. `--fetch` also needs `pdftotext` from Poppler. It downloads ten City PDFs and stops if any differs from the version we read. After changing viewer code, run `python3 street_build.py`.

- **Read by the script:** 29 districts from Table 5-1 in [Ordinance 2025-1](https://www.cambridgema.gov/~/media/files/cdd/zoningdevel/amendments/2024/multifamilyhousing/250210ord20251multifamilyhousingzoningpetitionpartoneordainedasamendedfeb102025final.pdf).
- **Read by hand:** the Cambridge Street, Massachusetts Avenue and special districts. These are interpretations. `READ` in envelopes.py records the section behind each one, and they need a second reader.

The City's [list of adopted amendments](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments) was checked on December 25, 2026. Ordinances 2026-05 and 2026-06, adopted September 14, 2026, were the latest to change housing limits. The script does not discover new amendments. Check that list, then update `ORDINANCES`.

## How a shape is drawn

1. Cut the parcel where base districts meet. Each piece keeps its own height. Pieces under 1% of the lot are ignored.
2. Find street frontage. A lot line faces a street when no other lot touches it and a clear line reaches a City centerline within 75 feet, or when it meets a private way.
3. Remove front yards along every street and side or rear yards along other lot lines. Overlay front yards on the parkways, Memorial Drive and Prospect Street are included.
4. Stack the height tiers, with the upper-story step-backs written for the Cambridge Street and Massachusetts Avenue districts.
5. Drop strips under 10 feet wide, too narrow for a building.

Housing has no floor area limit in the base districts drawn here (§5.25.4), so height, yards and open space set the size.

## What the shape leaves out

- **Open space.** The required share is stated in the card and not carved out. One building often cannot fill the shape.
- **Larger with other rules.** The Affordable Housing Overlay, planned unit developments and special permits can allow more. MAS-18, for example, allows 18 stories only by special permit.
- **Smaller yards.** Front yards may shrink to match neighbors, and side yards may shrink at a shared wall (Table 5-1, footnotes 3 and 4).
- **Districts that need more work.** MXD, ASD, CRDD, SD-3, SD-6 and SD-12 are not drawn, and the card says why. Open Space does not allow housing.
- **Other limits.** The 15,000 square foot floor limit above 100 feet, the 25-foot extension of a district into a split lot (§3.32.1), flood, historic and conservation review, building code and existing easements are not applied. Neither are limits for uses other than housing.
- **Lots without 20 feet of mapped frontage.** The card flags them. A new building needs that frontage (§5.21.2).
- **Lots behind a main street.** The active-use height limit is applied to parcels that touch the street. The ordinance also reaches some buildings within 50 feet of it.

Areas and yards come from the City's parcel polygons, which are not surveys. See [the parcel notes](PARCELS.md). 112 Berkshire Street is a useful check. Its lot is about 48 by 152 feet, and yards of 10 feet in front and 5 feet elsewhere leave about 38 by 137.
