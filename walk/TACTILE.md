# Warning panels at mapped pedestrian ramps

Detailed Walk draws **3,246 illustrative cast iron panels** from 4,594 candidate ramp points in the Cambridge grid. The other 1,348 lack a clear fit under the rules below. The markers and local slopes add visual detail only. They do not establish installed panels, grades, curb cuts, accessibility or safe crossing routes. Geometry mode, picking and City records retain the source data.

## References

Checked December 26, 2026.

- The City of Cambridge [DPW pedestrian ramps layer](https://www.cambridgema.gov/gis/gisdatadictionary/dpw/dpw_pedestrianramps) identifies City-maintained ramps. The [grid snapshot](../grid/sources.csv) records the January 5, 2026 layer revision. The drawing starts from the existing [grid](../grid/README.md) point and row ID. The inventory does not establish the warning strip's bearing, width or presence. The [street snapshot](../STREETS.md) supplies curbs, road and sidewalk outlines from other dates.
- The City's [pedestrian curb ramp policy](https://www.cambridgema.gov/cdd/transportation/gettingaroundcambridge/byfoot/walking/accessability) specifies cast iron panels for new work. The [Huron A Sewer Separation Project, contract 8A](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationhuronaconstruction/080095tw1rg4.pdf#page=14), September 2012, sheet RG-2, shows a two-foot minimum depth, 2.35-inch dome spacing, 0.9-inch diameter and 0.2-inch rise. The rendering uses this detail as a typical example. The two adjacent square castings, four-foot total width, joint and worn finish are illustrative.
- The [DPW five-year plan](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/5yearstreetsidewalkplan/cambridge5yp572023.pdf#page=27), 2023, printed page 26, shows a brown strip and pale concrete beside a striped crossing at the Kendall Hotel. The photograph has no observation date on that page. Its color contrast informed the original procedural textures.

## Fitting a panel

[The generator](tactile.py) projects the ramp point onto a mapped curb within 7.5 ft and takes a chord of up to four feet for the local bearing. A probe 1.2 ft past the curb must land on a road. The center moves the other way by 1.5, 1.9 or 2.3 ft. It must stay within six feet of the ramp point. Median displacement in this snapshot is 1.73 ft.

The full four-by-two-foot plate must fit on sidewalk polygons, clear of roads, parking and driveways. It must leave 0.3 ft at curb lines and a foot around mapped tree, light, hydrant and utility pole points. The layout also reserves a foot around estimated signal supports, 1.5 ft around rack, bin and grate centers, and four feet around bench centers in the Hampshire and Mass Ave studies. The full ramp flare leaves half a foot around stationary Mass Ave pedestrians and the Harvard Square brick overlay. These are illustration clearances. When two plates would be within 0.2 ft, the closer source match wins. For example, Hampshire and Prospect has a fit for row 680 at (3542.1, −2131.4) in local feet. Row 2180 nearby is too close to a mapped streetlight.

Each [cached row](tactile.json) gives the one-based DPW source row, fitted east and north in tenths of a survey foot from the Walk origin and bearing in milliradians counterclockwise from east. [The renderer](../viewer/tactile.mjs) batches the plates within 430 ft of the block center. Each starts as two triangles. A shared normal map renders the raised dome pattern. Within 325 ft, [the ramp profile](../viewer/ramp-grades.mjs) lowers the panel, curb and surrounding surfaces by up to 0.37 ft. Where flares meet, the larger drop applies. The viewer then fits these surfaces to the same terrain as the road.

## Reproduce

From the repository root with Python 3.13, the pinned requirements and Node 24, run the following offline checks.

```sh
python3 walk/tactile.py --check
python3 walk/approach_signs.py --check
node --test viewer/tactile.test.mjs
```

Run `python3 walk/tactile.py` to regenerate the layout. Recheck the STOP sign positions afterward because their fit depends on ramp clearance. Rebuild Walk using [the project instructions](../README.md#rebuild-the-snapshot) after changing the layout or renderer.
