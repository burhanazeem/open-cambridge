# Cambridge traffic counts for December 16, 2026

Cambridge published **321,390 motor vehicle movements and 5,541 bicycle movements** at 19 intersections on the source date. A vehicle passing three counters can contribute three movements. These totals cover just the reporting intersections and intervals.

[Site index with City IDs and coordinates](../walk/traffic/index.json) · [Central Square CSV](../sources/Central-Square-turns-2026-12-16.csv) · [Other 18 intersections, compressed CSV](../sources/Cambridge-turns-2026-12-16.csv.gz) · [All registered sensor locations, CSV](../sources/Miovision-intersections-2026-12-25.csv)

## Comparing intersections

[Serve the checkout locally](../README.md#try-it-locally) and open [the replay](http://127.0.0.1:8000/central-traffic.html). Select the intersection name to see the map and list. On a phone, use the list. Sort by daily total, bicycles or name. Locations with gaps have an asterisk. A change of location keeps the playback time, speed and camera preset and clears the direction filter. Pause to capture a link to the current view.

- [Mass Ave and Alewife Brook Parkway](http://127.0.0.1:8000/central-traffic.html#site=mass-alewife&at=20:30:17&view=aerial&paused=1) has the largest quarter hour, with 796 movements.
- [Garden and Huron](http://127.0.0.1:8000/central-traffic.html#site=garden-huron&at=08:45&view=plan&paused=1) illustrates a missing interval. No vehicles are drawn in that period.
- [Mass Ave and Prospect](http://127.0.0.1:8000/central-traffic.html#at=14:00:53&view=plan&route=WE&paused=1) preserves the original Central Square link format.

Each counted movement gets one simulated crossing in its recorded quarter hour. The [Central Square timing model](central-counts.md) is unchanged. At the other intersections the [scheduler](../viewer/traffic-schedule.mjs) groups arrivals in illustrative 90-second cycles, slows turning vehicles and separates conflicting trajectories. The [street paths](traffic-paths.md) interpret the directional codes, including ambiguous and offset approaches. The diagram shown without WebGL uses the same paths and clock. This snapshot works without live data or a GoTime key.

## Coverage

Each intersection links to its quarter-hour counts. The last column counts intervals with at least one motor vehicle or bicycle observation.

| Intersection | Motor vehicles | Bicycles | Intervals of 96 |
| --- | ---: | ---: | ---: |
| [Binney Street and Fulkerson Street](../walk/traffic/binney-fulkerson.json) | 11,311 | 108 | 96 |
| [Broadway and Third Street](../walk/traffic/broadway-third.json) | 13,420 | 465 | 96 |
| [Cambridge St at First Street and N. First Street](../walk/traffic/cambridge-first.json) | 15,975 | 414 | 96 |
| [Cambridge Street and Springfield Street](../walk/traffic/cambridge-springfield.json) | 17,844 | 482 | 96 |
| [Concord Avenue and Blanchard Road](../walk/traffic/concord-blanchard.json) | 18,399 | 47 | 96 |
| [Fawcett Street and Concord Avenue](../walk/traffic/fawcett-concord.json) | 16,855 | 114 | 96 |
| [First Street and Binney Street](../walk/traffic/first-binney.json) | 11,779 | 5 | 96 |
| [First Street and Thorndike Street](../walk/traffic/first-thorndike.json) | 7,232 | 149 | 95 |
| [Galileo Galilei Way and Broadway](../walk/traffic/galileo-broadway.json) | 11,511 | 396 | 96 |
| [Garden Street and Huron Avenue](../walk/traffic/garden-huron.json) | 9,596 | 352 | 94 |
| [Garden Street and Massachusetts Avenue](../walk/traffic/garden-mass.json) | 22,199 | 1 | 96 |
| [Hampshire Street and Portland Street](../walk/traffic/hampshire-portland.json) | 14,382 | 778 | 96 |
| [Homer Avenue and Mount Auburn Street](../walk/traffic/homer-mount-auburn.json) | 20,349 | 168 | 96 |
| [Massachusetts Avenue and Alewife Brook Parkway](../walk/traffic/mass-alewife.json) | 42,604 | 227 | 96 |
| [Massachusetts Avenue and Somerville Avenue](../walk/traffic/mass-somerville.json) | 22,398 | 480 | 96 |
| [Massachusetts Avenue and Vassar Street](../walk/traffic/mass-vassar.json) | 17,832 | 164 | 96 |
| [Mount Auburn Street and Sparks Street](../walk/traffic/mount-auburn-sparks.json) | 8,402 | 110 | 96 |
| [Prospect Street and Massachusetts Avenue](../walk/central-counts.json) | 20,156 | 897 | 96 |
| [Third Street and Cambridge Street](../walk/traffic/third-cambridge.json) | 19,146 | 184 | 96 |
| **Total** | **321,390** | **5,541** | **1,821 of 1,824** |

First and Thorndike has a gap at 08:45. Garden and Huron has gaps at 08:45 and 09:30. Each gap is stored as an empty `movements` array. Actual traffic during these intervals is unknown. Even in a reported interval, the absence of a class or turn leaves its coverage uncertain.

Five of the City's 24 registered IDs had no rows that day. They cover Cambridge and Antrim, Third and Binney, River at Green and Western, and two entries for Hampshire and Prospect at the same coordinates. The [builder](../central_counts.py) joins by sensor ID.

## Reading the data

Every file has 96 intervals. A tuple such as `["E","N","Light",9]` means nine light vehicles entered from the east leg and left by the north leg in that quarter hour. The files preserve the City's diagonal labels and movements that enter and leave by the same leg. These records cannot establish legal turns, actual routes, speeds, signal phases or individual crossing times. The paths and timing in the replay are illustrations.

The clock uses the published start of each `timebin`. All 24,420 identifiers repeat that timestamp with a `Z` suggesting UTC, while the time field itself lacks an offset. The [City's field definitions](https://data.cambridgema.gov/api/views/jwtp-n65u.json) leave local time unconfirmed. See [the Central Square notes](central-counts.md#reading-the-clock) before matching events to this clock.

The 24,408 rows used for the replay include six City classes. Motor totals combine `Light` (305,137), `SingleUnitTruck` (8,079), `Bus` (7,476), `ArticulatedTruck` (690) and `MotorizedVehicle` (8). The latter eight retain their generic classification. `Bicycle` is counted separately.

The raw extract also includes 12 `Pedestrian` rows totaling 15 at Garden and Huron. They remain in the CSV only. Cambridge publishes [daily pedestrian counts](https://data.cambridgema.gov/d/7zcp-kyfg) separately. Daily sums cannot establish quarter-hour crossings.

## Sources and verification

The City of Cambridge, Massachusetts credits Miovision and lists [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/) in the [movement](https://data.cambridgema.gov/api/views/jwtp-n65u.json) and [location](https://data.cambridgema.gov/api/views/2ngj-fgwd.json) metadata. The snapshot preserves the [full day of movement records](https://data.cambridgema.gov/resource/jwtp-n65u.json?%24select=%2A&%24where=timebin%3E%3D%272026-12-16%27+AND+timebin%3C%272026-12-17%27&%24limit=50000) and [location records](https://data.cambridgema.gov/resource/2ngj-fgwd.json?$order=name,id) checked December 25, 2026.

Each site's `source.url` queries the original rows for that ID and date. `source.rows` includes any pedestrian rows. `source.sha256` covers the site's entire source CSV after decompression with LF line endings. The 18 sites sharing an archive share its checksum. Both movement files preserve all eight fields, sorted by ID, time, entrance, exit and class.

Run from the repository root with Python 3.13. The first command rebuilds the site files and index. The next two check the snapshot offline.

```sh
python3 central_counts.py
python3 central_counts.py --check
python3 -m unittest test_central_counts
```

Run `python3 central_counts.py --check --verify-city` to compare every field with both City APIs without writing files. Review later corrections or changes to the sensor registry before replacing the dated extracts.
