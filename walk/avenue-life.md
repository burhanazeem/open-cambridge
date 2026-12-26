# Mass Ave street furniture and people

The Illustrated layer in [Walk](../walk.html#street=central) includes this fixed snapshot alongside [moving pedestrians, runners and cyclists](STREET-LIFE.md). Geometry mode omits these additions. They do not affect parcel records, the 1916 street, route instructions, live vehicle positions or collision boundaries.

## What the records support

The [City of Cambridge fixture sources](furniture-sources.json) supply the same nine layers, layer dates and PDDL terms as the Hampshire Street study. The avenue extract was checked on December 25, 2026. It uses the 115 Massachusetts Ave centerline sections in the [street snapshot](street-sources.json), including the approaches to Central, Harvard and Porter. A layer revision date does not date an individual object.

The builder checks the source archive digests in [furniture.py](furniture.py), selects active or existing records where those flags are available, and keeps centroids within 85 feet of the avenue. It omits duplicate positions of the same kind, fixtures already in the Hampshire study and records that cannot be placed. This includes some adjoining streets.

| Feature | Positions in this extract | Interpretation |
|---|---:|---|
| Bicycle rack | 467 | Ring or U shape. Some have illustrative locked bicycles. |
| Catch basin | 358 | Slotted grate |
| Pedestrian ramp | 324 | Warning pad aligned to an adjacent curb |
| Litter barrel | 217 | Compactor or bin |
| Utility pole | 139 | Timber finish and crossarm |
| Traffic signal | 131 | Heads at 34 junctions, including six at Prospect |
| Hydrant | 120 | Red body and cap |
| Bench | 55 | Slats aligned to the recorded feature |

The signal layer was revised in June 2020. Head locations and junction labels inform the drawings. The supports, mounting styles, signs, approach directions and color states are estimates. The illustration gives the avenue a green light and cross streets a red light. It does not show an observed signal program.

The City’s [Central Square public space evaluation](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/centraladvcomm/presentations/20210126publicspaceevaluationcentralsquare.pdf#page=26), presented January 26, 2021, shows seating and bins near 730 Tavern on slide 26, railings and bicycles by Leader Bank on slide 27, and racks, curbside vehicles and pedestrians on slides 29–34. The photographs inform appearance and context only. The [City subway outlines](../data/central-transit.json) guide the five illustrated Central entrance surrounds. The source uses 2018 aerial photography and later service edits. Station lettering, rail heights, opening sides and dark stair insets are graphic interpretations. Outline 8 overlaps a separately mapped bin, so its surround is omitted. The viewer does not use the old shelter outlines to reconstruct the reopened Carl Barron Plaza. Those outlines only reserve space when placing figures.

## Reproduce the snapshot

With the project requirements installed, run either command from the repository root. An archive directory must contain the original City ZIPs named in the [source list](furniture-sources.json).

```sh
python3.13 walk/avenue-life.py --raw /path/to/archives --out /tmp/avenue-check.json
python3.13 walk/avenue-life.py --fetch --out /tmp/avenue-check.json
```

Compare the file with `walk/avenue-life.json` and run `node --test viewer/avenue-life.test.mjs`. The file holds input checksums and separate lists for fixtures, people and cars. Each fixture row starts with the feature kind, east, north, detail fields and one-based source row. The origin is (761000, 2963000) in EPSG 2249, and fixture coordinates use tenths of a US survey foot. A ramp carries its estimated center and bearing. A signal carries the junction ID, support coordinates, orientation, approach flag and crossing label. Bench detail is a direction vector in feet. Some other fixtures carry an optional sixth value for orientation.

The people and cars lists use local feet and headings in radians counterclockwise from east. They are deterministic samples, separate from the fixture observations. The 574 pedestrian positions lie on inset sidewalks with clearance from building footprints and furnishings. The 149 car positions use a subset of in-service metered spaces where the approximate car envelope fits on pavement away from the street centerline. The fourth number in each car sample identifies the metered space source row. Neither list measures occupancy. The renderer draws a smaller nearby subset, reduces geometry on phones and merges static figures into one mesh.
