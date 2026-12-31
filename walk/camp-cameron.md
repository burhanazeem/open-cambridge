# Camp Cameron

[Open Camp Cameron in Walk](../walk.html?view=first&light=day#point=-4941,7186) and walk west from Cameron Avenue to the brick circle at the end of Linear Park. A steel hatch opens on a gramophone, and the hatch facing it opens on a tufted chaise. Two more hatches stay shut. This is "Underground Music" by Matthew Mazzotta, commissioned by Cambridge Arts through the Percent-for-Art Ordinance.

[The drawing](../viewer/camp-cameron.mjs) uses local feet east and north of (761000, 2963000) in EPSG:2249. The middle of the four hatches is at (-4941.6, 7202.3), turned 4.9 degrees clockwise from the grid. Geometry keeps the City record.

## Sources

All were checked December 31, 2026.

| Source | Date | Use |
| --- | --- | --- |
| [Linear Park reconstruction](https://www.cambridgema.gov/departments/publicworks/cityprojects/2025/linearparkreconstructionproject), City of Cambridge | Updates through December 2026 | Title, artist and commission. The log dates the installation to the week of November 2, 2026, the brickwork here to November 9 to 20 and the park reopening to December 23 |
| [Installation photograph](https://www.cambridgema.gov/-/media/Images/publicworks/cityprojects/linearpark/linearparkartinstallation113261.jpg), City of Cambridge | November 3, 2026 | Arrangement of the two open and two closed hatches |
| [Landscape Materials Plans, sheet LD-41](https://www.cambridgema.gov/-/media/Files/CDD/Transportation/Projects/LinearPark/linearpark_landscapematerialsplanset.pdf), City of Cambridge | November 2024 | Position and direction of the four hatches, tag G6 |
| [Public Footpaths](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_publicfootpaths), City of Cambridge GIS | December 23, 2026 snapshot | Walk footpath 355 bounds the brick |
| Six private contributor photographs, IMG_4801 to IMG_4806 | December 30, 2026 | Shape, color and lettering. The photographs stay private and no pixels are used |

## Measurements

Five of the photographs were solved together as one set of cameras, which agree within about five pixels. The four inch width of a paver sets the scale. That width is an assumption, and the hatch size on the plan broadly agrees with it.

| Part | Feet |
| --- | --- |
| Hatch frame | 5.53 by 4.13 |
| Gap between frames | 2.22 east to west, 1.06 north to south |
| Open lid | 4.72 long, leaning back at 62 degrees, top edge 4.17 above the brick |
| Horn | 3.05 across the mouth, tilted up 26 degrees |
| Chaise | 4.12 high at the back, before the padding |

The plan was fitted to the City base through seven trees and the edge of the circle, with differences of 0.5 to 2.5 feet. Treat the position as good to about two feet.

## Estimates

The relief on the horn, the exact line of the peach moldings, the depth of the tufting and the far sides of both pieces are estimates from the visible sides. Colors are matched by eye. The brick follows the photographs near the hatches. Its outer edge is assumed to follow the older circle in the City layer, because the City has not yet published the rebuilt paths. The pattern of charcoal bricks is not a survey.

The new benches, tables, paths and planting elsewhere in Linear Park are not drawn. People walk around both pieces, and nobody can sit on the chaise yet.

## Checks

Run `node --test viewer/camp-cameron.test.mjs viewer/bridge-barriers.test.mjs`. Compare the same position in Illustrated and Geometry.
