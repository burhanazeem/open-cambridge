# People on the avenue, river path and Charles Circuit

The figures, outfits, speeds, gestures, starting positions and race crowds are invented. No person was traced, and the illustration provides no counts of actual pedestrian or bicycle activity. The positions describe a game scene in Cambridge. They cannot establish where a sidewalk is usable, where it is safe to pass, or who has the right of way.

## Where the figures move

[streetside-life.py](streetside-life.py) reads the pinned [City street snapshot](street-sources.json), building outlines and [street furniture](furniture-sources.json). It also uses the project’s [park and lighting](memorial-park.md), [path and crossing](memorial-paths.md), [fence](memorial-fences.md), [station](AVENUE-TRANSIT.md) and [west circuit](CIRCUIT-WEST.md) studies. Dates, original City sources, PDDL terms and illustration choices follow those records. The fitting step works offline. It does not query location, navigation or transit feeds.

| Area | Walks | Jogging routes | Cycling routes | Where to look |
|---|---:|---:|---:|---|
| Massachusetts Avenue | 459 | 0 | 0 | Sidewalks near Central, Harvard and Porter |
| Memorial Drive | 68 | 60 | 8 | MIT promenade, wider trail segments and Riverbend’s worn margin |
| West circuit | 60 | 45 | 0 | Sidewalks beyond the river and avenue sections |

The builder tests parallel offsets against inset sidewalk and path surfaces. It reserves space for station entrances, buildings, pavement edges, trees, signals, benches and other fixtures, including the [standing figures](avenue-life.md). Further exclusions cover bridge portals, parapets, approaches and the ends of the ride. At Riverbend, a short stretch uses the drawn dirt margin beside the narrow path. At the wider sections, oncoming riders travel on the water side. Six long runs carry a second rider half a run behind. The circuit also has 140 spectator positions in small groups on sidewalks at the starting grid and selected turns.

[streetside-life.json](streetside-life.json) records SHA-256 digests under `inputs`. Each `routes` entry stores the scene area, activity, ground height in feet and a flat sequence of east and north coordinates in tenths of a foot. Each `watch` entry stores east and north in feet and a heading in radians counterclockwise from east. Coordinates share the project origin at (761000, 2963000) in EPSG 2249, in US survey feet.

## Drawing and limits

[The figure model](../viewer/streetside-figure.mjs) builds original, articulated meshes in feet. Walkers and runners alternate planted and swinging feet. The hip and ankle positions determine knee bend. Pedals and shoes follow the same crank angle. Spokes turn with travel. The player's vented helmet, reflective details, pockets and Cambridge 617 bib are original game artwork.

[The moving layer](../viewer/streetside-life.mjs) uses the simulation clock. A walker or runner decelerates and turns at a route end. A cyclist dissolves at each end of a one-way run. This keeps people on fitted surfaces between crossings. It also means a person can repeat a short trip if the viewer stays on the same block. These are visual effects only. They do not change race physics, game collision boundaries, municipal records or live overlays.

The moving layer uploads a single indexed figure mesh and a contact shade pass. The projected shadows approximate the ground and the direction of the sun. Up to 12 passersby and 20 race spectators can appear at once. On small screens the caps are 6 and 9, with shorter viewing distances and fewer close-up details. The cutoff can omit part of a group. The standing figures and parked cars remain part of the existing street snapshot. Geometry mode, utility views and roof views omit the moving layer.

## Reproduce and inspect

Use the project Python and viewer dependencies from the repository root. The first command checks the sample without writing it. Omit `--check` to rebuild after an input change.

```sh
python3.13 walk/streetside-life.py --check
node --test viewer/streetside-life.test.mjs viewer/avenue-life.test.mjs viewer/memorial-paths.test.mjs
```

The tests check input digests, distance from both Memorial courses and the circuit’s steering limits, clock-driven animation, wheel continuity, mobile draw limits and unloading. Useful visual checks include the circuit starting grid, Central Square and the Memorial bike ride at stations 302, 3320 and 18665. Check the chase and eye-level views in daytime and low sun. The clearances apply only to the fitted scene. Hand-drawn details, soil, short grass and cast shadows can meet the feet or tires.
