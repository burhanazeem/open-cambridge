# Building permits

The atlas and the walk show a card on any lot with a new construction permit. Where we have drawings, the card leads with a picture of the approved building and a button that opens it in 3D. In the walk, the card then shrinks to a switch between today's buildings and the approved design. A few permits from 2026 without drawings show a simple massing instead.

## New construction view

Choose **New construction** in the atlas to see every lot with an active permit. Teal marks a lot with a 3D model and gold marks a permit alone. Far out, pins that would touch share one pin with a count, and choosing it zooms in. The list on the side starts with the 3D models, largest first. You can also include permits that the City lists as complete.

In the walk, **New construction** under Display puts every approved building with a model on its lot at the same time. **Previous** and **Next** on the card go from one site to the next, and teal dots mark them on the little map. The atlas and the walk keep the view on when you move between them. Add `construction=1` to link to it, such as `Cambridge.html?construction=1` or `walk.html?construction=1#F_769180_2959123~roof`.

An active permit doesn't show that work has started. Some stay active after a building is finished.

## Permit list

[permits.py](permits.py) reads the City's [new construction permits](https://data.cambridgema.gov/d/9qm7-wbdc), which are public domain and start in 2018. It keeps twelve fields in [data/building-permits.csv](data/building-permits.csv). It leaves out applicant names, license numbers, contractors and costs.

A permit goes on a parcel when its map-lot names exactly one parcel. If the map-lot doesn't, the address has to. When the two disagree the permit is left out. On December 25, 2026 the City listed 389 permits, not counting two repeated rows, and we placed 362 of them on 264 parcels.

The heights, stories and home counts are what the applicant reported. An issued permit doesn't show that a building was finished or occupied. Alterations and demolitions are separate City lists and aren't included.

```sh
python3 permits.py --fetch
python3 atlas.py --ui-only
python3 street_build.py
```

If Python can't verify the City's certificate on your computer, save the address printed by `python3 permits.py --url` as a CSV and run `python3 permits.py --fetch --file saved.csv`.

## Card

The card says "New construction coming" for an active permit issued since 2026. Older permits can stay active after a building is finished, so their cards only say there's a permit. When several permits cover one lot, the card never adds up their homes. The atlas works offline, so it carries its own copy of the permits. `permits.py --check` compares the two.

Everything else on the card is behind **Permit details**.

## Pictures

[walk/permit-pictures](walk/permit-pictures/) holds one small picture for each model, drawn from the model itself. To draw them again after changing a model, run the command below and open the address it prints in Chrome. It stops when the pictures are saved.

```sh
python3 permit_pictures.py
python3 permit_pictures.py --check
```

The pictures aren't inside the atlas file. A downloaded atlas loads them from the public site and leaves them out when it's offline.

## Massing

A massing is a see-through block that shows how big a permitted building is. It isn't the design. [massing.mjs](viewer/massing.mjs) makes it from the permit's height, stories and floor area and the City's lot outline:

1. Divide the floor area by the stories to get one floor.
2. Shrink the lot's outline until it has that area. If one floor is larger than the lot, use the whole lot.
3. Raise it to the listed height, with a line at each story.

The permit doesn't say where the building sits, so the block goes near the middle of the lot and today's buildings stay in view. Floor area can include a basement, which makes the block too wide. Values are drawn as the applicant reported them. A lot with a model from the drawings doesn't get a massing.

On December 25, 2026 there were 46 permits issued in 2026 with a height. We couldn't place two on a parcel, 39 have a model from the drawings and four have a massing. The last one, at 15 Mt Auburn St, would cover less than a fifth of its lot, so any position would be a guess. Its card says why nothing is drawn.

## Approved buildings

We've modeled 53 buildings or groups of buildings from the drawings filed with 66 permits. Each file in [data/permit-models](data/permit-models/) holds the dimensions we read, with the sheet numbers, dates and limits. [permit-shape.mjs](viewer/permit-shape.mjs) turns the dimensions into a building. The drawings themselves aren't copied here because they belong to their authors.

This is a proposal layer. It shows only in the Illustrated view, it never changes the City's footprints or models, and Geometry always shows the City record. Link to one with its permit number and lot, such as `walk.html?permit=1406551#F_769180_2959123`.

Some lots have one permit for each home. One file then covers all of them and lists the other permit numbers under `records`. A file also lists the City footprints it takes the place of under `replaces`. Most of those buildings are coming down. A few, such as 10 Hilliard Pl, are being kept and changed, and the file's notes say so. If the list is empty, today's buildings stay and the new one goes beside them.

We left out 65 Fresh Pond Pkwy and 46-48 Fayette St because their drawings don't show where the building sits on the lot.

| Building | Permits | Drawings |
| --- | --- | --- |
| [214 Allston St](data/permit-models/1423522.json) | [1423522](https://cambridgema.portal.opengov.com/records/1423522) | Khalsa Design, November 2025 |
| [78 Bolton St](data/permit-models/1440687.json) | [1440687](https://cambridgema.portal.opengov.com/records/1440687) | Context, November 2026 |
| [309 Broadway](data/permit-models/1362396.json) | [1362396](https://cambridgema.portal.opengov.com/records/1362396) | Context, March 2026 |
| [44 Callender St](data/permit-models/1441890.json) | [1441890](https://cambridgema.portal.opengov.com/records/1441890) | Stack Architecture, April 2026 |
| [58 Cedar St](data/permit-models/1453043.json) | [1453043](https://cambridgema.portal.opengov.com/records/1453043) | Khalsa Design, September 2026 |
| [35 Cherry St](data/permit-models/1409168.json) | [1409168](https://cambridgema.portal.opengov.com/records/1409168), [1410320](https://cambridgema.portal.opengov.com/records/1410320), [1410348](https://cambridgema.portal.opengov.com/records/1410348) | Davis Square Architects, September 2025 |
| [45 Cherry St](data/permit-models/1424181.json) | [1424181](https://cambridgema.portal.opengov.com/records/1424181) | Kelly Boucher Architecture, January 2026 |
| [288 Columbia St](data/permit-models/1434327.json) | [1434327](https://cambridgema.portal.opengov.com/records/1434327) | Khalsa Design, December 2025 |
| [307 Columbia St](data/permit-models/1437899.json) | [1437899](https://cambridgema.portal.opengov.com/records/1437899) | Peter Quinn Architects, March 2026 |
| [9 Copley St](data/permit-models/1433089.json) | [1433089](https://cambridgema.portal.opengov.com/records/1433089) | Khalsa Design, Inc, April 2026 |
| [5 Craigie Cir](data/permit-models/1412829.json) | [1412829](https://cambridgema.portal.opengov.com/records/1412829) | SOUSA design Architects, October 2025 |
| [55 Crescent St](data/permit-models/1441923.json) | [1441923](https://cambridgema.portal.opengov.com/records/1441923) | Kelly Boucher Architecture, February 2026 |
| [91 Cushing St](data/permit-models/1413713.json) | [1413713](https://cambridgema.portal.opengov.com/records/1413713) | Kelly Boucher Architecture, October 2025 |
| [30 Dudley St](data/permit-models/1443140.json) | [1443140](https://cambridgema.portal.opengov.com/records/1443140) | LR Designs, June 2026 |
| [15 Fairmont St](data/permit-models/1442131.json) | [1442131](https://cambridgema.portal.opengov.com/records/1442131) | Zephyr Architects, March 2026 |
| [29 Follen St](data/permit-models/1424863.json) | [1424863](https://cambridgema.portal.opengov.com/records/1424863) | Kelly Boucher Architecture, March 2026 |
| [15 Forest St](data/permit-models/1438023.json) | [1438023](https://cambridgema.portal.opengov.com/records/1438023) | Zephyr Architects, March 2026 |
| [68 Francis Ave](data/permit-models/1414966.json) | [1414966](https://cambridgema.portal.opengov.com/records/1414966) | Slocum Hall Design Group, November 2025 |
| [452 Franklin St](data/permit-models/1475689.json) | [1475689](https://cambridgema.portal.opengov.com/records/1475689) | Charles Rose Architects Inc, October 2026 |
| [550 Franklin St](data/permit-models/1429294.json) | [1429294](https://cambridgema.portal.opengov.com/records/1429294) | Hammer Design & Development, February 2026 |
| [202 Garden St](data/permit-models/1440191.json) | [1440191](https://cambridgema.portal.opengov.com/records/1440191) | LR Designs Inc, August 2026 |
| [181 Grove St](data/permit-models/1412575.json) | [1412575](https://cambridgema.portal.opengov.com/records/1412575), [1411197](https://cambridgema.portal.opengov.com/records/1411197), [1412562](https://cambridgema.portal.opengov.com/records/1412562), [1412570](https://cambridgema.portal.opengov.com/records/1412570) | Kelly Boucher Architecture, February 2026 |
| [174 Hamilton St](data/permit-models/1446464.json) | [1446464](https://cambridgema.portal.opengov.com/records/1446464) | Khalsa Design, August 2026 |
| [210 Hamilton St](data/permit-models/1446460.json) | [1446460](https://cambridgema.portal.opengov.com/records/1446460) | Khalsa Design, August 2026 |
| [10 Hilliard Pl](data/permit-models/1356042.json) | [1356042](https://cambridgema.portal.opengov.com/records/1356042) | The Galante Architecture Studio, April 2024 |
| [66 Holworthy St](data/permit-models/1450428.json) | [1450428](https://cambridgema.portal.opengov.com/records/1450428) | Kelly Boucher Architecture, July 2026 |
| [12 Hubbard Park Rd, second home](data/permit-models/1405905.json) | [1405905](https://cambridgema.portal.opengov.com/records/1405905) | SMMA, September 2025 |
| [11 Ivy St](data/permit-models/1402990.json) | [1402990](https://cambridgema.portal.opengov.com/records/1402990) | Studio47 Architects, December 2025 |
| [96 Jackson St](data/permit-models/1414031.json) | [1414031](https://cambridgema.portal.opengov.com/records/1414031) | KDI Architecture, November 2025 |
| [47-49 Jay St](data/permit-models/1423598.json) | [1423598](https://cambridgema.portal.opengov.com/records/1423598), [1463784](https://cambridgema.portal.opengov.com/records/1463784) | Khalsa Design, June 2026 |
| [66 Kinnaird St](data/permit-models/1415405.json) | [1415405](https://cambridgema.portal.opengov.com/records/1415405) | Peter Quinn Architects, October 2025 |
| [73 Kirkland St](data/permit-models/1439901.json) | [1439901](https://cambridgema.portal.opengov.com/records/1439901) | IK Studio, March 2026 |
| [194 Lakeview Ave](data/permit-models/1419135.json) | [1419135](https://cambridgema.portal.opengov.com/records/1419135), [1419233](https://cambridgema.portal.opengov.com/records/1419233) | DB Project Design, October 2025 |
| [109 Lakeview Ave, rear house](data/permit-models/1431854.json) | [1431854](https://cambridgema.portal.opengov.com/records/1431854) | Khalsa Design, April 2026 |
| [23 Montague St](data/permit-models/1423524.json) | [1423524](https://cambridgema.portal.opengov.com/records/1423524) | Khalsa Design, September 2025 |
| [55 Murray Hill Rd](data/permit-models/1422531.json) | [1422531](https://cambridgema.portal.opengov.com/records/1422531) | Context, July 2026 |
| [85 Normandy Ave](data/permit-models/1446064.json) | [1446064](https://cambridgema.portal.opengov.com/records/1446064) | Khalsa Design, August 2026 |
| [162 Otis St](data/permit-models/1488161.json) | [1488161](https://cambridgema.portal.opengov.com/records/1488161) | Guzman Architects, September 2026 |
| [135 Oxford St](data/permit-models/1469041.json) | [1469041](https://cambridgema.portal.opengov.com/records/1469041) | Khalsa Design, Inc, September 2026 |
| [48-50 Park Ave](data/permit-models/1418296.json) | [1418296](https://cambridgema.portal.opengov.com/records/1418296) | Khalsa Design, December 2025 |
| [37 Plymouth St](data/permit-models/1437801.json) | [1437801](https://cambridgema.portal.opengov.com/records/1437801) | GCD Architects, March 2026 |
| [51 Porter St](data/permit-models/1416292.json) | [1416292](https://cambridgema.portal.opengov.com/records/1416292) | Peter Quinn Architects, May 2026 |
| [158 Putnam Ave](data/permit-models/1413466.json) | [1413466](https://cambridgema.portal.opengov.com/records/1413466) | KDI Architecture (Khalsa Design), February 2026 |
| [79 Rice St](data/permit-models/1436326.json) | [1436326](https://cambridgema.portal.opengov.com/records/1436326) | Khalsa Design, September 2026 |
| [44 Russell St, Units 2 to 6](data/permit-models/1444374.json) | [1444374](https://cambridgema.portal.opengov.com/records/1444374), [1444562](https://cambridgema.portal.opengov.com/records/1444562), [1444579](https://cambridgema.portal.opengov.com/records/1444579), [1444617](https://cambridgema.portal.opengov.com/records/1444617), [1444640](https://cambridgema.portal.opengov.com/records/1444640) | Hammer Design & Development with Suzumori Architecture, August 2026 |
| [102 Sciarappa St](data/permit-models/1388909.json) | [1388909](https://cambridgema.portal.opengov.com/records/1388909) | dhA, April 2026 |
| [18 Thingvalla Ave](data/permit-models/1407423.json) | [1407423](https://cambridgema.portal.opengov.com/records/1407423) | Khalsa Design, March 2026 |
| [33 Thingvalla Ave](data/permit-models/1412594.json) | [1412594](https://cambridgema.portal.opengov.com/records/1412594) | Khalsa Design Inc, August 2025 |
| [235 Third St](data/permit-models/1406551.json) | [1406551](https://cambridgema.portal.opengov.com/records/1406551) | Anderson Porter Design, September 2026 |
| [34 Wendell St](data/permit-models/1412115.json) | [1412115](https://cambridgema.portal.opengov.com/records/1412115) | Hammer Design & Development with GCD Architects, October 2025 |
| [16 Worcester St](data/permit-models/1399810.json) | [1399810](https://cambridgema.portal.opengov.com/records/1399810) | HEXI, LLC, June 2026 |
| [168 and 170 Allston St](data/permit-models/1453594.json) | [1453594](https://cambridgema.portal.opengov.com/records/1453594), [1453601](https://cambridgema.portal.opengov.com/records/1453601) | GCD Architects, April 2026 |
| [108 and 110 Harvey St](data/permit-models/1480638.json) | [1480638](https://cambridgema.portal.opengov.com/records/1480638), [1480663](https://cambridgema.portal.opengov.com/records/1480663) | Hammer Design & Development, August 2026 |

### Placement

We fitted the corners of the lot on each site plan to the FY2027 parcel by turning and shifting it, without scaling. Most corners land within 2 ft. Each file gives its largest difference. The largest of all is 5.2 ft at 58 Cedar St, where the City's lot is about 7 ft longer along the street than the lot on the plan. At 51 Porter St the City's rear lot line is about 10 ft from the survey's, so we fitted the front corners and the existing house instead.

### Limits

- We read lengths from the written dimensions where we could, and from the scale of the drawings where we couldn't.
- Many sets don't name colors. Each file says when a color is our choice.
- Some sets are schematic or marked as drafts, so the finished building may differ. Those files say so.
- Panel joints, board widths and railings are illustrative. The walk's ground is a coarse terrain grid. Each building's average grade sits at the average ground around it, and a plain footing fills the gap on the low side of a slope. The high side can cover the bottom of a wall. Rooftop equipment, planting and bike racks are left out.
- An issued permit doesn't show that a building was started or finished.

### Heights

The permit's height is what the applicant reported. These are the buildings where the drawings put the main roof more than 1.5 ft away from it. We drew what the drawings show, and each file explains what we found.

| Building | Permit height | Main roof in the drawings |
| --- | --- | --- |
| 78 Bolton St | 45 ft | 36.3 ft |
| 309 Broadway | 33.5 ft | 37.4 ft |
| 58 Cedar St | 40 ft | 34.5 ft |
| 35 Cherry St | 40 ft | 38.0 ft |
| 45 Cherry St | 35 ft | 30.5 ft |
| 9 Copley St | 35 ft | 32.9 ft |
| 96 Jackson St | 55 ft | 33.1 ft |
| 47-49 Jay St | 45 ft | 35.5 ft |
| 73 Kirkland St | 44 ft | 35.2 ft |
| 37 Plymouth St | 44.75 ft | 43.0 ft |
| 79 Rice St | 34 ft | 31.9 ft |
| 18 Thingvalla Ave | 35 ft | 32.5 ft |
| 16 Worcester St | 35 ft | 31.5 ft |

### 235 Third St

- The outlines come from sheets A1.1, A1.2 and A1.7. The heights, windows and wall panels come from A2.1 to A2.4. Lengths were read at 1/4 inch to the foot and are good to about 0.2 ft.
- The roof is 66.85 ft above average grade, as on the permit. The elevations write 66'-0" from the ground floor. The stair and elevator tower goes higher.
- The cover rendering shows red strips on Bent St, but sheet A2.2 names a white panel there, so we drew white.
