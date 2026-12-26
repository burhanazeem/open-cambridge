# How a proposed building fits on a lot

Each design replaces the buildings on one mapped parcel with one connected building. The model starts with the yard and height envelope from the street viewer. It reserves space at ground level, then fits a floor at each story. The result is one possible arrangement to investigate. A survey, title records, an architectural plan and review by the City could change it.

## A small example

Imagine a rectangular C-1 lot, 48 ft wide and 152 ft deep, with a street along the short edge. After a 10 ft front yard and 5 ft on the other sides, the outline measures 38 by 137 ft. The lot has 7,296 ft².

* The 30% open space requirement comes to 2,188.8 ft². At least 1,094.4 ft² must meet the private standard and at least 1,094.4 ft² must be permeable.
* A private garden across the rear can be 48 ft wide and 22.8 ft deep. The last 5 ft already lie inside the required yard. The building gives up another 17.8 ft of depth.
* This leaves 38 × 119.2 = **4,529.6 ft² per floor**. The ground left open totals 2,766.4 ft², including the garden. Four floors give 18,118.4 ft² before deductions. A six-story design gives 27,177.6 ft² before deductions and depends on meeting the additional height conditions.

The narrow yards alone cannot supply a private garden with both dimensions at least 15 ft. The calculation assumes planted, permeable yards and garden, with suitable access and slope. On a real parcel the irregular boundary and the street direction can change the result.

## What the calculation does

1. Decode the viewer’s outlines, including holes, from tenths of a foot. Intersect the ground outline with the original parcel polygon. Preserve all the yard cuts. The model never enlarges a wall for a possible projection, neighboring setback or shared wall.
2. Align the drawing to the longest mapped primary frontage or, if none, the longest available frontage. Where a private area is required, first try a full-width rear garden. On irregular lots try narrower rectangles, including off-center options. Test each rectangle against the actual lot. Reserve the full strip behind the garden’s front edge to avoid counting detached building fragments.
3. Where a corridor building is at least nine stories, reserve a connected street-edge space for public use equal to at least 10% of the lot. Street coordinates in the viewer have been simplified and rounded. The contact test allows 0.01 ft plus the diagonal of the two 0.05 ft rounding errors. This tolerance applies only to contact with the mapped frontage.
4. For corridor footprints longer than 200 ft along the selected street, cut 15 by 15 ft recesses at even intervals. A second frontage, angled façade or irregular street needs a design review. Trim from the rear only when the area left outside the footprint still falls short of the total open space target. A yard can supply qualifying open space. Count each square foot once toward the total even if it meets several standards.
5. Fit the stories inside the height selected by the caller. Use equal heights, except on a corridor with a primary frontage where the first story is at least 15 ft and the others share the balance. Three stories within 35 ft then use 15, 10 and 10 ft. Assume the ground floor, adjacent sidewalk and grade align. If any part of a story crosses a setback height, use the more restrictive outline for that story. Keep each plate inside the one below. For corridor stories extending above 100 ft, limit each modeled floor to 15,000 ft².
6. If a design requires active uses, intersect the ground plate with the union of the 50 ft bands along the primary frontages. Reserve 60% of that intersection for active uses. The calculation uses the gross outline as an estimate of the interior band and treats that reservation as nonresidential. The caller subtracts it once from housing space.

The search keeps the largest suitable connected component at each step. Like the viewer, it screens out pieces that cannot contain a disk just over 10 ft in diameter. This is a modeling choice. Long thin wings and irregular rooms can still be impractical. A missed layout means this search did not find a fit. Separate wings, another court, a deck or an eligible roof could give a different answer.

## Legal checks and limits

The [City’s ordinance page](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/ordinance) links to the current text. References use [November 2026 Supplement 9](https://library.municode.com/downloadarchive/15643/489147), checked December 25, 2026. Page numbers refer to the PDF viewer.

| Rule | How it affects this scenario |
|---|---|
| Article 2 p. 42, §§5.22–5.22.4(a) pp. 88–90, §5.40(1) p. 106 | Private space at grade needs both dimensions at least 15 ft, slope at most 10%, and qualifying access and openness. Exclude driveways, parking and walks from private area. The model assumes qualifying open ground outside the building, with enough permeability and growing depth. Check actual soil, landscaping, shade, routes and utilities. |
| Table 5-1 pp. 104–105, §5.40(10), (18) pp. 107, 109–110 | The caller supplies the district ratio. Check neighboring districts in C-2A. BB-1 and BB-2 need a use-specific split of the 15% and separate Green Street landscaping review. The all-residential test assumes a qualifying private-space use. |
| §§5.23–5.25 pp. 90–98, §5.40(2–4) p. 106 | The base C-1 limit is 4 stories and 45 ft. Six stories and 74 ft require at least 5,000 ft² and §11.203 compliance. Roof equipment, eligible projections, flood height relief, additions, below-grade floors and other exclusions need separate review. |
| §§17.704–705 pp. 425–429 and §§17.804–805 pp. 435–439 | The caller supplies active-use and inclusionary conditions. The open-space ratio reaches 15% at seven stories on Cambridge Street and nine on Massachusetts Avenue. The 10% public or publicly beneficial area for nine or more stories is part of this total and must be accessible at reasonable times. Confirm permitted ground-floor uses, façade design, actual street lines, entrances, sidewalk elevations and any relief. |
| §§19.51–52 pp. 470–472, §19.59 p. 475 | For qualifying projects of at least 25,000 ft², test at least 15% green or permeable area. The caller can raise the open-space ratio to reserve it on site. A qualifying same-owner lot within 300 ft may provide that area if counted only once. Check residential edge planes, setbacks, long façades and other design controls separately. Corridor rules generally substitute their own standards. |
| Article 2 p. 40, §11.203 pp. 197–201 | Physical plate areas are estimates. Apply the 10-unit **or** 10,000 ft² residential gross floor area test to the qualifying project. Affordability generally covers 20% of dwelling unit **net** area. Verify phasing, ownership, unit mix and actual gross and net areas with the [City’s inclusionary plan form](https://www.cambridgema.gov/-/media/files/cdd/housing/inclusionary/ihpplanform.pdf#page=2). |

The model does not lay out stairs, lifts, utilities, setbacks for fire access, daylight, bicycle facilities, landscaping or a Cool Score design. It does not establish the legal zoning lot, a right to demolish, or approval under zoning, historic, flood or building rules. The [project worksheets](../lots/SITE.md) cover related checks.

## Developer notes

`plates(lot, stack, stories, height, open_pct, fronts, primary, active, corridor, *, private_pct=None, outline=False)` takes a Shapely polygon or multipolygon and street lines in EPSG:2249. Supply the viewer’s packed stack of tiers for one district. The tier with a zero outline repeats the previous outline. Both percentages use the full GIS lot area. Pass `private_pct` explicitly for district-specific testing. The fallback assumes 15% private when total open space is 30%, zero otherwise.

The result gives `floors` including active area, story tops in `tops`, and areas in square feet for `lot`, `open`, `court`, `public`, `active` and `recess`. The private court and the public reservation are included in open space. Recess area reports the initial footprint cut. With `outline=True` the result also contains the ground polygon in EPSG:2249. The function returns `None` if it cannot fit a requested layout. Inputs and results retain floating point precision. Allow for clipping noise around exact boundaries.

Run `python3 -B -m unittest capacity.test_plates` at the repository root. Tests use synthetic parcels, including rotated and tapered lots, holes, split components, repeated tiers, overlapping primary-street bands and a 100 ft height boundary.
