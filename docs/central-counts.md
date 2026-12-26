# Central Square movement counts

Mass Ave and Prospect is the starting view for the [19-intersection replay](traffic-counts.md). Choose another location from the title to compare the same source time.

The [City of Cambridge directional table](https://data.cambridgema.gov/d/jwtp-n65u) reports **20,156 motor vehicle movements and 897 bicycle movements** at Prospect Street and Massachusetts Avenue for the source date December 16, 2026. Its 96 quarter-hour intervals contain 1,738 rows. The busiest interval begins at 23:15 on the source clock, with 425 movements across all five classes.

| City class | Movements |
| --- | ---: |
| `Light` | 18,523 |
| `Bus` | 827 |
| `SingleUnitTruck` | 729 |
| `ArticulatedTruck` | 77 |
| `Bicycle` | 897 |

The [separate daily pedestrian table](https://data.cambridgema.gov/resource/7zcp-kyfg.json?date=2026-12-16&intersection=Prospect%20Street%20and%20Massachusetts%20Avenue) reports **12,297 pedestrian counts** under the same intersection name and date. Its [metadata](https://data.cambridgema.gov/api/views/7zcp-kyfg.json) describes a daily sum. The replay leaves that figure out of the turning movements. Repeated crossings can count more than once.

## Reading the clock

The [City field definitions](https://data.cambridgema.gov/api/views/jwtp-n65u.json) identify `timebin` as the beginning of each interval. A [floating timestamp](https://dev.socrata.com/docs/datatypes/floating_timestamp.html) carries no offset. In every row here, `unique_identifier` repeats that timestamp with a [Z suffix indicating UTC](https://www.rfc-editor.org/rfc/rfc3339#section-2). For example, the first bin reads `2026-12-16T00:00:00.000` and the identifier contains `2026-12-16T00:00:00Z`.

The City metadata does not confirm the time zone used to construct the identifier. The replay keeps the published clock and date. If those labels represent UTC, these 24 hours run from 7 pm December 15 to 7 pm December 16 in Cambridge. Confirm the clock with the publisher before aligning these counts with other observations.

## Locating each approach

The [sensor record](https://data.cambridgema.gov/resource/2ngj-fgwd.json?id=111dc63a-b36e-46c3-85fd-763143a353fa) places the intersection at 42.3656, −71.104. The City defines `entrance` and `exit` by where vehicles enter and leave the junction. [Miovision’s approach convention](https://help.miovision.com/article/kA00d0000000C5RCAU/What-are-the-I--O-Values-in-the-Excel-2007-Report) means that a vehicle entering from N travels toward the south.

The table gives the replay’s interpretation of the four sensor legs. It uses node 1706 from the [City street centerlines](https://www.cambridgema.gov/GIS/gisdatadictionary/Trans/TRANS_Centerlines) in the [project snapshot](../sources/TRANS_Centerlines.shp.zip). The intersection is diagonal. The City’s sensor list supplies a point without a lane or camera configuration.

| Leg | Side of the intersection | Centerline ID | Counts by exit, all classes |
| --- | --- | --- | --- |
| N | Prospect Street, northeast | `Prospec_St_1` | S 4,737 · W 952 |
| E | Massachusetts Avenue toward MIT, southeast | `Massach_Ave_18` | W 3,751 · N 1,039 |
| S | Plaza side, southwest | `Magazin_St_25` and `Western_Ave_14` | N 5,052 · E 1,299 |
| W | Massachusetts Avenue toward Harvard, northwest | `Massach_Ave_19` | E 3,966 · S 257 |

The [MBTA route patterns](../data/bus-routes.json) support this interpretation. Route 1 follows Massachusetts Avenue. Routes 64, 83 and 91 connect Prospect Street with the plaza side. Route 70 pattern `70-6-1` approaches from the plaza and turns toward MIT. These are service shapes. The sensor’s single S label cannot divide vehicles between individual streets or lanes.

Each tuple in [the replay data](../walk/central-counts.json) contains entrance, exit, City class and quantity. The file keeps only the combinations that appear in the source. Missing combinations do not establish turn restrictions. The City warns that outages can leave gaps. Individual vehicle paths, speeds, spacing, queues and signal cycles in the animation are illustrative. A bus count supplies no trip or route identity.

## Replay a moment

Serve the project [locally](../README.md#try-it-locally). [Open the busiest interval](http://127.0.0.1:8000/central-traffic.html#at=23:15:17&view=aerial&paused=1) or [see the bike peak from above](http://127.0.0.1:8000/central-traffic.html#at=14:00:53&view=plan&paused=1). The clock, camera preset and selected direction are captured in the URL when you pause. Drag the chart to seek. Page Up and Page Down move by 15 minutes when the chart has focus. Space plays or pauses from the scene.

The [scheduler](../viewer/central-playback.mjs) assigns each recorded movement one crossing in its quarter hour. It shuffles a fixed sequence per approach and vehicle group, then splits it over ten illustrative 90-second cycles. Opposing approaches take turns, with bikes starting first. Length and spacing determine queue positions. Waiting vehicles can extend beyond the drawn area or into the preceding interval. A car counted just before the end of a bin can still be visible in the next. The last bin stops at day’s end.

The [paths](../viewer/central-paths.mjs) follow the [mapped road surface, islands and markings](../STREETS.md). Turns are fitted curves, with extra clearance for long vehicles. Bicycles travel at up to 14 ft/s and motor vehicles up to 20 ft/s in the illustration. The animation uses fixed daylight and the current street model. Its timing and geometry cannot establish historical delays, lane choices, signal phases or conflicts. The 2D fallback uses these same paths and clock.

Choose a direction to filter the chart, peak buttons, class counts and moving vehicles. The direction table retains all movements in the current interval. A blank bar for a selected direction means that combination has no reported movements in the interval. Trips retain their original timing when filtered. Both truck classes remain distinct in the animation and are combined in the class summary.

## Reproduce the data

[City query for all 1,738 rows](https://data.cambridgema.gov/resource/jwtp-n65u.json?%24select=%2A&%24where=id%3D%27111dc63a-b36e-46c3-85fd-763143a353fa%27+AND+timebin%3E%3D%272026-12-16%27+AND+timebin%3C%272026-12-17%27&%24limit=50000) · [CSV snapshot](../sources/Central-Square-turns-2026-12-16.csv) · [builder](../central_counts.py)

The City credits Miovision and lists weekly updates and [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/) in the [movement](https://data.cambridgema.gov/api/views/jwtp-n65u.json), [location](https://data.cambridgema.gov/api/views/2ngj-fgwd.json) and [pedestrian](https://data.cambridgema.gov/api/views/7zcp-kyfg.json) metadata. Checked December 25, 2026. The CSV preserves all eight field values, sorted by time, entrance, exit and class. The SHA-256 in the JSON and builder uses LF line endings.

Run these commands from the repository root with Python 3.13. The first rebuilds the JSON. The other two verify it offline.

```sh
python3 central_counts.py
python3 central_counts.py --check
python3 -m unittest test_central_counts
```

For an optional online comparison, run `python3 central_counts.py --check --verify-city`. A discrepancy requires review before replacing the dated snapshot.


After the [snapshot build prerequisites](../README.md#rebuild-the-snapshot), run `python3 street_build.py` to bundle both traffic pages. Run the focused viewer tests with Node 24. Set `CHECK_CENTRAL_DAY=1` to sample rectangular model clearances at 20 Hz for all 24 hours instead of just the regression windows. These checks apply to the drawing only.

```sh
node --test viewer/central-*.test.mjs
CHECK_CENTRAL_DAY=1 node --test viewer/central-playback.test.mjs
```
