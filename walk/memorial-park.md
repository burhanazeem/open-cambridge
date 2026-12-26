# Trees and fixtures along Memorial Drive

The race and the Walk share this layer, separate from the municipal building and parcel layers. The counts below describe the game. The model does not establish which trees remain, which lights are working or which areas are accessible today.

## Inputs

These [City of Cambridge GIS](https://www.cambridgema.gov/gis) layers carry the [Open Data Commons Public Domain Dedication and License 1.0](https://opendatacommons.org/licenses/pddl/1.0/). Metadata and geometry checked December 25, 2026.

| Layer | Source and date | Use in the race |
| --- | --- | --- |
| [Street trees](https://www.cambridgema.gov/gis/gisdatadictionary/environmental/environmental_streettrees) | City revision November 30, 2026. The [street manifest](street-sources.json) records the extract. | 1,411 selected inventory points within 215 ft. Diameter in inches guides the choice of model size. A missing diameter has a seeded fallback. |
| [Non-City street lights](https://www.cambridgema.gov/gis/gisdatadictionary/infra/infra_streetlightsnotcityowned) | April 14, 2010 aerial survey. City revision January 20, 2016. | 262 points within 110 ft. The artist's pendant fixture faces toward the street. |
| [Park benches](https://www.cambridgema.gov/gis/gisdatadictionary/infra/infra_parkbenches) | April 12 and 22, 2018 aerial survey. City revision April 15, 2020. | 40 line centroids within 150 ft. The line's endpoints guide alignment. Facing and slats are illustrative. |

[The generator](memorial-park.py) reads the existing street, water and building layers. It excludes anchors too close to roads, water, structures or the bike course. Saplings have narrower crowns for clearance over the path. It also omits features around the modeled decks and merges very close trunk and lamp locations for drawing. All inventory coordinates remain in tenths of a US survey foot east and north of (761000, 2963000) in EPSG 2249. Lamp and bench angles use thousandths of a radian counterclockwise from east.

## Illustration choices

The separate `illustrative` array holds 292 estimated trees. These help show shaded sections where municipal coverage thins on park or campus grounds. They include seven pairs flanking the central lawn at [Killian Court](memorial-landmarks.md). The [Memorial Drive Alliance's account of the 2018 inventory](https://www.memorialdrivealliance.org/the-sycamore-all%C3%A9e) describes the London planes west of JFK Street and the gaps in the old planting scheme. Its roughly 40 ft historical spacing informs the generator for that stretch, with jitter, breaks and clearance checks. Some illustrated trees could be absent in real life.

The [Cambridge Esplanade section of the Charles River Basin master plan](https://www.mass.gov/doc/07pp108112cambesppdf/download#page=3) describes a historic pendant light. This inspired the lamp shape. Current equipment varies. The [DCR greenway project](https://www.mass.gov/info-details/memorial-drive-greenway-improvements-phase-iii) describes work affecting the western reach. New or proposed plantings and paths are not treated as observed conditions.

[The renderer](../viewer/memorial-park.mjs) grows curved branches, layers textured fans at the tips and shades the canopy with the scene lights. Local canvas textures from [the Walk](../viewer/green.js) provide bark and leaves. The broadest model adds a mottled bark pattern. Each model's species, dimensions, crown, posture, palette and shadows are artistic estimates. Instancing shares geometry across 540 ft cells. Distant cells skip fine shoots and use simpler geometry. The group returned by `addPark` can be hidden for a matched comparison.

## Reproduce

Use the repository's Python requirements, generated route, ground and [bike path](memorial-paths.md) files, and viewer npm dependencies. The park JSON ships with the renderer, so the browser never needs to download GIS files. To regenerate it, run the following from the repository root.

```sh
python3 walk/memorial-park.py --fetch
node --test viewer/memorial-park.test.mjs
```

For offline regeneration supply `--raw /path/to/archives` instead of `--fetch`. That directory must contain [INFRA_StreetLightsNotCityOwned.zip](https://gis.cambridgema.gov/download/shp/INFRA_StreetLightsNotCityOwned.shp.zip) and [INFRA_ParkBenches.zip](https://gis.cambridgema.gov/download/shp/INFRA_ParkBenches.shp.zip). The builder checks hashes of the uncompressed SHP members and stops if either has changed. The tests check finite coordinates, valid indices and clearance at sampled game positions, including the elevated Reid section. They do not test real-world driving conditions.
