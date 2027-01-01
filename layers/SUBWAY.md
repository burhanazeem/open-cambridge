# Scheduled subway service in Walk

The [timetable](../data/subway-timetable.json) describes scheduled MBTA service on three stretches.

| Line | Modeled calls, in either direction |
| --- | --- |
| Red | Alewife · Davis · Porter · Harvard · Central · Kendall/MIT · Charles/MGH |
| Green D | Union Square · Lechmere · Science Park/West End |
| Green E | East Somerville · Lechmere · Science Park/West End, with some trips from Union Square |

The train's headsign can be farther along the route. A Braintree train, for example, reaches the end of this illustration at Charles/MGH. Longfellow Bridge is part of the Red Line ride between Kendall/MIT and Charles/MGH.

## Ride in Walk

Open [Ride the T at Kendall/MIT](../walk.html?subway=place-knncl) or choose **Views → Ride the T**. A boarding button also appears on foot near mapped entrances. Press **F** there or tap the button. The live Departures board remains under **Display**.

Pick the stations and a departure. The list starts at the current time in Cambridge when the date is covered. **Wait for train** uses the local clock. **Board now** starts the chosen departure at its listed time and plays at 1× by default. Outside the feed's dates, select a date in the timetable to replay. The scheduled clock is independent of the lighting picker.

- **Follow** shows the train from outside. Drag to look around. The tunnel opens above the train so you can see the tracks and platforms.
- **Window** looks out from a passenger car. The seat changes sides for the return trip to keep Back Bay in view on Longfellow. **V** switches cameras.
- **Speed** changes playback and the onboard clock together. Choose 1×, 2×, 5×, 10× or 30× in either view. Press **[** to slow down or **]** to go faster. Every new ride starts at 1×.
- Choose **Off at next stop** to end a longer ride early. **Walk here** at the stop returns you to street level near a mapped entrance. **Esc** or the close button cancels the replay and returns to the previous view.

## What the ride illustrates

The schedule sets the time at every stop. The viewer eases into and out of those instants. During a wait, the train appears for an estimated eight seconds of boarding before departure. These trains have no live identity. While riding, Walk pauses the live train layer, then restores the visitor's choice on exit.

The train uses the same illustrated Red and Green fleet geometry as the live layer. The midpoint of the consist stops at the platform's projection on the service path. At Lechmere the platform coordinates mark opposite ends of the island. The train moves just far enough inward to keep both cars alongside it. Green D and E use the existing [viaduct, rails, platform and canopy](../walk/DISTRICT-KENDALL.md) there, with a small name board facing the passenger window. The camera follows the third Red car or first Green car. Both Red directions use the individual [Longfellow deck alignments](../walk/LONGFELLOW-BRIDGE.md). The approach into Charles/MGH carries the bridge rail level into the platform. It does not add another stair rise on top of the bridge.

In Window view, a separate perspective camera draws the curved seals, seats, door panels and overhead handholds around the opening. The destination display follows the scheduled call and changes from the next stop to the current one on arrival. The seat moves gently on curves and during acceleration and braking. Suspended grips swing independently. The carriage uses elapsed real time even when the timetable is accelerated. Reduced motion disables these movements. The passenger compartment is an illustration, with a narrower window bay on phones.

See [station drawings, door connections and photo credits](SUBWAY-STATIONS.md) for the individual sources. Platform and tunnel sections, the portal, structural supports, signs and finishes are illustrative. The geometry is built for the selected ride. Platform sides, stair placement, lettering and station colors are not surveyed wayfinding or accessibility information. The Green Line sections at Union Square and East Somerville use ground-level estimates where this snapshot lacks a rail height.

## Source and limits

Data provided by the Massachusetts Bay Transportation Authority (MBTA). The [GTFS schedule](https://cdn.mbta.com/MBTA_GTFS.zip) is Winter 2027, stamped December 28, 2026, version D. It covers December 21, 2026 through April 3, 2027. The [feed archive](https://cdn.mbta.com/archive/archived_feeds.txt) lists dated versions. The current download changes.

The snapshot has 104 service dates, 7,726 distinct trip records and 40,410 calls at 21 platforms in 11 stations. Applying the calendar gives 102,112 dated trips. Trips serving fewer than two stops in the illustrated stretch are omitted. Stop times in this part of the feed are approximate, with identical arrival and departure times. The viewer estimates the motion between them. The MBTA's live vehicle positions and predictions remain separate. Use [MBTA trip planning](https://www.mbta.com/trip-planner) for travel.

The builder selects active service IDs using both calendar tables, including holiday exceptions. It preserves trip identity, headsign, route, direction, platform order, boarding and exit restrictions, and each timepoint flag. Two trains with the same listed time stay distinct. Each trip is stored once per service ID, with seconds from the start of its GTFS service day and a shared table of arrival and departure offsets. [GTFS defines this start](https://gtfs.org/documentation/schedule/reference/#field-types) as noon minus 12 hours in the agency time zone. A trip at 25:05 runs after midnight on the following civil date. A departure search checks adjacent service dates in Cambridge time.

GTFS coordinates are converted to local US survey feet with [the service shape projection](shapes.py). The builder keeps the portion of each shape near these stops, with space at either end for the train where available, and simplifies to a two-foot tolerance. The shapes describe service alignments. They do not survey individual rails, door locations or platform elevations. The [grade and stair-count estimates](README.md#in-3d-and-underground) come from a separate layer.

## Rebuild offline

Download the feed separately and keep the ZIP outside the repository. The SHA-256 of this edition is `a21264e080294e9515cc8ef5a1953a3534eec7c5cae65d8843ea6f27c379efde`. From the repository root run

```sh
python3 -m layers.subway /path/to/MBTA_GTFS.zip --write data/subway-timetable.json
python3 -m unittest layers.test_subway
python3 layers/check.py
node --test viewer/subway*.test.mjs
```

For a later edition, check the service dates, pattern coverage, platform coordinates and example trip times against the new source before updating the snapshot tests.
