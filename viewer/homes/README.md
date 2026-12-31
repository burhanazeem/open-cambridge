# Residential illustrations in Walk

These are additions to Illustrated, in local survey feet. They do not
change the City model, Geometry, parcel records, entrances in the address
data or collision. Append `?homes=0` before a location hash to compare.
After rebuilding, try `walk.html?light=day#point=3410,-4726` and look west
along Columbia Terrace, then inspect 55–59 Columbia from the street.

## What is covered

`rows.json` lists eligible solids, not individual photo readings. On the
December 23, 2026 snapshot, 2,842 are eligible and 2,750 emit a detail,
illustrated connection or roof finish in the offline close-view check.
The groups below overlap.

- Of 126 elevations in `studies.mjs`, 125 refer to exterior photographs
  and one uses a proposed elevation. 61 use the porch study renderer.
  The balconies and lower landing at 85 Sherman have
  their own drawing. `openings.mjs` gives façade coordinates in
  feet for 80 of the studies. Sill elevations are relative to the Walk
  building seat. Materials, unseen faces and small details are estimates.
- Other homes use estimates constrained by actual wall triangles, neighbor
  roofs, grade, steps, decks, perimeters and the street. A wing gets no
  automatic entrance. Separate City address points support the three
  Columbia Terrace studies and the 267 Norfolk wing on the assessor's
  265 Norfolk lot. Two more secondary buildings have separate address
  records on [Brattle Circle](#brattle-circle). Two more points locate
  [52 Holworthy and 25 Homer](#holworthy-street-and-homer-avenue).
  At [Elmwood](#elmwood) the stable has a point of its own. The
  unaddressed garage shows vehicle bays and has no assigned entry.
  The pointers do not assign a door to a unit.
- 1,907 buildings have roof color estimates from paired flights or
  reviewed exceptions. The panel index covers 186 roofs. The 2018 survey provides
  outlines for 374 banks. On 19 roofs, 716 panel positions are
  estimated from major joints or rail spacing in newer images. The
  separate Holworthy drawing adds 18 estimated positions and an
  undivided dark bank. 52 openings are drawn as roof lights, plus
  three on Brattle Circle and two probable lights on Holworthy.
  Lidar projections are capped shapes
  of uncertain purpose. Neither installations nor capacities are certified.
- 19 upper roofs have a measured height correction in Illustrated.
  `roof-levels.json` identifies the exact mesh, parcel links, original
  height cutoff, seated base and change in feet. Geometry keeps the
  source triangles. See [Roof heights](#roof-heights) below.

### A fitted sunroom

One [private study](sunroom.mjs) adds an open porch, glazed upper room,
canted bay and steps to an existing Illustrated house model. The five
contributor views were checked on 30 December 2026. No original images,
personal details or image metadata are part of the drawing. The door
positions, hidden walls, trim and window seat are estimates. A small dog
at the glass is an illustration. The neighboring garage keeps its own
footprint and selection. Its visible drive opening uses the same grade
and clearance checks as other outbuilding doors.

The study matches the existing model’s triangle signature independently
of the ordinary house counts above. A changed model keeps its standard
openings until the fit can be checked again. Run
`node --test viewer/sunroom.test.mjs` to check both modes, the porch
opening, the garage clearance and the window seat.

## Adding or retiring a building

First check open work, `building-models/specs`, studies, permit lots and
records. Match the snapshot row, City ID, mesh date and all parcel overlaps.
A parcel can contain multiple solids and IDs repeat. Edit source, then
run `node viewer/homes/select.mjs --write` to refresh the eligible list
and links. Do not add a finished model until its row and conflicting
details are removed from this fallback. Selection reads the saved models in
[the kit](../../building-models/specs/) directly, including the estimated
openings from [#170](https://github.com/burhanazeem/open-cambridge/pull/170)
and [#196](https://github.com/burhanazeem/open-cambridge/pull/196).

`city-walls.json` keeps the City walls available for measured elevations
at 329 Harvard and 61–69 Bolton. Match both the footprint row and building
ID. The model packer and selection use the same exceptions, so the other
Bolton wing stays eligible too. Recheck all parcel overlaps before removing
an exception. By default, saved models reserve overlapping parcels even
when a deck or another drawing rules out their replacement shells.

Check [the work board](https://github.com/burhanazeem/open-cambridge/issues/173)
for other contributions. See `select.mjs`
for the reviewed 0.0008% corner overlap at 243 Columbia.

For [#196](https://github.com/burhanazeem/open-cambridge/pull/196),
`evidence/neighbors.json` lists the City ID followed by each independently
checked neighbor, the horizontal gap in feet and the SHA-256 of its spec.
Check these pairs with `python viewer/homes/check_neighbors.py` in the
building-models environment. It uses the same body builder as Walk.
The 50 pairs have at least 1.52 feet of clearance between projected roofs.
Their 47 illustrations and one dependent wing have the same 4,102
opening checks with the City and replacement shapes. Eight of the
original 4,110 panes were behind another wall of 112A Inman. Three
doorless wings stand beside models on their own lots. No modeled
building gets a second drawing. Selection drops the exception for a new neighbor,
a changed spec or any extra mass or dormer in `walk-parts.json`. Recheck
entry, stair and trim clearance in both views before restoring it.

`evidence/shared-walls.json` does the same for attached houses, which can't
clear a model. Each entry gives the model, how many feet it reaches into the
City outline and its fingerprint. Add a pair only after looking at it in Walk.
Print the entry with `check_neighbors.py --shared ROW MODEL`. The overlap must
stay within 0.3 ft, and within 1 ft for the model's steps and trim.

### Additional house models

For [#233](https://github.com/burhanazeem/open-cambridge/pull/233), the
same clearance check accepts 74 new pairs across 65 neighboring homes.
The smallest accepted gap is 1.526 feet. Another 52 saved models in `neighbor-walls.json` keep
City walls to protect tight overlaps and dependent wings. The deck fit
check also keeps 63 of the new models out of Walk. The remaining 2,078
new shapes appear in Illustrated. All 112 neighbors without a new model
retain eligibility, including secondary structures. Run the selector,
pair check and opening checks together after changing a model or parcel.
The 2,193 saved records use estimated openings. Compare the roof and
floor area with the source records before relying on the shape.

For [#274](https://github.com/burhanazeem/open-cambridge/pull/274),
Walk uses 867 of 930 additional models with estimated openings. The deck
check retains 51 City shapes. Another 12 stay on City walls to protect
four close neighbors, three dependent wings and three shopfronts, and to
exclude two roofs extending past their walls (6047 and 13598). Of 33 homes
sharing parcels with the new records, all remain eligible. The 26 additional
clearance checks include six doorless wings on the same lot as a new model.
Their gaps exceed eight feet. The smallest gap across all 26 is 2.507 feet.

Together [#292](https://github.com/burhanazeem/open-cambridge/pull/292)
and [#301](https://github.com/burhanazeem/open-cambridge/pull/301) add 303
records and revise 19. Walk uses 281 new shapes and 18 revised ones. The
photo studies take precedence at 32 Gold Star Road and 36 Seven Pines
Avenue. All 173 homes leaving automatic selection get a packed shape.
Sixteen new models stay out for deck fit. Three others (9736, 17638,
17686) keep City walls for neighbor clearance. The wing at 17 Worcester
Street clears the model on its lot by 21 feet. All 11 neighbors retain
their drawings. The surveyed commercial roof at 19 Camp Street stays in
place. At 8, 18 and 28 Seven Pines Avenue, `city-walls.json` preserves
the City surfaces supporting the 2018 solar banks and the newer aerial
study. The ordinary model packer omits the solar blocks in a saved spec.

Read 37–39 Seven Pines Avenue (13819) and 24 Camp Street (13667) as
illustrations of renovation plans. Finished work may differ. The laser
survey predates the new dormers at 37–39 Seven Pines. Its median roof
difference is 2.5 feet. Both records fail the automatic review, as do
13676, 13712, 13731, 13780, 13820, 13866 and 18013. Check the individual
model notes for the limits of the photographic evidence.

[#304](https://github.com/burhanazeem/open-cambridge/pull/304) covers
199 buildings in rows 4000–4999. Of these, 192 are new records and seven
update previous models. Walk shows 184 shapes, including six with
individually modeled openings and trim (4001, 4371, 4472, 4628, 4758
and 4962). The other 178 use automatic windows and doors. Eight records
retain City walls to support surveyed roofs. Seven more protect tight gaps and a dependent
wing. All 128 automatic drawings that leave the list have a packed shape.
Row 4882 rejoins the list after five parcel checks.

The 157 new clearance checks cover 101 neighbors. The smallest gap is
1.579 feet. Wings 4162 and 4917 clear their neighboring models by
more than ten feet. The earlier gap checks for the rear wing at 15 Chalk
Street (252) were retired when its own model became available.

These are interpretations of assessor photos and laser data. Unseen
sides may have estimated openings, including those at 35 William Street
and 243 Western Avenue. Of the 199 records, 58 fail automatic review,
including 14 without a saved camera. At 35 William (4628), the record
stores model coordinates for the openings without the image rectangles
needed for an automatic comparison. The notes for 35 William and
67 Kinnaird (4962) report May 16, 2016 and September 15, 2017 respectively.
Both saved capture-date fields are empty.

The later drawing of 64 Prince Street (4162) gives the street house
its own entrance. Address point 9539 separates it from 62 behind it.
At 14½ Cottage Street (4439), point 2563 identifies the rear house.
The assignments of both houses to automatic detail ended with those
drawings. Their former aerial samples for the sloping roofs were
`6c6d6b` on 693-4 and `707374` on 660-14. Both new outlines use the
2021 laser scan and City oblique views. The parcel photos show other
buildings. The window and door positions remain illustrative.

Row 4371 uses the parcel address 12 Perry Street. The [City address
table](../../data/addresses.csv) lists 14 and 16 Perry Street for
building 676-4. The photo notes identify number 16. See the individual
records for the source and limits of each study.

[73–75 Otis Street](../../walk.html?light=day#F_769423_2960370~row-5972)
is a separate measured drawing from [#249](https://github.com/burhanazeem/open-cambridge/pull/249).
Its 41 panes come from the saved detail, outside the automatic window count.

The [Granville Road study](../../building-models/granville-road/README.md)
subsequently replaced 13 of those models and added 12. Row 10154 has
its own measured model, so the two fallback checks for its previous City
walls have been retired. The other 122 reviewed pairs remain. See the
street study for the limits of the front, side and rear measurements.

### Pearl Street, Spring Street and the western neighborhoods

[#289](https://github.com/burhanazeem/open-cambridge/pull/289) adds 104
records. Walk uses 97, including 49 with close details. The new model of
15 Chalk Street replaces only the rear wing. The front house on 4338
and shed on 246 retain their drawings. At 256 Pearl (3808) and 251 Pearl
(3843), City surfaces support two surveyed solar banks and a projected
roof feature. Five more records (684, 985, 2607, 3817 and 3857) retain
City walls to protect neighbors. Model 3880 uses automatic openings
because its measured trim comes within a foot of outbuilding 16554.

[#306](https://github.com/burhanazeem/open-cambridge/pull/306) adds 276
records. Walk uses 261, including 33 with close details. Eight keep
surveyed roofs, six protect neighboring buildings and 5039 fails the
deck fit. These holds preserve the wings at 61 Sixth Street and 129
Spring Street, and the detached drawing at 138 Spring Street. The City
wall on 5305 clears 5368 and 5374. Another wall on that lot (17142)
would come within a foot of the replacement for 5305. The new models
of 5496, 5500 and 5684 supply their own dormers. The model of 5867
supersedes an earlier height correction.

[#307](https://github.com/burhanazeem/open-cambridge/pull/307) adds 23
records. Walk uses 20. The roof projection at 8 Irving Terrace (8101)
and surveyed solar banks at 8 Fresh Pond Lane (8113) and 9 Adams
Terrace (8117) remain on City surfaces. The 200 Brattle Street study
uses design plans. The 5–7 Irving Terrace study interprets a mirrored
plan. Finished work may differ.

Across the three groups, all 264 automatic drawings leaving this list
have replacement shapes. The 597 checked pairs include two independent
neighbors of 5634. No model replaces a drawn home elevation. The numbers
of records failing automatic review are 33, 58 and six respectively.
The close drawings can include estimated openings, and blank walls can
mean that photographs did not show those sides. See the individual
model notes before interpreting a door, an opening or a color.

For rows 6000–6999 in [#243](https://github.com/burhanazeem/open-cambridge/issues/243),
Walk uses 307 of 371 additional records, including 36 with close details.
Of those 36, 34 have photo-based openings on at least three wall planes.
Bays and setbacks count as separate planes even on the same side of a
building. The remaining two have readings on two planes. The close
drawings also include estimates for parts of the building outside the
photos.

Eleven keep surveyed solar banks or roof features. Eight protect
neighboring buildings and 6241 fails the deck fit. Another 44 are in
`neighbor-walls.json` pending review, mostly because little of the
building was visible in its photo. The 252 checked pairs with new models cover 147
neighbors, with a smallest gap of 1.526 feet. The gap from 123 Otis
Street (16645) keeps the detached drawing behind 117–119 Otis Street.

The doorless wings at 185R Elm Street (6279) and 25 Winter Street (7009)
keep their automatic details and roof colors. Their gaps to 6250 and
6958 are 5.185 and 3.084 feet. Both are under eight feet but wider
than the gaps between the City shapes. Neither model has close trim.
The two exceptions depend on the reviewed specs and parcel links.

Models 6034 and 6630 use automatic openings because their measured trim comes
within a foot of a neighbor. The models of 6050, 6527 and 6654 replace
three rows in `overlap.json`.

### Kirkland Street and Lexington Avenue

The saved roof at 60 Kirkland Street (8642, 296-3) comes within 0.16 ft
of 56–58 Kirkland Street (16773, 296-4). The shared run measures 8.8 ft,
short of the 10 ft required for a shared wall. Both addresses keep their
existing Illustrated exteriors. Review the pair together before enabling
the saved model. At 33 Lexington Avenue (8638) the individual illustration
of the Lowell takes precedence over the saved model.

### Winter Street

Eight saved houses replace eight automatic façades between
[61 Winter](../../walk.html?light=day&view=first#F_769300_2961138~row-7001)
and [107 Winter](../../walk.html?light=day&view=first#F_768952_2961210~row-7129).
In street order the rows are 7001, 7071, 7028, 7038, 7092, 7099, 7088 and
7129. The close drawings include 184 panes. The windows follow archived
assessor photographs where visible. Side entrances, obscured steps and
rear walls can be estimates. The saved records describe the limits of
each reading.

At [85 Winter](../../walk.html?light=day&view=first#F_769098_2961185~row-7092)
the parcel label differs from the entry label. Look for the raised bay
and the lower rear ridge. The drawing on 7113 stays in place between
7092 and 7099, with roof gaps of 6.677 and 5.625 ft. The outbuilding
on 893 clears 7038 by 38.298 ft. Run the neighbor check above to replay
all three measurements.

### Tremont, Norfolk, Prospect and nearby streets

These 110 saved houses include 13 on Tremont Street, ten on Norfolk
and eight on Prospect. They replace 89 automatic drawings. The other
21 had no automatic façade. Their close models have 4,852 panes in all.
For the photographed sides and limits of each reading, see the saved
[house records](../../building-models/specs). The placement of hidden
entrances, rear windows and steps can be an estimate.

In [neighbors.json](evidence/neighbors.json), 32 additional roof gaps
cover 28 neighboring buildings. The closest is 1.557 ft from 27 Fainwood
Circle (7072) to its outbuilding (871), with 1.253 ft to the trim.
The secondary buildings at 265 Norfolk (5955), 89 Plymouth (15111)
and 35 Bigelow (15460) clear their main roofs by 11.858, 10.268
and 9.851 ft. The drawing on 34 Harding (7350) clears the roof
of 32 Harding (7326) by 2.054 ft and its trim by 1.255 ft. Each
pair depends on the exact saved model and its current parcel links.
The [outbuilding behind 106 Ellery](../outbuildings/README.md)
also keeps its existing drawing.

### Warren, Hampshire and Hurley

A further 11 measured houses replace nine automatic façades. Two had
no automatic façade. The close models include 491 panes. Their links
and limits are in the [saved studies](../../building-models/specs).
The closest approach is at [44 Warren](../../walk.html?light=day#F_767569_2961323~row-7264).
The two displayed houses on 7264 and 7226 clear each other by 2.730 ft
at the roofs and 1.123 ft including trim. Recheck both together if
40 Warren returns to its City walls.

Eleven measured gaps preserve the drawings on nearby lots. The
wing beside 193–195 Hampshire (7167) has 7.490 ft between roofs and
7.196 ft to the trim. The wing beside 303 Hurley (15148) has 33.084 ft
between roofs. Both outbuildings behind 291 Hurley clear its trim by
more than 19 ft. The separate drawings on 909, 15414 and 15416 also
depend on checked overlaps with 930 and 15418 on adjoining lots.

At 152 Third, the adjacent house at 146 Third keeps its City walls.
The two fitted models together would leave only 0.791 ft between
their trim. Recheck that gap before considering the second house.

### Rows 18000–18236

Of the 28 records in [#363](https://github.com/burhanazeem/open-cambridge/pull/363),
Walk uses 27 replacement shapes and 24 sets of close details. At 1099
Cambridge Street (18128), the proposed roof comes within 1.257 ft of
289 Elm Street (7236), and its trim comes within 0.737 ft. Keeping the
City footprint and existing inset roof at 18128 preserves the entrance
and windows at 289 Elm.

Three shapes use generated openings while their close details await review.
At 127 Smith Place (18121), some panes face the inside of an adjoining
wing. At 57 Frost Street (18131), the estimated stairs cross into the
building beside them (18132). At 44 Gorham Street (18152), the upper
door sits 0.89 ft above its porch. Check the shared walls, steps and
threshold against dated views before restoring those details.

## Overlapping walls

Some solids have almost coincident exterior faces. At 6 Holden St, two
complete window grids and their trim were drawn in the same place.
`overlap.json` identifies 40 reviewed rows by the source mesh signature
and all parcel links. A change to either disables the correction. The
filter only applies to estimated openings on these houses. It leaves
site-specific elevations and the source solids alone.

For a fully backed wall the trim can go with the inner grid. On partial
overlaps, test each opening against the triangles in front of it. Keep
both sashes, their frames and the original head where a higher sill
clears a lower roof and still leaves at least three feet and half the
height. Check both near and distant views. The first clearance pass
reduced the near-view pane count from 6,901 to 5,735. The three porch
studies below bring the count to 5,645. On those houses, replace the
estimated entrance and use the filter on the remaining sides only.
The other 37 entrances and all 30 dormer lights remain. Window counts
on faces without photographs are estimates.

## Checking a photograph

For a new photo reading use the [model kit](../../building-models/WORKFLOW.md).
Identify the correct solid and visible wall, solve camera controls where
available, project openings onto the actual display plane and reproject the
drawn edges. Exclude occluded controls. Inspect silhouettes and compare
the same camera in both views. A good façade fit is not a whole-model
gate result. If the evidence no longer fits, keep the generic illustration
and flag the site for review. Never batch-fetch the assessor database.

For a local reprojection check, run
`node viewer/homes/check.mjs --panes 6225 11876`. The JSON groups the
near glazing by row. Each entry has a horizontal centre `xy` in Walk's
local survey feet, an outward unit normal `n`, centre height `h` above
the seated building base, width `w` and height `H`. The horizontal ends
are `xy ± w/2 × [-n[1],n[0]]`. Transform the four corners to the kit's
frame before projecting. Check the actual glass as well as the casings,
including any generic windows left on the same elevation. This check
uses rectangular bounds for round lights. Reflections, frames, plants,
view angle and changes after the photo can all affect the comparison.

At 43–49 Ellery (6532) check both flights and the sloping porch seam.
At 85 Sherman (11876) the photograph shows temporary barriers at the
entrance. The landing turns at the common edge of the surveyed deck and
stair. The stair layout uses those polygons, with estimated risers. At
10 Ellery (5668) the screen and basement windows are read from a winter
1965–66 print. The survey catalog's acceptance dates are not photo dates.

### Recheck the apartment and house elevations

Use the Commission links in `evidence/sources.json`. Match the wall
endpoints as well as the street name. Some photographs show two
buildings and some scans include several camera positions.

| Row | Place | What to compare |
| --- | --- | --- |
| 3987 | 38–40 Speridakis Ter | [124507](https://cdash.cambridgema.gov/s/cdash/item/124507) shows the canopy, braces and rail. Check the two short, opposing flights against the mapped steps and sidewalk. The left doorway is in shadow. Both door leaves and the dark siding color are estimates. |
| 11159 | 36–40 Huron Ave | [182795](https://cdash.cambridgema.gov/s/cdash/item/182795) and [182796](https://cdash.cambridgema.gov/s/cdash/item/182796) show the portico at 40, the bent rail, the arched centre light and the round attic window. Preserve the two City chimney bodies. The third stack and side terrace lengths are estimated. |
| 13297 | 24 Meacham Rd | [63876](https://cdash.cambridgema.gov/s/cdash/item/63876) and [63875](https://cdash.cambridgema.gov/s/cdash/item/63875) show the three-light and two-light bays and the upper shingles. The lowest side bay, doors, colors and stair dimensions are inferred. The aerial path and first ground returns locate the approach. |
| 9427 | 29 Reservoir St | [196796](https://cdash.cambridgema.gov/s/cdash/item/196796) shows the stepped porch, unlike the earlier survey. The two mapped stair runs land on separate faces. Check the paired posts around the large flight and the balusters on the connecting span. |
| 11226 | 37 Huron Ave | Use [181248](https://cdash.cambridgema.gov/s/cdash/item/181248) for the two tripartite windows, blind arch and open portico. The upper window over the portico is shortened to fit the City roof. |
| 5960 | 329 Harvard St | Four rows of sliding windows on either side of the stair strip. Check the separate canopy with terrain both on and off. |
| 12236 and 12225 | 61 and 69 Bolton St | Shared view in [50354](https://cdash.cambridgema.gov/s/cdash/item/50354). Use [50356](https://cdash.cambridgema.gov/s/cdash/item/50356) and 50358 for the east bays. Compare the two entrances and the driveway between them. Parts of the west court are inferred. |
| 15473 | Union House, Bishop Allen Dr | Check the 2021 entrance against the gap in the illustrated fence. Only the matching segment of run 13908 can open. |
| 14145 | 821–823 Main St | Twelve balcony triangles move down to the deck. Five adjoining triangles at the old height stay in place. The rail, piers and panel divisions are estimates. |
| 6543 | 39–41 Dana St | Use the two March 2019 staff views in 10334. Check the projecting window and the glass block strips separately. The screens follow runs 3234 and 3292 with the lane open. Keep the hidden entrances unassigned. |
| 10160 | 46 Hudson Pl | Use [182318](https://cdash.cambridgema.gov/s/cdash/item/182318) with 182319. The adjoining porch belongs to another house. |
| 8400 and 8259 | 182 and 192 Brattle St | At 182 check both arches and the garden path between two fence ends. At 192 compare the hood, fan vents and shutters. The side openings are estimates where the old view and current wing differ. |

At 29 Reservoir and 37 Huron the porch drawings depend on the original
mesh and mapped stairs. Check both before carrying them to another
snapshot. The paths illustrate connections to the sidewalk. Compare
the chimneys with the 2023 and 2026 aerials and street views. Their
profiles and heights are estimates, particularly the rear stack at
Reservoir and the tree-covered stack at Huron. The roof check here
only verifies that all four corners of each stack meet the City roof.

### Brattle Circle

The parcel label is 1–7 Brattle Cir on 246A-59. It contains four buildings.
The addresses, stairs and survey bases belong to individual buildings.
Rows 7899 and 7959 keep their previous treatment. Select either drawn
building by row and switch to Geometry to see the original City model.

- [1–2 Brattle Circle](../../walk.html#F_753100_2962067~roof~row-8015)
  is row 8015, City ID 316-13, address points 31866 and 31867. Start at
  [the turnaround](../../walk.html?light=day#point=-7995,-891) and look east.
  The Historical Commission photographed the west porch from
  [the south](https://cdash.cambridgema.gov/s/cdash/item/152385) and
  [the north](https://cdash.cambridgema.gov/s/cdash/item/152390).
  [The corner](https://cdash.cambridgema.gov/s/cdash/item/152386) and
  [the garden](https://cdash.cambridgema.gov/s/cdash/item/152387)
  show the projecting bay. The 2014 photographs take precedence over
  the proposed south door. The cellar light would be below Walk's grade
  and is omitted. The three roof lights appear in both 2023 and 2026.
- [3 Brattle Circle](../../walk.html#F_753100_2962067~roof~row-8007)
  is row 8007, City ID 316-26, address point 6180. The original model
  covers only 65.4% of the footprint. The exception in `scope.mjs` is
  specific to that record. The 2021 laser survey resolves the cross
  gable, shallow dormer, rear shed and north bay. The proposed elevations
  and first floor on sheets A401 and A301 of the September 2011
  [PB-264 plans](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/specialpermitsadvisory/sp264/sp_264_plans.pdf)
  inform the openings, covered turn at the stair and unseen sides of
  both houses. Finished work may differ. The red doors visible
  [across the lawn](https://cdash.cambridgema.gov/s/cdash/item/152388)
  belong to a different building.

The display shells use local feet from (−7941.6, −869.5) in Walk, with
the south axis parallel to (1.1, −40.8). Each keeps its own seated base.
The 2021, 2023 and 2026 flights show a straight walk past the bay. The
turn under the trees is estimated. It requires both drawings, the mapped
road edge, a matching bottom step and clearance from fences and buildings.
These walks do not change navigation.

**Fit checks.** Use USGS 2021 class 6 returns inside the footprint. Fit
planes in alternating 3 ft squares where
`(floor(x / 3) + floor(y / 3)) % 2 == 0`. In the remaining squares,
compare the highest triangle above each return on both seated shapes.
The sample counts below include only points under both roofs for the
height comparison. The last column gives coverage on the full check set.

| Row | Common returns | Median absolute height difference in ft, City → drawing | 90th percentile in ft | Covered returns, City → drawing |
| --- | ---: | ---: | ---: | ---: |
| 8015 | 706 | 1.78 → 0.09 | 11.37 → 0.38 | 706 → 839 of 839 |
| 8007 | 383 | 3.03 → 0.06 | 3.87 → 0.16 | 383 → 508 of 508 |

Wall hits under eaves can still differ by more than seven feet. These
diagnostics helped refine the drawings, so they cannot establish independent
accuracy. For row 8015, compare the 51 visible glass planes in 22 groups
from `node viewer/homes/check.mjs --panes 8015` against the four camera
fits. Median group center differences in image pixels were 3.08, 2.82,
8.21 and 2.92 for 152385, 152390, 152386 and 152387 respectively. The
oblique bay view has the greatest uncertainty, with a 17.73 px miss
on the near pair of porch windows. Neither house has a
whole-building photo gate result.

To repeat the image check offline, run `node --test viewer/brattle-circle.test.mjs`.
The [camera readings](evidence/brattle-circle.json) identify each public
Commission scan by item number and SHA-256. Coordinates are in pixels
from the top left of the 1500 × 1163 source. Each group lists a zero-based
first pane and count. Each opening is a left, top, right, bottom rectangle
around the glass. The seven camera values follow `building-models/solve.py`
in the local axes above. Project to the cropped width and height, then add
the crop origin and the vertical offset of the principal point.

### Holworthy Street and Homer Avenue

[52 Holworthy Street](../../walk.html#F_750580_2962231~roof~row-8177)
is the street house, row 8177. Point 8616 links it to City ID 279-57.
The parcel label, 50 Holworthy, matches the separate house behind it
(point 8615, row 8131). From [the east sidewalk](../../walk.html?light=day#point=-10325,-763)
look west toward the bay. A tree hides the entry from straight ahead.
The [Historical Commission inventory](https://cdash.cambridgema.gov/s/cdash/item/59664)
shows the door, sidelight and lower rail. A [later view along the drive](https://www.cambridgema.gov/-/media/files/inspectionalservicesdepartment/bzadocuments/88holworthystbza214584documents.pdf#page=18)
shows the two angled bays and the upper side window. The rear sash,
landing details and colors are estimates. Both stairs require their
own mapped outlines. The narrower side flight clears fence 8592.

The two ridges stand 31.715 and 17.654 ft above the Walk base. Using
the same alternating 3 ft squares as at Brattle Circle, take single
class 6 returns over 6 ft above the base, at least 1.5 ft inside the
footprint. Of 862 check returns the City mesh covers 838 and the
drawing covers all 862. On the common 838 the median absolute height
difference falls from 1.695 to 0.066 ft and the 90th percentile from
2.382 to 0.238 ft. A point on a bay can sit under a higher overhang.
For the two caps alone, 30 front and 18 side returns between 12 and
15 ft land on the drawn slopes with respective median differences
of 0.13 and 0.10 ft. These smaller checks include fitting points.
The panel seams appear in the 2023 and 2026 City flights. The rear bank
is less clear. The old chimney could not be located in the newer flights.

[25 Homer Avenue](../../walk.html#F_751335_2962190~roof~row-8137)
is row 8137, City ID 274-38, point 5856 on the 25–31 lot. The
[front view](https://www.redfin.com/MA/Cambridge/25-Homer-Ave-02138/unit-32/home/146075163)
and [corner view](https://www.compass.com/homedetails/25-Homer-Ave-Unit-26-Cambridge-MA-02138/1Y7NY8_pid/)
show the shuttered pair, narrow stair lights and lobby. The
[Commission inventory](https://cdash.cambridgema.gov/s/cdash/item/59716)
shows the door on the drive and the larger side windows. The far stack
is indistinct. The opposite wall, rear glass and door under the rear
canopy follow the visible pattern and the notch in the parking outline.
The drawing leaves the adjacent block and the fence in place.

The 2021 scan has no class 6 roof sample here. Narrow bands of other
returns follow the walls, though many are classified as vegetation.
Together with the aerials they suggest moving the 2010 shell 0.68 ft
across the front and 1.24 ft back, increasing the latter shift by
0.0112 ft per foot of depth. The seated deck and nearby ground both
differ from the scan by about 2.3 ft. All original heights above the
base remain intact. The canopies use 12 front and 32 rear returns
relative to local grade. Four small roof projections recur across the
flights. Their heights, finishes and the low border plantings are
estimates. The projections have no assigned use.

Run `node --test viewer/holworthy-homer.test.mjs` to project the glazing
into the [four reference views](evidence/holworthy-homer.json). Each
crop gives left, top, width and height before scaling to the listed size.
The two inventories and the drive use the camera convention above in
local feet from the old front corners, x along the front, y toward the
back, z up. The later Homer front uses a 3 × 3 transform of (x, z, 1)
only. Divide the first two coordinates by the third for image pixels.
The 52 center comparisons cover 88 panes in 45 groups. Median offsets
are 2.39 px in the Holworthy inventory, 2.65 along the drive, 1.98 in
the Homer inventory and 1.97 on the later front. The Holworthy upper
side window in the 1973 view is shorter and misses by 14.91 px. The
drawing follows the later view. All other offsets are under 6 px.
These checks informed the drawings. Neither has an independent
whole-building accuracy result.

### Elmwood

On lot 246-9 at 33 Elmwood Avenue the City maps three different
buildings. Leave the main house, row 7965, as it is. The
[National Register nomination, page 6](https://npgallery.nps.gov/GetAsset/fac56c51-fc68-4d6d-8600-fb003441fea5#page=6)
describes two yellow clapboard buildings with white trim to its north.
The names below follow the archival photographs. Current use, paint,
sash divisions and the depths of the dark openings are uncertain.

* [Garage, 8045](../../walk.html#F_753877_2962088~roof~row-8045)
  is City ID 999-3557. The tile matches by location alone. The
  [February 1964 photograph](https://cdash.cambridgema.gov/s/cdash/item/171067)
  shows the side fanlight, three short windows beside a chimney,
  an arc over each vehicle bay and six small vents under the ridge.
  Look west from [the court](../../walk.html?light=day#point=-7167,-886).
  The garage has no separate City address point. The fitted slopes
  meet in four valleys. Two sides of the cupola are visible in the
  photograph. The other sides repeat their louver pattern.
* [Stable, 8086](../../walk.html#F_753877_2962088~roof~row-8086)
  is City ID 306-14. Point 32112 locates 33-A on this building.
  Compare the [February 1964 view](https://cdash.cambridgema.gov/s/cdash/item/171066)
  with the [leaf-on view](https://cdash.cambridgema.gov/s/cdash/item/171103).
  The latter shows the upper lights partly hidden by a trunk in
  winter. Six laser points support the projecting balcony. Inspect
  the [arch and the louvered end](../../walk.html?light=day#point=-7126,-829)
  looking west. The original 2.03 ft roof correction still applies.

**Checking the photographs.** In [the measurements](evidence/elmwood.json)
the photo numbers refer to the Historical Commission collection. Resize
the whole image to the recorded width and height. The camera parameters
follow `building-models/solve.py`. Local x runs to the right along the
court elevation, y into the building and z up from its Walk seat. See
`coachPoint` and `stablePoint` in [the roof drawing](elmwood-shell.mjs).
The garage peak behind the stable supplies a common landmark in the
third photograph. The largest control point misses in the three views
are 10.59, 12.35 and 4.32 pixels.

`viewer/elmwood.test.mjs` projects 28 panes in 16 groups back into
these views and samples the visible semicircles of the fanlights.
Of 22 center comparisons, 17 differ by less than six pixels. The
small stable window beside the arch would run off the City wall
if moved all the way to the winter reading. Its center differs
by 16.17 pixels. Four summer readings differ by 11–23 pixels.
The drawing keeps the clearer winter positions at the low link
and north end. Unseen openings are omitted.

**Checking the roofs.** Take single class 6 returns more than 6 ft
above the Walk seat, at least 1.5 ft inside the footprint. Compare
the highest triangle in the odd 3 ft squares as at Brattle Circle.
On 557 garage points the median absolute height difference falls
from 3.403 ft to 0.062 ft. The 90th percentile falls from 3.735 to
0.161 ft. Six misses exceed 0.8 ft around the valleys and cupola.
The stable keeps the earlier drawing, with a median of 0.154 ft
on 368 points under the same test. These are comparisons to the
scan that guided the drawings. They do not establish present-day
dimensions or accuracy of the entire building.

**Checking the court.** The 2018, 2021, 2023 and 2026 flights show the
reddish cross beside the drive. Its finish, the small central bed,
clipped hedge ends and low planting are estimates. Check the openings
between hedge runs 22195, 22336 and 22337. The garage sill overlaps
the slightly skew drive edge. The stable has no added driveway.
Tree cards retain the inventory measurements. The Illustrated cedar,
false cypress and magnolia use local foliage adjustments. The low
cypress follows the vegetation south of the stable while its root
stays fixed. The drawn end siding sits 0.72 ft behind the corner
boards. The thresholds and garden do not change walking routes.

### Roof heights

On sloping lots the lowest wall and the seated ground can differ by
several feet. Compare the **displayed** height of the roof in local
survey feet to the [2021 laser survey](#sources-and-limits). Keep the
original roof shape and move every vertex above the reviewed cut by
the same vertical distance. Check that the cut crosses no roof face.
The entrance canopy at 329 Harvard has its own returns. Its clearance
also has a lower bound when the terrain is level.

`roof_levels.py` uses alternate five-foot grid cells to fit and check
the offset. For the original 22 selected roofs the median of the per-roof
median absolute errors fell from 2.18 to 0.22 ft on 32,909 held-out
returns. This checks the vertical correction on these sites only.
Selection included visual review of the surveys. It does not validate
the whole building or tell us what changed after the flight.

At Meacham the low surface has its own support. Seventeen returns on
the porch give a median of 12.11 ft above the seated base. Keep the
three triangles together at that level and draw the railing above
them. This separate fit is excluded from the upper roof score.

Upper roof details use the same correction once. A missing or stale
mesh disables the correction and dependent details. At 19–21 Agassiz
compare the red slopes, the white deck and five roof lights across the
two flights. The tile sizes and glazing profiles are estimates. At
Columbia Street row 14285 check the cap against both slopes of the
ridge. Eight elevated laser returns support its position and height.

## Sources and limits

Checked December 27, 2026, with Brattle Circle, Holworthy, Homer and Elmwood added December 29.
No photographs or lidar tiles ship with the
viewer. Source hashes refer to the inputs used for reading, not to the
HTML around them.

- `evidence/sources.json` stores kind, public record number, capture date
  if known and SHA-256 by row. `evidence.mjs` builds the links. The 81
  City of Cambridge [assessor](https://www.cambridgema.gov/propertydatabase)
  readings used saved exterior material. Another 41 readings use
  [Historical Commission](https://cdash.cambridgema.gov/s/cdash) survey
  views. Older photos can predate changes. No claim of current paint color.
  The plan reference for 8007 links to [case PB-264](https://www.cambridgema.gov/specialpermits/pb264).
  The recorded date is the sheet date.
- [HRI](https://www.homeownersrehab.org/properties/columbia-terrace)
  and three historical survey records cover Columbia Terrace. See
  `evidence/terrace.json` for locators and limitations. No names or
  observations of occupants are needed.
- City building, parcel, terrain, step and street geometry comes from the
  project snapshot. [USGS Central Eastern Massachusetts 2021 lidar](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/ept.json)
  helps reject poor roof fits. Multiple returns through glazing are possible.
  The City [rooftop solar layer](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_rooftopsolarpanels)
  is checked with the source fingerprint in `../commercial-roofs.py`.
- City GIS [2021](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2021/MapServer),
  [2023](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Bluesky_2023/MapServer)
  and [2026](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer)
  images use EPSG:2249. The paired sampler rejects inconsistent brightness,
  shadows, vegetation and low coverage. `evidence/finishes.json` gives
  reviewed image bounds, sizes, hashes and exceptions. `arrays.json` in
  that directory gives occupied positions, spacing and dimensions in feet,
  angles in milliradians and roof-light boxes in tenths of a foot.
  Its `surveys` entries identify the paired 2023 and 2026 JPEGs for new
  readings. A pair of touching skylight surrounds needs two separate
  seats on one continuous plane. The chimney cap height at 101 Pearl is
  estimated from the exterior view and checked against elevated returns. A
  surveyed block can differ from the 2021 roof. Check the entire final
  rectangle, including across changes of pitch. At row 6291 only, test
  individual rigid frames across a shallow drainage change with less than
  0.093 ft of separation on the entire quantized footprint.

## Reproduce

Run at repository root with Node 24 and the project dependencies.

```sh
node viewer/homes/select.mjs
node --test viewer/homes.test.mjs viewer/elmwood.test.mjs
node viewer/homes/check.mjs --openings
python3 street_build.py
node viewer/circuit-build.mjs
```

The selection and exhaustive checks use only tracked inputs. The latter
verifies the actual mesh tiles and both levels of joinery detail. Add
`--json` for per-row coverage. The Python checks use the model kit
environment plus the dependencies of the commercial roof builder.
Cache raw files outside the checkout. The following examples use
`$cache` for that directory. Save the City
[solar archive](https://gis.cambridgema.gov/download/shp/BASEMAP_RooftopSolarPanels.shp.zip)
as `$cache/RooftopSolarPanels.zip`. Only the two preparation commands
accept `--download` to retrieve missing USGS and aerial inputs.

```sh
python3 viewer/homes/test_roofs.py
python3 viewer/homes/laser.py "$cache/laser"
python3 viewer/homes/aerial.py "$cache/flights"
python3 viewer/homes/roof_fit.py "$cache/laser" "$cache"
python3 viewer/homes/roof_levels.py "$cache/laser"
python3 viewer/homes/mansards.py "$cache/laser"
python3 viewer/homes/roof_colors.py "$cache/laser" "$cache" "$cache/flights"
```

Compare the printed source fingerprints before refreshing a snapshot.
USGS tiles gave `c5e010c2d3858881a51c3537358b862d0e726f2280d293d0cf79e3ec653407b6`.
The paired City images gave `5b250b58109a69e5ca53bff3a0447ac2a832cc8bb1f9ef8540064ac1225bca09`.
The last four commands compare with the tracked results. Use `--write`
only after reviewing changes to the inputs and protected rows.
