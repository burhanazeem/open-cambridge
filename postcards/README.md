# Cambridge postcards

[Make a postcard](https://burhanazeem.github.io/open-cambridge/postcards/) or start at [the Main Library](https://burhanazeem.github.io/open-cambridge/postcards/#district=library). Search a Cambridge address or landmark, choose a palette and drag to reframe. The arrow keys also move the drawing. The circular arrows rotate the view by 15 degrees. Zoom and Reset view change the framing without changing the title.

**Save postcard** renders a 2400 × 1600 PNG. The design includes an original decorative bridge stamp, a caption and a credit. The stamp has no postal value. The editable title starts with a place or street name. Review it before sharing. Search, caption and export run in the browser. Ordinary site requests load the local model data, including the tiles needed around the selected location.

## On the back

**Flip for a story** brings up five building notes from the existing [site history](../data/site-history.json). Each must match the snapshot row, ID, primary parcel and address. The building named on the front gets first place if there is a match. We include the closest non-permit entry, then fill the remaining slots by distance. Distances run from the print’s center on the ground to the center of the footprint bounds, rounded to the nearest 50 feet or tenth of a mile. Some subjects are outside the frame.

Each note keeps the original event date, event type, qualification and publisher link. **Draw this building** moves the front to that specific record. The saved PNG includes just the front. If the history file is unavailable, the print still works.

## Reading the picture

[Walk’s model registry](../walk/MESHES.md), [footprints](../README.md#how-the-drawing-works) and [street layers](../STREETS.md) supply the geometry and tree points. The December 23, 2026 snapshot mixes source dates. Many shapes are from 2010 imagery. The postcard levels the ground and draws an orthographic view. An unmatched footprint uses the available height. A failed tile falls back to the same drawing, with an on-screen note. Trees, light, wall colors, windows and signage are stylized. The illustration combines artistic choices with map data from different years.

The search reuses the map’s address matcher. It also checks [tour stops](../viewer/district-stops.mjs), [MIT’s Stata Center](../viewer/places.mjs) and [City Hall](../walk/AVENUE-SOUTH.md). The two sides of the Main Library use the same row and different angles. Suggestions identify nearby or corrected matches. For a numbered address, a row-specific Walk link requires a unique building ID match on the primary parcel. Without one, the starting point is the lot or a door coordinate. The links below the print keep that original selection when you drag. Unnumbered lots can have multiple buildings.

## Development

The page uses the existing compressed files and mesh tiles. It does not require a new city export. Serve the project root over HTTP. Browser support for Canvas 2D and gzip decompression is needed.

After the [viewer setup](../README.md#rebuild-the-snapshot), run the following from the repository root using Node 24.

```sh
node postcards/build.mjs --check
node --test postcards/print.test.mjs
```

Run `node postcards/build.mjs` to regenerate `library.mjs` from the shared search, data loader and geometry utilities. Its header carries the MiniSearch and Earcut licenses. The drawing code lives in [ink.mjs](ink.mjs) and [card.mjs](card.mjs). The tests exercise snapshot rows, projection, the eight preset areas, ambiguous addresses and a failed tile. The optional [browser checks](../home/check-detours.cjs) verify the download dimensions.
