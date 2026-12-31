# Magazine Beach

This layer draws the park between the Riverside Boat Club and the BU Bridge: the pool and its deck, the bathhouse, the stone nature center, the Magazine Street footbridge, the playing fields, the outdoor gym and the Shell sign across the road. Walk, the Memorial Drive ride and the Charles Circuit share the park furniture. The building studies appear in Walk.

## What is measured

[The generator](magazine-beach.py) reads two City of Cambridge GIS layers under PDDL 1.0. It stops if either file has changed since it was checked.

| Layer | Used for |
| --- | --- |
| `BASEMAP_SwimmingPools` | The four corners of the 8,428-square-foot pool |
| `INFRA_ParkBenches` | Position and direction of 23 benches and 11 wider outlines |

- The footbridge ramps follow the City sidewalk outlines already in this repository. The pool fence follows the City fence survey.
- The nature center is footprint row 3504, building 999-3395. The bathhouse is row 3619, building 721-1. Their walls, roofs and chimneys are the 2010-04-14 City solids, unchanged.
- Planters, lifeguard chairs, shade sails, bike hoops, field lines, goals, the ball diamond, the reed beds and the gym were placed by eye from the City's [2026 aerial photograph](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer). Expect errors of a few feet. The aerial photograph is not included here.

## What is photographed

Nine photographs taken on December 26, 2026 are kept as evidence and are not used as textures: [nature center](../evidence/records/magazine-beach-nature-center.json), [its side wing](../evidence/records/magazine-beach-nature-center-side.json), [bathhouse](../evidence/records/magazine-beach-bathhouse.json), [pool gate](../evidence/records/magazine-beach-pool-gate.json), [pool deck](../evidence/records/magazine-beach-pool-deck.json), [pool ramp](../evidence/records/magazine-beach-pool-ramp.json), [footbridge ramp](../evidence/records/magazine-beach-footbridge-ramp.json), [Shell sign](../evidence/records/magazine-beach-shell-sign.json), and [fence and field](../evidence/records/magazine-beach-fence-and-field.json). The gym follows photographs that are not included because people are in them.

The survey shows a fence across the front of the nature center. The photographs show open paving there, so Walk hides that one fence while its outline still matches the survey.

## What is estimated

- **Heights.** The footbridge deck is drawn 17.5 feet above the park. Its girders, piers and railings, the shade sails, fences and gym equipment are judged by eye. This is not an engineering record.
- **Shell sign.** The aerial photograph gives its place and direction. Its outline, ribs and letters are traced from the photograph. It is drawn about 33 feet wide with its top about 62 feet up. The 2021 laser survey agrees within a foot, with returns across 34 feet and up to 62.4 feet. The City's 2024 canopy map took the sign for a tree, so Walk leaves that tree out here. The [gas station](NEIGHBORHOOD-EAST.md#shell-station-at-187-magazine-street) has its own notes. The name and shell mark belong to their owner and are shown because the sign is a local landmark.
- **Trees.** All 71 placements are illustrative. The park renders 67, leaving room for the adjacent [boat club grove](DISTRICT-RIVERSIDE.md). Exact positions, species and sizes are not surveyed. The generator keeps them clear of paths, buildings, water and the bike route.
- **Picnic tables.** The 11 outlines too wide for a bench are drawn as tables. The City layer does not name the type.
- **Bench direction.** Each bench faces the pool or the river, whichever is nearer.
- **Pool.** Water color, lane lines, tile and coping are illustrated. The pool is drawn full all year, although it was closed when photographed. Its surface sits level above the highest sample under the pool and its rim extends to grade. The chain link replaces two matching City fence runs only when the park is shown.
- **Bathhouse.** The street side and one end are photographed. The windows and doors facing the pool are a guess.
- **Nature center.** The stone pattern is generated, not copied stone by stone. Its sign is simplified, without seals or logos. The river side is not photographed.
- **River bank.** Stones, grasses and shrubs extend the style already used upstream.

## Still to check

- The observation deck and dock at the downstream end of the park are not drawn.
- The river side of the nature center and the pool side of the bathhouse need photographs.

A dated photograph would settle each one. See [how to share one](../evidence/README.md).

## Review

```bash
python3 walk/magazine-beach.py --fetch
node --test viewer/magazine-beach.test.mjs viewer/memorial-park.test.mjs
```

The tests compare the pool with its mapped area, keep every object out of buildings, roads and water, and check that the footbridge clears Memorial Drive.
