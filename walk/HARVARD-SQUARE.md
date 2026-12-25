# Harvard Square

[Open the street view](https://burhanazeem.github.io/open-cambridge/walk.html#street=harvard). The walk, the 3D atlas and the vector map share one illustrated Square. Choose **Geometry** in the walk for the City's shapes without it.

## What is drawn

- [The building list](../viewer/harvard-square-data.mjs) names 16 City footprints by row and building ID, with wall materials, floors, approximate heights and a source for each. Several have no matched mesh, or a footprint height that disagrees with the drawings below. Click a building for its note and source. The City's own height stays in the panel.
- [The generator](../viewer/harvard-square.js) draws those fronts, the kiosk and its sign, the round pavilion, the glass subway shelter, planters, benches, lamps and people. Shop names are left out. People are invented.
- [The paving script](harvard_square.py) cuts the brick areas out of the mapped streets into [harvard-square.json](harvard-square.json). Run it with `--check` to compare (needs shapely).
- Four neighboring buildings change wall material only. The brick on row 16992 is a guess.

## References, checked December 25, 2026

- [Kiosk and plaza plans, April 9, 2019](https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/chcmeetingfiles/case4093_plansc.pdf): page 12 (west side, photographed about 1983), pages 13 and 14 (photographs), page 27 (site plan), page 57 (aerial view).
- [Abbot Building permit set, March 20, 2018](https://www.cambridgema.gov/-/media/Files/CDD/ZoningDevel/specialpermitsadvisory/sp334/sp334_abbotbldg_20180320.pdf): photographs on page 11, elevations on pages 24 and 25.
- [Harvard Coop drawings, September 10, 2020](https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/chcmeetingfiles/case4402_plans.pdf): entrance photograph on page 2, elevation on page 10.
- [City project page for the plaza](https://www.cambridgema.gov/Departments/publicworks/cityprojects/2021/harvardsquarekioskandplaza): work was still under way in December 2026.

## Limits

- The plaza follows the 2019 proposal, not an as-built survey. It is under construction, so the finished layout can differ.
- The pavilion, the raised brick crossing and the twin-globe lamps follow older photographs. Lamp positions come from the City's street light layer.
- Heights are approximate. Those for rows 7110, 16730, 16749, 16756, 16757, 16758, 16975, 16990 and 16991 are estimates. Rows 16976 and 16977 keep a doubtful 159 ft footprint height.
- The Abbot Building penthouse outline was set by hand from the elevations.
- No photographs are included. Municipal layers, walking boundaries and records are unchanged.

Run `node --test viewer/harvard-square.test.mjs` after a snapshot update. A drawing is skipped when its row and building ID no longer match.
