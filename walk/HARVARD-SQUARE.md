# Harvard Square

[Open the street view](https://burhanazeem.github.io/open-cambridge/walk.html#street=harvard). The walk, the 3D atlas and the vector map share one illustrated Square. **Today** shows the plaza fenced for construction, as in fall 2026. **Brattle block** keeps today's scene and closes one block. **Car-free** shows the plaza finished. Choose **Geometry** in the walk for the City's shapes without it.

## What is drawn

- [The building list](../viewer/harvard-square-data.mjs) names 16 City footprints by row and building ID, with wall materials, floors, approximate heights and a source for each. Several have no matched mesh, or a footprint height that disagrees with the drawings below. Click a building for its note and source. The City's own height stays in the panel.
- [The current scene](../viewer/harvard-square-now.js) draws the fences, barriers, temporary asphalt, stopped traffic, the bank's rooftop sign and Lehman Hall's pilasters and pediment. Vehicles are invented, and one hides when the walk reaches it.
- [The generator](../viewer/harvard-square.js) draws those fronts, the kiosk and its sign, the round pavilion, the glass subway shelter, planters, benches, lamps and people. Shop names are left out. People are invented.
- [The paving script](harvard_square.py) cuts the brick areas out of the mapped streets into [harvard-square.json](harvard-square.json). Run it with `--check` to compare (needs shapely).
- With **Mass Ave street details** on, the [Avenue layer](AVENUE-NORTH.md) draws the fronts it names along Massachusetts Avenue (the Coop, College House, 1414, the Read Block, the Savings Bank and the Smith Campus Center) and the station entrance and elevator. This page's versions of those appear only with it off. The kiosk, the plaza, the Abbot Building and the rest are always drawn here.
- Six neighboring buildings change wall material only. The two Yard halls (rows 7604 and 7623) are brick in the 2019 aerial view. The brick on row 16992 is a guess.

## References, checked December 25, 2026

Now:

- [Cambridge Day, October 12, 2026](https://www.cambridgeday.com/2026/10/12/harvard-square-kiosk-purpose/), photograph by Nathan Metcalf: dark kiosk roof edge and sign, striped piers, green screening and orange barriers on the left, blue banners on the right, asphalt and brick in front, Lehman Hall behind. The exposure date is not stated.
- [Cambridge Day, December 23, 2026](https://www.cambridgeday.com/2026/12/23/harvard-square-plaza-reopening-delayed/), photograph by Michael F. Fitzgerald, captioned November 2026: red letters lit at night, blue and green banners beside orange and white barriers. The story reports that the plaza will miss its 2026 completion date.
- [Boston Globe, November 5, 2026](https://www.bostonglobe.com/2026/11/05/metro/harvard-square-kiosk/) (subscription), an October drone photograph by Danielle Parhizkaran: gray ribbed kiosk roof, bare earth on both sides of it, and a dark strip along the Yard side. Viewed small, so details are approximate.
- [City of Cambridge, Fall/Winter 2025](https://www.cambridgema.gov/digital/stories/2025/thecambridgelifefallwinter2025/therebirthoftheharvardsquarekiosk): the restored kiosk, and the bank's red rooftop letters and clock.
- [City project page](https://www.cambridgema.gov/Departments/publicworks/cityprojects/2021/harvardsquarekioskandplaza): work through the week of December 28, 2026, and an October 1, 2026 notice that the two large crosswalks' pavers would become asphalt until spring 2027. We found no photograph confirming the asphalt.
- Google Street View, dated September 2026 and viewed December 25, 2026, was used only to check that the fences, barriers, rooftop sign and traffic direction look right. Nothing was measured or copied from it.

Buildings and plaza design:

- [Kiosk and plaza plans, April 9, 2019](https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/chcmeetingfiles/case4093_plansc.pdf): page 12 (west side, photographed about 1983), pages 13 and 14 (photographs), page 27 (site plan), page 57 (aerial view).
- [Abbot Building permit set, March 20, 2018](https://www.cambridgema.gov/-/media/Files/CDD/ZoningDevel/specialpermitsadvisory/sp334/sp334_abbotbldg_20180320.pdf): photographs on page 11, elevations on pages 24 and 25.
- [Harvard Coop drawings, September 10, 2020](https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/chcmeetingfiles/case4402_plans.pdf): entrance photograph on page 2, elevation on page 10.

## Limits

- Fence lines are estimated from two photographs and the weekly notices. They move as work proceeds.
- The finished plaza in the car-free view follows the 2019 proposal, not an as-built survey.
- We read the dark strip in the fenced area as station waterproofing, which the City's notices describe. The photograph does not say so.
- The pavilion and the twin-globe lamps follow older photographs. Lamp positions come from the City's street light layer.
- Heights are approximate. Those for rows 7110, 16730, 16749, 16756, 16757, 16758, 16975, 16990 and 16991 are estimates. Rows 16976 and 16977 keep a doubtful 159 ft footprint height.
- The Abbot Building penthouse outline was set by hand from the elevations.
- No photographs are included. Municipal layers, walking boundaries and records are unchanged.

Run `node --test viewer/harvard-square.test.mjs` after a snapshot update. A drawing is skipped when its row and building ID no longer match.
