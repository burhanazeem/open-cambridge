# Walking Massachusetts Avenue

In Walk, choose **Views → Walk Mass Ave**. The starting point is the street at Prospect, facing toward City Hall. Drag right to see the corner shops, turn around to walk toward the Middle East, or choose a different light. Click a building to compare its illustrated finish and source values. Several building cards link directly to photographs.

- **Display → Mass Ave street details** switches off the whole treatment, including its height estimates. Other citywide finishes stay available.
- **Geometry** restores the source view, including the original fallback heights. The parcel inspector keeps the City values in both modes.
- **Central Square** in Views still opens the separate camera study, including the 1916 comparison. No current business or street fixture is evidence for the historical model.

![Mass Ave at Prospect in morning light, with the previous street view on the left and the new illustration on the right](mass-ave-comparison.jpg)

*Same camera, facing City Hall. The left side shows the earlier Walk build and the right side shows the new illustration. Both views use Morning light. This screenshot documents the rendering. For photographic evidence, see the [photo guide](AVENUE-REFERENCES.md).*

## Scope and sources

The [photo guide](AVENUE-REFERENCES.md) ties the 43 entries in the [drawing schedule](../viewer/avenue-catalog.mjs) to the December 23, 2026 snapshot. These are studies of specific frontages between about 424 and 765 Massachusetts Avenue. They mix dates. Do not use the drawn signs as a current business directory. At 567 and 605, the permit and business names disagree. The renderer uses the names on the businesses’ sites.

Elsewhere, the viewer can draw anonymous details on a supported commercial wall facing the avenue. It leaves existing custom studies in place. The [street furniture notes](avenue-life.md) describe the mapped fixtures, Central station entrances and illustrative people and cars. Street surfaces, markings, curbs, tree positions and the walking graph come from the existing layers. The weathering, red paving in Central, dark kiosk finish on row 15272, lamp styles, window reflections, furnishings, foliage colors and traffic light phases are artistic choices. Paint wear follows the mapped road without measuring the location of any particular repair.

### Where height is uncertain

Twenty entries lack a matched City mesh. Some adjacent footprint records share the same high peak even where photographs show different rooflines. For example, the footprint peak of 193.6 ft at the Savings Bank Building conflicts with the photographed three-story front. The illustration uses the earlier [Central Square study](../journey/central/README.md) for that building and the Dowse building. The remaining values represent approximate bands for the low-rise street wall, chosen from the block views and storey rhythm. A parcel assessment can describe only part of a building. These are drawing dimensions in feet, with no survey precision.

| Frontage rows | Illustrated height in feet, in row order |
| --- | --- |
| 16877, 17034 | 37.73, 42.65 |
| 17025, 16856, 17481 | 26, 30, 42 |
| 17164, 14236, 17031, 17029 | 37, 36, 34, 39 |
| 17162, 16876, 16874, 17800, 16878 | 34, 28, 33, 36, 31 |
| 16885, 16884, 16883, 16882, 16881, 16880 | 41, 38, 38, 39, 37, 31 |

The source arrays and model tiles stay intact. Both row and City ID have to match before an override applies. A registered model takes precedence. Recheck the schedule, photos, parcel overlaps and tests after changing snapshots. A later roof survey, sections or a reliable 3D match would be better evidence.

## Rendering and reuse

The walk loads the illustration near Massachusetts Avenue. It tests the extent of a wall against its triangles and the road direction before placing windows. Street trim, panels and signs share batches with per-building selection IDs. At greater distances, simple footprint walls fill in the skyline. The illustrated skyline and people are hidden in Rooftops. The reflection and shading model samples the local roof field, so the outline of a neighboring building can move across glass as you walk. Reflected window patterns and room layouts are procedural. Phones use smaller fields, shorter traces and fewer figures.

We adapted parts of [Boston Drive](https://github.com/acoh64/Boston-Drive/tree/29f2db1478470846ac07c582601fb9fd8493440e), copyright 2026 acoh64 and Boston Drive contributors, under the [MIT license](../viewer/BOSTON-DRIVE-LICENSE). The build includes the notice in the distributed walk bundle.

| Boston Drive source | Open Cambridge implementation |
| --- | --- |
| `glazing/interior.js`, `daylight/curtain.js`, `cityFinish.js` | [Interior projection, blinds and reflected blocks](../viewer/avenue-glass.mjs) using [locally drawn room artwork](../viewer/avenue-rooms.mjs) |
| `daylight/overhead.js` | [Roof field and sky exposure](../viewer/avenue-light.mjs) adapted to the local survey grid |
| `streets/asphalt.js`, `surface/film.js` | [Pavement shading](../viewer/avenue-asphalt.mjs) using Cambridge centerlines |

Boston Drive’s shop schedule was a secondary visual reference. No game models, logos, audio, database exports or photos were imported. See the [upstream credits](https://github.com/acoh64/Boston-Drive/blob/29f2db1478470846ac07c582601fb9fd8493440e/NOTICE.md).

## Reproduce the checks

Follow the [snapshot build](../README.md#rebuild-the-snapshot), then run the following commands from the project root.

```sh
python3 street_build.py
node --test viewer/avenue*.test.mjs
python3 check_project.py --viewer
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the street](http://127.0.0.1:8000/walk.html?light=autumn#street=central) and [the same camera without the new details](http://127.0.0.1:8000/walk.html?light=autumn&avenue=0#street=central). Check the 675 building card, turn around toward Essex Street and compare Geometry, Daylight and After rain. Return to the same intersection after visiting another part of the city. The general building coverage CSVs describe the base facade generator. The optional avenue illustration has its own tests.
