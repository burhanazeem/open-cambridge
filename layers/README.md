# How the layers fit together

Start with a place and a date. A resident looking at Harvard Square should be able to hide a train, a proposed bus route, or the evening light and still inspect the same dated map. The [layer catalog](catalog.json) records what each part depends on. It is an index for contributors. The Central Square overlay uses a local snapshot. It works without contacting a live transit service.

- **Published** entries point to current files. The [source register](../data/source-dates.csv) and [model dates](../data/building-dates.csv) describe their evidence. Dates vary within the 2026 map.
- **Probe** marks an experimental layer. Most use pinned files. The live vehicle view requests current positions while it is on.
- **Planned** entries are design notes. They include surveyed tracks and tunnels, full timetables and archived vehicle playback.

## Where to make a change

| Change | Edit or check here | What it affects |
| --- | --- | --- |
| Municipal geometry, intersections or dates | [Source register](../data/source-dates.csv), [footprints](../buildings.md), [parcel matches](../data/building-parcel-overlaps.csv) and [City models](../walk/MESHES.md) | A dated snapshot. Keep all intersections, including small ones. |
| Independent evidence | [Evidence records](../evidence/README.md) | A submission stays separate until someone checks the source and its match. |
| Checked building information | [History](../data/site-history.json), [assessor notes](../data/assessment-notes.json) and [exterior descriptions](../data/exterior-observations.json) | [Building review](../verify/README.md) and the Walk cards. The [wall families](../walk/tiles/facades.json) come from the assessment import. |
| Artwork and lighting | [Landmark styles](../viewer/landmark-styles.json), [houses](../viewer/houses.js) and [lighting](../viewer/lighting.js) | Walk appearance. The [coverage audit](../COVERAGE.md) counts the details the renderer draws. |
| Applications and simulations | [Review](../verify/), [Walk](../viewer/walk.js), [scenarios](../viewer/scenario.mjs), [examples](../examples/) and [historical scenes](../journey/) | Consumers of the snapshot. An app link never adds a source note. |

For example, the Longfellow House description names yellow walls and green shutters. Its precise paint colors are an artist’s choice. `street_build.py` combines the two only when packaging `walk/tiles/observations.json` and `walk/sites.dat`. Edit the source files above and [rebuild Walk](../README.md#rebuild-the-snapshot). The geometry view uses schematic street furniture. The level ground option and utility sections omit terrain. Read the dated source fields for measurements.

[Use the city in another engine](SCENES.md). The optional scene exporter links each 3D volume to its footprint and parcel overlaps. The walk, a planning study and a game can each use a different rendering of the same records.

## Central Square at street level

[Inspect the corridor](../baseline.html#transit=1&air=0&lots=0) along Massachusetts Avenue from Pearl Street to Bigelow Street. Six road segments link seven intersections. Use the City node numbers to trace the route. The City left the direction code blank on `Massach_Ave_18`, between Essex Street and the Prospect Street junction.

The City mapped [six subway headhouses](https://www.cambridgema.gov/GIS/gisdatadictionary/Trans/TRANS_SubwayHeadhouses) and [six nearby bus shelters](https://www.cambridgema.gov/GIS/gisdatadictionary/Trans/TRANS_BusShelters) in this selection. Its basemap used aerial photography from April 12 and 22, 2018. Later layer edits give no capture date for each structure. Verify present conditions before modeling a roof or placing a doorway. Only two shelters have a City stop ID. The [MassGIS Red Line](https://www.mass.gov/info-details/massgis-data-mbta-rapid-transit) gives approximate underground alignment from the November 2025 edition. Depth and individual track positions remain unknown.

[Carl Barron Plaza reopened on October 2, 2026](https://csindie.com/a-party-reopens-carl-barron-plaza-in-central-square-after-three-years-of-construction/) at 632 Massachusetts Avenue. The City [reconfigured stops around the plaza](https://www.cambridgema.gov/news/2026/09/cambridgetocelebrateopeningofreimaginedcarlbarronplazaincentralsquar) with custom shelters and real-time bus information. The 2018 outlines remain on the map for comparison. We have no confirmed match between individual shelters then and now.

The [corridor geometry](../data/central-transit.json) is independent of the station graph. It includes each source URL, snapshot digest and date meaning. Each coordinate holds local east and north in US survey feet rounded to one decimal place. To recover EPSG:2249 coordinates, add 761000 to east and 2963000 to north. For an update, transform City longitude and latitude with longitude first, subtract that origin once, then round. Heights use the City's `TOP_GL` in feet above local ground. Areas use the unrounded rings in EPSG:26986. Check geometry and location before carrying an object ID between snapshots.

## A real test at Harvard

The MBTA schedule feed checked on December 23, 2026 Eastern was Winter 2027 version D, stamped December 22. Its stated coverage ran from December 15, 2026 through April 3, 2027. That interval describes the feed. It cannot date a tunnel survey or establish that a particular trip ran.

| Relative level | What the feed lists at Harvard |
| --- | --- |
| 0 | Four street entrances |
| −0.5 | Lobby nodes |
| −1 | Six upper bus berths, the Alewife platform, landings and other nodes |
| −1.5 | Lobby nodes |
| −2 | Three lower bus berths, the Ashmont/Braintree platform and other nodes |

Two places at −1 can have different level IDs. Neither an equal index nor coincident coordinates demonstrate a connection. Follow the recorded pathways and their direction flags. Keep the parent station, original level ID and even fractional indices. A level index gives relative order within that station. For a physical depth in feet we need a separate survey, datum and date.

The Cambridge selection returned six parent stations, 32 entrances and 259 bus boarding records, including individual berths. These are records, not a count of routes or buses in service. Twenty internal nodes at Central lacked complete coordinates. They still participate in the graph. A missing location stays unknown. Never place it at the station centroid or treat a missing pathway file as proof that no path exists. This experiment does not establish accessible routes.

## Reproduce the check

Run from the repository root with Python 3.13. The tests use the local corridor snapshot and synthetic schedule examples. They need no downloads or extra packages.

```sh
python3 layers/check.py
python3 -m unittest layers.test_layers layers.test_central
```

For a real feed, use the [MBTA schedule ZIP](https://cdn.mbta.com/MBTA_GTFS.zip) or consult the [archive index](https://cdn.mbta.com/archive/archived_feeds.txt). Keep inputs and generated records outside the repository. The reader prints a summary by default. The second command prints a graph for local inspection.

```sh
python3 layers/mbta.py /path/to/MBTA_GTFS.zip
python3 layers/mbta.py /path/to/MBTA_GTFS.zip --graph
```

The checked ZIP had SHA-256 `bee8924689aa0f81f77815fd9b16ffbd524f3a926d42748fa6d3310929fffa28`. The current URL changes. Compare the digest and the feed version before comparing counts. The reader uses the MBTA municipality tag and includes related station records. It retains separate boundary connections. This selection can miss untagged standalone stops. For cross-city service, keep complete trips across the municipal boundary and clip only the displayed view.

## Departures and ride along

[Start at Central Square on the map](../baseline.html#departures=place-cntsq&bikes=1&air=0) or [open Walk with bike share](../walk.html?departures=place-cntsq&bikes=1). Choose **Display → Departures & ride along** in Walk. The board covers six stations and 247 bus stops. A station includes bus stops within 600 feet in a straight line. Check the boarding point under each destination. The board lists the first upcoming departure per trip, in Eastern time.

1. Pick a departure to see its remaining stops. Select a stop for connections.
2. **Ride along** marks a recent vehicle report near the route. Choose **Ride in 3D** on the map, or select the trip in Walk. If bike share is on when you switch to 3D, it stays on. Drag to orbit and scroll to zoom. Red Line rides temporarily enable the underground view. Stopping the ride restores the previous layer settings.
3. **Color by delay** compares a vehicle’s next predicted Cambridge departure with the matching scheduled departure, rounded to minutes. Green includes early departures and delays under two minutes. Amber means two to four minutes, red means five or more, and gray means no match. Each row uses its own stop, so its delay can differ. A terminal arrival uses the scheduled arrival.

The browser requests [MBTA V3 predictions](https://api-v3.mbta.com/docs/swagger/index.html) every 15 seconds while the board is open. The optional color layer requests departures across the mapped stops every 45 seconds. Closing the board cancels these requests. No key or live response is stored here. Predictions can change. Canceled trips and skipped stops are omitted. A feed failure displays an availability message and triggers a retry.

The camera follows the rendered bus or lead car between reports. It needs a matching trip, route and vehicle with a position no more than two minutes old, on a mapped street or track. A trip can continue beyond the local view. The itinerary remains available when the camera cannot follow. Shared ride links expire as service changes.

## Trains on the map

Trains have separate historical and live views. The departure board temporarily switches the map to live service.

| View | What it shows | What it cannot show |
| --- | --- | --- |
| [Live](../baseline.html#place=city&rail=live&air=0) | Positions the MBTA reports for Red, Green D and E, Fitchburg and Lowell trains near Cambridge. The parcel map draws each report where it was made; reports older than two minutes are hollow. | Where on the track a train is. Selecting Live makes the browser ask `api-v3.mbta.com` every 15 seconds, without a key, until another view is chosen. |
| [History](../baseline.html#place=city&rail=history&ry=1912&air=0) | Lines and stations open in a chosen year, and that year's events, from [dated records](rail_history_records.json). The slider includes event years, both endpoints and the exact year in a shared link. | Older alignments. Today's service shapes stand in for them. Estimated stations are dashed. |

Hover over a train or station for its card. Select a live station for departures or a current train for its trip. A live train's card names its fleet class when the reported car number falls in a class's range in the [fleet records](../data/train-fleet.json): builder, years, length, power and sources. These records come from the Railwayback fleet data. Some cite an unofficial enthusiast roster and say so.

### In 3D and underground

The [street view](../walk.html?trains=1) has two options under **Display**. **Live trains** draws each train the MBTA reports. It contacts the same service, only while the option is on. The MBTA reports one point per train, so the cars are laid behind that point along the nearest service shape of the train's route, in the direction of its reported bearing, and they glide toward each new report. Nearby cars use [detailed models](../walk/CENTRAL-HARVARD.md) with fleet-specific doors, cabs, lights and running gear. Green Line sections pivot at the bellows. Reported carriage labels identify individual Red and Green Line cars where possible. A representative profile fills gaps. Distant cars keep the simplified Railwayback profile. **Underground (X-ray)** shows Red Line cars under the street at an estimated depth, through the ground, with a faint tunnel line and a line up to the street from each car. On elevated stretches, such as the Lechmere viaduct and the Longfellow Bridge approach, cars ride at an estimated height on an illustrated deck with posts, ties, rails and guardrails. The deck is schematic: neither structure is modeled.

The [depth record](../data/rail-depth.json) marks each vertex of a service shape with its grade from the MassGIS MBTA rapid transit layer (edition 2025-11, the same file `central-transit.json` cites). Grade 7 is underground subway and grade 4 is elevated. The schedule feed gives every station level a relative index but no elevation, so depth is an estimate. For each platform, the builder follows walkways and stairs up to a street-level node and sums the recorded step counts. Escalators and elevators record none, so they are skipped. Steps times an assumed 7-inch riser give the platform's rise. An assumed platform height above the rails, 4 feet on the Red Line and 8 inches on the Green Line, gives the rails. Elevated platforms count steps up instead of down: Charles/MGH 44 (about 22 feet to the rails), Science Park 53 and Lechmere 54 (about 31 feet). Between platforms the estimate is interpolated, and it falls to zero where the grade changes, at a portal or a ramp. A platform just past the end of a clipped shape, such as Charles/MGH, still counts, measured from that end.

| Platform | Steps to the street | Estimated depth of the rails |
| --- | ---: | ---: |
| Alewife | 53 | 35 ft |
| Porter, Alewife platform | 200 | 121 ft |
| Porter, Ashmont/Braintree platform | 178 | 108 ft |
| Harvard, Alewife platform | 48 | 32 ft |
| Harvard, Ashmont/Braintree platform | 73 | 47 ft |
| Central | 33 to 40 | 23 to 27 ft |
| Kendall/MIT | 28 to 32 | 20 to 23 ft |

Where the source grade is missing, depth and height stay null. Walk can bridge a gap for display when both ends are underground or both are elevated. It leaves ambiguous gaps undrawn.

A tunnel between stations need not follow a straight line in depth. Use a published profile or survey to replace the interpolation. Keep its datum and date.

### Shapes, history and sources

The [service shapes](../data/service-shapes.json) record the feed version, its SHA-256, the service date they were in use and the City boundary used for clipping. Lines are kept within 800 feet of the boundary so a train can be seen entering and leaving. No trips or times are kept. The Red Line runs underground through most of Cambridge. Its drawn position is the service shape, not a tunnel centerline.

The [history records](rail_history_records.json), also [as a readable page](RAIL-HISTORY.md), were first assembled for Railwayback and then checked against primary and contemporary sources: Boston Elevated Railway and Boston Transit Commission annual reports, almanacs and directories of the period, The Harvard Crimson, The Tech and MBTA notices. Each source lists its kind, a short quote and the date it was checked. Wikipedia remains only where no primary source was found, marked secondary. Dates the sources imply rather than print, such as "last Saturday", say so. A closing year counts as closed, so a station listed as 1912 to 1967 appears through 1966. The file also lists what is not yet covered, including the Harvard Branch Railroad, the Grand Junction and the street railways.

Rebuild from a local feed, the [City boundary](https://github.com/cambridgegis/cambridgegis_data/tree/main/Boundary/City_Boundary) (PDDL 1.0) and the MassGIS rapid transit ZIP. Keep the inputs outside the repository.

```sh
python3 -m layers.shapes /path/to/MBTA_GTFS.zip /path/to/BOUNDARY_CityBoundary.geojson --write data/service-shapes.json
python3 -m layers.history /path/to/MBTA_GTFS.zip /path/to/BOUNDARY_CityBoundary.geojson --write data/rail-history.json
python3 -m layers.underground /path/to/MBTA_GTFS.zip /path/to/mbta_rapid_transit.zip --write data/rail-depth.json
python3 -m unittest layers.test_shapes layers.test_underground
node --test viewer/rail.test.mjs viewer/walk-trains.test.mjs
```

The default service date is the first Wednesday in the feed. Pass `--date YYYY-MM-DD` for another day inside the feed's coverage. The checked feed was Winter 2027 version D, published December 24, 2026, SHA-256 `9f5e3a6b599dfb446a2491711e000ac7cba736e47a892de255cdd7afcc126e01`. The projection to EPSG:2249 uses the standard library and matches City centerline vertices to 0.1 foot.

## Buses on the map

The **Buses** layer on the [parcel map](../baseline.html#place=city&bus=all&air=0) shows the 26 MBTA bus routes with at least one stop in Cambridge: 70 route variants and 247 stops in the checked feed. The MBTA calls each variant of a route in one direction a route pattern, and its typicality says whether it is the usual service, a regular deviation or atypical. Usual service is drawn solid; deviations and atypical variants are dashed. Choose a route, such as [route 1](../baseline.html#place=city&bus=1&air=0), to see each of its variants: where it heads, the days of the week it runs and how many of its stops fall in Cambridge. Stops show when zoomed in. Hover over a stop for its MBTA stop ID and routes.

Live buses are the points the MBTA reports for these routes, within 400 feet of a route path. The browser asks `api-v3.mbta.com` every 15 seconds, without a key, only while the layer is on. Each bus is drawn at twice its real size (a 40 by 8.5 foot bus, drawn 80 by 17), so it grows as you zoom in, and is labeled with its route once it is large enough to read; reports older than two minutes are hollow. A bus within 150 feet of one of its route's paths is moved onto the nearest, preferring variants in its reported direction, and turned along it in its direction of travel, so it never lies across its street. A bus farther from its own route, such as one deadheading or on a detour, goes on the nearest path of any route, turned the way its bearing points. A bus card gives its measurement time, bus number, status and destination. The V3 request includes the related trip. Its headsign can distinguish Route 70 to Market Place Drive from Route 70 to Waltham Center even on the same street. The map prefers the trip’s route pattern when it matches the route and direction and is within 150 feet. Missing headsigns fall back to the pattern’s general destination or a labeled estimate from the nearest path.

In the [street view](../walk.html?buses=1), **Live buses** under **Display** draws nearby buses with a [detailed 40-foot model](../walk/CENTRAL-HARVARD.md). Use **Find Route 1** or **Nearest bus** to visit a fresh report. Route and direction drive the signs. Farther away the simpler model has a yellow route badge. It glides toward each new report. Reports older than two minutes are left out, as for trains. Each bus is moved from its reported point to the nearest City street centerline, the streets the walk follows, and offset 6 feet into the right-hand lane for its reported direction. At a corner it keeps to the street that runs the way the bus is heading, and it always points along the street it is drawn on. It stays on a street while it glides, so it never cuts a corner through a building. A bus reported more than 60 feet from any street, such as in a garage or a busway inside a station, is not drawn. The lane is an assumption, not a report. Individual body styles, trim and equipment are approximate.

The [bus record](../data/bus-routes.json) keeps no trips or times. Days come from the feed's weekly calendar for each variant and ignore one-off exceptions such as holidays. Detours (typicality 4) and rail replacement shuttles are left out. Paths are service shapes clipped to the City boundary plus 800 feet: drawing aids, not surveyed lanes. Rebuild from the same local feed and boundary:

```sh
python3 -m layers.bus /path/to/MBTA_GTFS.zip /path/to/BOUNDARY_CityBoundary.geojson --write data/bus-routes.json
python3 -m unittest layers.test_bus
node --test viewer/bus.test.mjs viewer/walk-buses.test.mjs
```

## Bike share stations

The [parcel map](../baseline.html#place=city&bikes=1&air=0) shows Cambridge stations as rings filled in proportion to available bikes and open docks. Zoom in for counts. Hover over a station or select it for available bikes, electric bikes, open docks and the report time. Stations outside the Cambridge region are excluded.

The browser checks [station information](https://gbfs.lyft.com/gbfs/2.3/bos/en/station_information.json) hourly and [availability](https://gbfs.lyft.com/gbfs/2.3/bos/en/station_status.json) every minute while the layer is on. The public Bluebikes GBFS feed provides the data. See the [data terms](https://bluebikes.com/data-license-agreement). No copy is kept here. Open Cambridge is independent of Bluebikes. A missing count, failed refresh or report older than an hour shows a dashed gray ring on the map and a question mark in Walk. Zero indicates a current report of zero bikes.

In [Walk near Raymond Park](../walk.html?bikes=1#point=-4251,3381), select **Display → Bike share stations** to toggle the layer. This is independent of riding a bike yourself. Select a bike, dock or badge for the station card. Gray bikes are out of service. The feed supplies a single point per station. Row direction, 2.5-foot spacing and individual dock occupancy are illustrative. The row follows nearby streets and terrain. It may turn or slide up to 45 feet along the row, with a maximum total offset of 60 feet to clear mapped roads and buildings. A marker replaces a row that cannot fit. The card reports the offset.

### Check the combined transit views

Use Node 24 for the tests. The optional browser checks use local Chrome, playwright-core and a running local server. Both use simulated live reports.

```sh
node --test viewer/bikes.test.mjs viewer/walk-bikes.test.mjs viewer/trip-data.test.mjs viewer/ride-camera.test.mjs
node viewer/check-map-transit.cjs http://127.0.0.1:8000/
node viewer/check-walk-transit.cjs http://127.0.0.1:8000/
```

## A car-free Harvard Square

**Car-free Harvard Square** on the [parcel map](../baseline.html#place=harvard&square=car-free&air=0) switches between today, the [Brattle block](../baseline.html#place=harvard&square=brattle&air=0) alone, and a car-free Square. Yellow is closed to cars, red streets gain traffic, blue streets lose it, and black is the southbound bus route, dashed in the tunnel. Point at a street for its figures. In the [street view](../walk.html?square=car-free#street=harvard), **Today**, **Brattle block** and **Car-free** appear near the Square.

**Brattle block** closes only the block of Brattle Street by Felipe's and makes JFK Street two-way, an option in [the City Council's January 2026 order](https://cambridgerecord.org/items/por-2026-17.html). [The state road inventory](https://gis.massdot.state.ma.us/arcgis/rest/services/Roads/RoadInventory/MapServer/0) puts eastbound Route 2A on that block, so trucks and southbound buses would need another path, such as JFK Street, and the state would have to agree. The model puts about 755 vehicles an hour in the new southbound lane, close to all one lane can take. Its figures are in `brattle` and `brattle_closed`. The drawn outline stops at the Abbot Building so the mouth of JFK Street stays open.

Both are scenarios to discuss, not City plans. The `today`, `brattle` and `scenario` figures are model estimates for a weekday morning peak hour from the [traffic study](../examples/car-free-harvard-square/README.md), option `outline_buses_in_tunnel`, as corrected on December 25, 2026. Where the figures differ from the study's first version, use these. City counts are listed apart from the estimates in `counts`, each with its date and source. `older` marks a 1998 to 2010 count that was reduced before the model used it. Changes under 40 vehicles an hour are not drawn. The paving follows the City's roadway polygons inside the study outline. Posts, tables, trees and people are illustrations. The switch is off by default and leaves the mapped streets unchanged.

To try another outline, replace `area`, `paving`, `openings` and the modeled `streets` in [the scenario file](../data/car-free-harvard-square.json), then run `node --test viewer/car-free.test.mjs`.

## Local places

**Local places** on the [parcel map](../baseline.html#place=central&shops=1&air=0) and under **Display** in the [street view](../walk.html?shops=1) show cafes, restaurants, food trucks, markets, shops, bookstores, cinemas and theaters. Everything that serves or sells food comes from a City permit. Shops and arts venues without one come from OpenStreetMap alone. Select a marker or sign for today's hours. **Hours & City record** on the card opens the full week, the permit ID and issue date, the hours filed with the permit and a link to each source. The filters are in the address, as `shops=food`, `shops=shops` or `shops=food.open`.

| Field | Source and rule |
| --- | --- |
| Food places | [Food Establishment Permits](https://data.cambridgema.gov/d/iect-ma2e) and [Mobile Food Truck Permits](https://data.cambridgema.gov/d/qweb-m8r8), PDDL. Every row reads "Complete", which is the application status, so "current" means issued in the 15 months before the check date: one yearly renewal and three months of lag. The newest filing under a permit ID replaces older ones, then one record is kept per business name and street address. |
| Shops and arts | `listings`: named OpenStreetMap shops, bookstores, cinemas, theaters and arts centers (ODbL) with an address, hours or a website. No City record confirms them, and the card says so. A listing that repeats a permit holder is dropped. OpenStreetMap food places that match no current permit are also left out and counted. Of the 146 on 2026-12-25, 42 share a name and place with a permit holder already shown. The others have only an older permit or one elsewhere (50), or none under that name (54), so some open places can be missing. |
| Category | `category` and `label` choose the icon and heading only. They come from the matched OpenStreetMap kind, else words in the name, else the permit type. With nothing to go on the label is the broad "Food & drink". |
| Not included | Services such as hair, repair, laundry and storage, and shops for cannabis, tobacco or adult goods. |
| Left out | Daycare, institution and wholesale permit types, and by name or land use: schools, child care, meal programs, places of worship, care homes, workplace and campus food service and private clubs. The rules can miss cases and can be wrong. The record counts what they removed. |
| Parcel and building | The permit's parcel number (`mbl`) or the City address list, only when the coordinates agree with that lot. A footprint only when the address list names it, the point falls in it or the lot has one building. Otherwise `lot` and `row` are null. An OpenStreetMap listing without an address takes the one footprint it stands in. |
| Open or closed | OpenStreetMap `opening_hours` (ODbL, © OpenStreetMap contributors) where the name and position of exactly one listing agree with the permit. Without one, or with a form the reader does not cover, the state is unknown. |
| Filed hours | What the applicant wrote on the permit. Shown on the card as written and never used for open or closed. It often differs from OpenStreetMap, and neither has been checked at the door. |

Limits. A permit is an approval on one date, not proof that a business is open. A closed business can keep a recent permit. OpenStreetMap hours may be old, and the card gives the date they were checked when the listing records one. On Christmas, Thanksgiving and New Year's Day, hours are unknown unless the listing has a holiday rule. Most food trucks file places such as "MIT" or "various", so only a filed street address that the City lists is drawn, and trucks have no open or closed state. A street view sign stands on the side of the matched footprint facing the address's street. It is not a surveyed entrance.

Add `?at=2026-12-28T13:00` before the `#` in either page to read open and closed as of another Cambridge time. The card and map say that it is a preview.

Rebuild. The first command downloads the two permit tables with only the columns used, the City boundary and one Overpass query. Applicant names and food truck business addresses are not requested. Keep the inputs outside the repository. Without Overpass the build still runs and every `opening_hours` is null.

```sh
python3 -m layers.storefronts --fetch /path/to/inputs
python3 -m layers.storefronts /path/to/inputs --checked 2026-12-25 --write data/storefronts.json
python3 -m unittest layers.test_storefronts
node --test viewer/storefronts.test.mjs
```

The OpenStreetMap parts of `data/storefronts.json` (all of `listings`, and `opening_hours`, `website` and `osm` in `places`) stay under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/), not this repository's MIT license.

## Build the next layer

| Question | Evidence and implementation |
| --- | --- |
| Where is the ground? | The walk uses [measured ground](../data/terrain.json) from USGS lidar flown in spring 2021, in NAVD88 feet. That file carries its own source record: service request, lidar project, flight dates, date checked and digest of the raster. [`terrain.py`](terrain.py) builds it and [`terrain.js`](../viewer/terrain.js) places the scene on it. Other views stay level. [City XY](../STREETS.md) uses EPSG:2249, with a local origin and US survey feet. Street files store tenths of a foot. [Building models](../walk/MESHES.md) retain ground elevations in NAVD88 feet. Keep the datum, units and acquisition date explicit in any new survey. Preserve heights above local ground separately. |
| Where is the infrastructure? | Save original WGS84 stop coordinates. Transform them to the common grid only at the boundary with the map. A crossing of a road and rail line need not be a junction. For the Longfellow Bridge, distinguish water, bridge deck, tracks, tunnel portals and adjacent streets. Use measured profiles for slopes and clearances. Leave unknown stretches unmeasured. |
| What runs here? | [GTFS Schedule](https://gtfs.org/documentation/schedule/reference/) provides routes, trips, calendars, stop sequences and service shapes. Retain each direction, branch, service date, agency time zone and times beyond 24:00. A service shape can guide a line drawing. It cannot establish a surveyed track centerline, elevation or bus lane. |
| Where was a vehicle? | Keep [GTFS Realtime](https://gtfs.org/documentation/realtime/reference/) vehicle measurements, predictions and alerts separate. Record vehicle measurement time, feed generation and retrieval independently. Handle missing or stale observations explicitly. Preserve the raw position separately from any route match. |
| What should people see? | Show the source time and distinguish measured, estimated, scheduled and hypothetical motion. A cab ride can interpolate for continuity. A reroute or new stop belongs to a scenario with a named base release. Hiding all of these must leave measured geometry and parcel totals unchanged. |

### One repository now

Keep raw provider IDs scoped to their provider, entity type and release. A station, an entrance, a street feature and a parcel can all occupy the same area. Link them through separate evidence-backed relationships. Keep unresolved matches and changes over time. Do not use a map label or a coordinate as an identity.

Use this repository for the catalog, reader, tests and documentation. If a live service later needs separate deployment, publish a versioned data file or feed with a schema version, source revision, timestamps, coordinate reference, units, coverage and checksum for each snapshot. Pin the release in the map. Keep the viewer independent of the producer's source tree. The base map should open even when the service is unavailable.

See the [MBTA field reference](https://github.com/mbta/gtfs-documentation/blob/master/reference/gtfs.md) for its stop, pathway and level conventions.
