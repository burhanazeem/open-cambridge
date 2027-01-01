# Linear Park path, tables and chairs

[Open the gateway in Walk](../walk.html?view=first&light=day#point=-4772,7176) and walk into Linear Park from the east side of Cameron Avenue. The City rebuilt this part of the park in 2025 and 2026. Walk now draws the new path for about 500 feet, from the gateway to the loop at the Somerville line, with what stands beside it.

Four pale metal tables with two chairs each, four black armchairs and two black glider benches stand on a new brick terrace north of the path. [The terrace](../viewer/linear-park.mjs) and [the path](../viewer/linear-path.mjs) use local feet east and north of (761000, 2963000) in EPSG:2249. Geometry keeps the City record.

## Sources

All were checked December 31, 2026.

| Source | Date | Use |
| --- | --- | --- |
| [Linear Park reconstruction](https://www.cambridgema.gov/departments/publicworks/cityprojects/2025/linearparkreconstructionproject), City of Cambridge | Updates through December 2026 | The construction log lists the benches, tables and chairs, and dates the park reopening to December 23 |
| [Landscape Materials Plans, sheets LD-41 and LD-42](https://www.cambridgema.gov/-/media/Files/CDD/Transportation/Projects/LinearPark/linearpark_landscapematerialsplanset.pdf), City of Cambridge | November 2024 | Edges of the path, the loop and the terrace, and the planned places of furniture, lamps, boulders and gateway columns |
| City trees, footpaths and fences in Walk's street layers | December 23, 2026 snapshot | Position of the plans and the photographs |
| Thirteen private contributor photographs, IMG_4807 to IMG_4816, IMG_4819, IMG_4820 and IMG_4822 | December 30, 2026 | Places, turns, shapes, sizes and colors. The photographs stay private and no pixels are used |

## Terrace

The three photographs of the terrace were solved together with the feet of the furniture, the trees and the plan. The cameras agree within about 4 to 9 pixels in photographs 4,284 pixels wide. The plan was fitted to twelve City trees, with typical differences of 0.5 to 2.5 feet and one of 4. Treat positions as good to about two feet, and the spacing between neighboring pieces as good to about half a foot.

| Piece | Feet |
| --- | --- |
| Table | 2.4 high, 2.4 across, on a base 1.4 across |
| Pale chair | 2.7 high, feet 2 apart each way |
| Black armchair | 2.7 high, feet 2.1 by 1.8 |
| Glider bench | 2.8 high, 6.6 long |

The tables and pale chairs can be moved, so they're drawn where they stood on December 30, 2026. The three western tables were 5 to 9 feet from their places on the plan. The armchairs and gliders were within about 2.5 feet of theirs.

The south edge of the brick follows all three photographs, which agree within about half a foot. It runs up to three feet north of the line on the plan.

## Path

Both sheets were fitted to the City's trees. The plan's edges then follow the City's older path outline within about a foot over 600 feet. Each of the ten photographs along the path was placed from those edges, one or two known lamps and the phone's rough position.

Treat things across the path as good to about two feet. Along the path, and around the loop, positions can be off by five feet or more, because long straight edges say little about distance along them.

| Piece | Basis |
| --- | --- |
| Asphalt | Plan edges. From Elmwood Street to the loop the south edge is about two feet north of the plan line, as photographed |
| Gateway columns | Six columns, placed by the plan and two photographs. They're 6 to 10 feet high, and two have stone balls |
| Lamps | About 16.5 feet high. Four of the six are confirmed in photographs along the path and one in the terrace photographs. The one near (-4614, 7195) is mostly from the plan |
| Bike racks | Five posts with rings, 3 feet high, north of the path |
| Railway wheels | 2.55 feet across and 4.8 feet apart. Two photographs put them about 25 feet east of their place on the plan |
| Steps, rails and granite blocks | One photograph, IMG_4809 |
| Yard fence and wall | About 5 feet of chain link on a low concrete wall. This replaces City fence 13067 |
| North fence | Black iron. This replaces City fence 6613, and is chain link beside the parking lot |
| Stakes and rope | Temporary protection for new planting, drawn as it stood on December 30, 2026 |

## Estimates

- The fourth table and its chairs are partly hidden in every photograph. Their place comes from the tabletop, the chair backs and the plan.
- The backs of the gliders, their swinging links and the casting details on the armchairs are simplified.
- The far ends of the terrace follow the plan. The pattern of bricks is not a survey, and colors are matched by eye.
- The number of steps is four in the drawing. Their height and the slope of the bank behind them are estimates, because the City's ground is smoother there.
- The Trolley Square Park sign could be several feet nearer or farther from the path. Its tree and lettering are redrawn.
- There are seven bollards at Elmwood Street. Their spacing and distance from the lamp could be off by several feet.
- The tall black object beside the lamp by the parking lot was wrapped in plastic, so it's drawn as a wrapped column.
- Edges of planting beds, the low wall near Elmwood Street, the concrete on the green, and the hydrant, standpipe and green post there are rough.
- The east side of the loop follows the plan only.

Shrubs, new saplings, signs that could be carried away, construction equipment and overhead wires are not drawn. Neither are the log seats, Adirondack chairs and picnic table on the plans. They're on other sheets and aren't in the photographs, so nobody has confirmed here that they were installed. Nobody can sit on the chairs yet.

## Checks

Run `node --test viewer/linear-park.test.mjs viewer/linear-path.test.mjs viewer/bridge-barriers.test.mjs`. Compare the same position in Illustrated and Geometry.
