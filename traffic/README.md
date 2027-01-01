# Traffic by time of day

This map shows how busy each street usually gets, on every City street in Cambridge, from Alewife to East Cambridge. You can move the clock, follow a car from start to finish, and jump to simulated crashes. Open `traffic/` on the site.

This is simulated traffic. Do not use it for navigation. The [December 27 source check](../docs/audit/mobility.md#typical-traffic) covers all 42,048 sensor averages, the six published studies, the crash and vehicle totals, and earlier changes to the simulation. The map then stopped at Harvard Square. It now covers the whole city, with the same counts and the same street estimates.

## What is measured and what is estimated

| Part | Basis |
| --- | --- |
| Motor vehicle counts, by quarter hour | 20 sensors reported in the selected fall 2026 windows. The fit uses directions at 19 sites, all on the map. The counts include buses and trucks. |
| 25 directional volumes near Harvard Square | Selected hours on one or two dates per location from 2022 to 2025, gathered in [the car-free Harvard Square study](../examples/car-free-harvard-square/). Some peak hours differ from the model times. |
| Older daily counts | Measured 1989 to 2016, then lowered by the change that study found |
| Street volumes on this map, including sensor locations | Estimates fitted to the counts |
| Colors | Estimated cars per hour, compared with a rough guess at what the street can carry. Not speeds |
| Single cars and their trips | Simulated |
| Make, model, year and passengers of a car | Simulated, in the proportions of City crash records since 2023 |
| Towns a car comes from or goes to | Simulated, from Census commuting totals for 2024 |
| Crashes shown on the map | Simulated, at rates from City records |

The City of Cambridge publishes [sensor counts](https://data.cambridgema.gov/d/jwtp-n65u), [older counts](https://data.cambridgema.gov/d/v43b-kqeq), [crash records](https://data.cambridgema.gov/d/gb5w-yva3) and [tow records](https://data.cambridgema.gov/d/aa6j-h24p). The Census input is the Massachusetts [2024 LODES primary jobs file](https://lehd.ces.census.gov/data/lodes/LODES8/ma/od/ma_od_main_JT01_2024.csv.gz). See `fetch.py` and `vehicles.py` for the queries and `inputs/` for the saved totals. Rerunning the downloads may change these totals.

## Estimating street volumes

`build.py` looks for one set of flows that agrees with the counts, keeps cars from vanishing at corners, and changes little along one street. It solves each hour separately for weekdays, Saturdays and Sundays. The tooltip shows a fitted estimate even at a counter. On the west approach to Garden Street at Massachusetts Avenue the average weekday count from 8 to 9 AM is about 919 vehicles. The model fits 527. The map interpolates between hourly values at half past each hour.

`python3 traffic/build.py --test` hides each of 19 sensors in turn. It calculates the median absolute percentage error across tested directions with positive counts. Errors were 20% for a whole weekday, 24% at 8 AM and 25% at 5 PM. The largest local median for a weekday was 91% at Garden Street and Mass Ave. All sites in the [results](accuracy.json) are on the map. This test cannot measure accuracy on streets that have no counter.

The model [infers UTC](../docs/audit/mobility.md#reading-the-sensor-clock) from identifiers and the one-hour shift in weekday profiles after November 1, 2026. The City time field has no offset. We convert to Cambridge time and use September 8 to December 18, omitting October 12, October 31–November 1, November 11 and November 25–29. Each quarter hour is averaged across days when the site reported at least one row. A missing leg can still lower its average if another leg reported.

Some sensor directions are left out because they cover more than one street or look wrong. Every one in use is listed in `LEG` in `build.py`.

## Every car has a whole trip

`trips.py` makes 11,000 routes that obey one-way streets. Each starts and ends at a parking place or where a street leaves the map. Route weights are fitted to the estimated flows. Across street directions with more than 50 estimated vehicles per hour, the median difference is about 15% depending on the period. Individual streets can differ much more.

The tests check that each car drives without jumps until it parks or leaves. A parked car stays on the map until an hour after it set off. The one you follow stays longer.

The route groups have different numbers of departures per hour. The model now blends expected starts from both groups as the clock crosses a period boundary. A two-minute interval near 7 PM can therefore have both evening and night trips. The [comparison chart](../docs/audit/traffic-rates.svg) shows the effect. Individual departure counts vary with the simulation seed.

Many sets of trips could explain the same traffic. These are plausible, not observed. About 61% of trip ends are parking places, and that share depends on `PARKED` and `SHORT` in `trips.py`. How many trips end on a block follows the [curb parking estimate](../parking/) by Jason Furman, plus a small allowance for driveways, lots and garages. `room` caps how many cars an hour can start or end on one block, so none set off from a parkway with nowhere to park. That cap is our rough guess.

## Where cars park

Cars use simulated curb spaces based on the central estimate in the [parking study](../parking/). `lanes.py` spaces cars evenly along the entire block face. One face can follow several street segments. The builder uses the parking study’s joined centerlines to assign each space to the nearest segment on that face, then filters out spots too near an endpoint or too far from the street. A car within 20 feet of a free metered space on the City's map takes that space. The study estimates capacity at some point during a typical week. These locations cannot establish availability or permission to park.

Where paint or a raised curb shows a bike lane at the curb, [`parking/spots.py`](../parking/spots.py) puts the car outside it: in the painted bay if there is one, or centered 4 feet from the edge of the lane and its buffer. These clearance and overlap checks leave out about 1,000 spaces. A car there would leave less than 10 feet for a one-way street or 18 feet for a two-way street, or would sit over a curb, on bike paint, in the mouth of a side street or against another car. On a street where the City lists a separated lane at road level, a parking line also counts as the lane's edge when marked bays lie just outside it, and a lane carries on through a gap in its paint. Elsewhere, where the City maps neither paint nor a raised curb, a car can still stand in a bike lane.

If a car's block has no modeled space, it drives on to the nearest one that does, up to 1,300 feet of driving. `spaceMap` in `model.mjs` works outward from every space at once and records the way to the nearest one from each block, so any car can follow it. This is the "[Dijkstra map](https://web.archive.org/web/20260413011018/https://www.roguebasin.com/index.php/The_Incredible_Power_of_Dijkstra_Maps)" described by the author of the game Brogue. A car with no space in reach uses a lot, garage or driveway. The map page does not track whether a block is full.

## Details of each car

Select a car to see its make, model, year, color, passengers, origin and destination. `vehicles.py` makes the totals behind them, and `details` in `model.mjs` draws from those totals. The same car always gets the same details.

**Make, model and year.** The first two vehicle fields in police reports since 2023 yield 6,574 entries after filters for parked vehicles, buses, motorcycles and missing or unknown makes. A vehicle can have been stopped in traffic. The code merges spellings such as CRV and CR-V and matches 5,578 entries to a plausible model and year. Omitting models seen fewer than three times leaves 5,566 entries. Cars in crash reports can differ from the everyday fleet.

**Color.** Drawn from the colors in the City's tow records, whatever the model.

**Passengers.** The same reports count people in each vehicle. We use the mix for each four hours of the day. Counts above five are left out.

**Origin and destination.** A car that starts or ends on the map shows that street. For the rest, the [Census LODES files](https://lehd.ces.census.gov/data/#lodes) say how many people live in one place and work in another. A pair of places is likelier when more people make that trip and when the car's route is a sensible way to go. `trips.py` also uses this to drop routes that suit nobody, such as leaving Boston only to head straight back.

Limits: the Census counts jobs, not car trips, so it includes people who take the train or work from home. It does not say when people travel, so the split between going to work and going home is our guess (`toWork`). Outside commuting hours nearby places count for more, which is also a guess. Homes outside Massachusetts, or more than 45 miles away, are missing. Make, passengers and places are drawn separately, so a truck is as likely as a car to have come from any town.

## Crashes

City records list 7,477 crashes from 2021 through 2025, including events involving bicycles or pedestrians. The builder assigns 6,393 to a corner or block by coordinates or street names, then saves only totals. The 1,084 that could not be placed raise all modeled rates by the same factor. Individual points can be misassigned.

The locations and times are random draws. Where reports are scarce, the model gives more weight to rates at similar places. Hours follow the citywide pattern. The model estimates 1,495 crashes per year, or 4.1 per day. That matches the City's 7,477 reports over five years. Each label is drawn separately from [all eight citywide categories](../evidence/records/cambridge-crash-categories.json), including unknown. The labels do not predict local types or identify vehicles. A simulated crash slows nearby streets for 25 to 59 minutes, an assumption.

No ages, injuries or dates of single crashes are stored, and no crash shown is a real one. Vehicles are stored only as totals by model and year, apart from where or when they crashed. Plates are never downloaded.

## In Walk

[Walk](../walk.html) shows simulated traffic by default on today's illustrated streets. Turn off **Display > Simulated traffic** or open `walk.html?cars=0` to hide it. Geometry, underground, network and alternative street designs hide these cars.

Open **Display > Traffic clock** to show the controls. Click the time beside **Traffic** to set the hour and minute, even with the controls folded. Open **Traffic** to adjust the time with a slider or choose a car. With both traffic layers on, **Cars** and **Bikes** switch between ride options. One slider sets the time for both, and **Now** returns both to Cambridge time. Fold **Traffic** to keep the street in view. The simulation and your ride continue. When driving on a phone, use the steering and brake controls in place of this panel. Use **Display** to turn a layer off.

`walk.html?cars=weekday-1050` opens a weekday at 5:30 PM. `?cars=1` uses Cambridge's current time. An optional third field, as in `?cars=weekday-1050-2`, preserves a day generated by **Try another day**. Traffic follows the Time Machine's local clock. During fast sky playback cars disappear until playback stops. Taking a ride pauses the sky and advances traffic in real time.

`lanes.py` measures where each lane runs from Walk's road outlines. Streets listed as `WIDE` in `build.py`, such as Memorial Drive and Alewife Brook Parkway, get two lanes each way where the pavement has room. `drive.mjs` keeps cars in those lanes, queues them, has them give way at corners, and parks them one to a space. This can put a car some seconds behind its place on the map page, or on a nearby block when its own is full. A car that falls more than 220 feet behind stops waiting at corners, so nothing locks up. That is a shortcut, not how people drive.

Cars come in six plain shapes with no badges or plates. While the simulation is visible, Walk hides its staged vehicles on Memorial Drive and in Harvard Square. Cars slow down behind [simulated bikes](../bikes/README.md#in-walk) in their lane when both are on.

### Illustrated parked cars

The curbside cars stay on when you switch off simulated traffic. Turn off **Display > Parked cars (illustrated)** or use `?parked=0` to hide them. The cars are scenery. They do not show real vehicles, vacant spaces or permission to park.

Walk checks for enough clear curb for a whole vehicle using the [parking study](../parking/), road outlines and mapped bike markings. It tries moving each estimated space by up to six feet along the street and skips it if no position fits. `RESIDENTIAL_FILL` in [parked-cars.mjs](../viewer/parked-cars.mjs) fills about 70% of the remaining spaces on local streets, our proxy for residential blocks. Other streets use 45%. Both rates are guesses for the illustration. A fixed seed picks the spaces, vehicles, colors and small offsets on each visit.

Walk draws up to 50 nearby cars, or 22 on a phone, and leaves room around the existing Mass Ave cars. Simulated trips look for unoccupied spaces. A trip already parked when you switch this layer on, or traffic passing in a narrow lane, can temporarily hide an illustration. An illustration fades out before a passing car could touch it and returns as the lane clears. These new parked cars stay fixed in Drive. A bike or low drone can hit a visible parked car even when simulated traffic is off.

### Drive

On foot, walk up to a parked or slow-moving car and press **F** or tap **Drive this car**. You start at the wheel of that car. If several vehicles are in reach, turn toward the one you want. Walk shows one prompt for the nearest car or bicycle, with a preference for the direction you face. A tie goes to the bicycle. The prompt appears within five feet of the body for simulated vehicles moving at most 10 mph. It also works on Mass Ave’s illustrated curbside cars, turning on simulated traffic if needed. Press **F** again or **Esc** to get out. Both shortcuts also work as a passenger or during a driving commute.

**Drive**, beside Walk and Bike, lists nearby cars by model and destination. Pick one to sit in the driver's seat, or select a car on the street and choose **Ride along**. The car keeps to its own trip. Drag to look around, switch to the outside view, or get out anywhere. You also get out if the car leaves the map or turns into a lot.

**Take the wheel** starts behind the car. Use Driver's seat to switch views. Steer across lanes, reverse, travel against traffic or leave the pavement. Road outlines and lane widths affect grip. A missing street segment won't stop you. The Charles Circuit controls provide gas, brakes and boost, with a 40 mph cruising limit and 60 mph under boost. The edge of the traffic dataset no longer blocks the car. You can drive over open ground, including across gaps between mapped roads, and get out there. Building footprints still block the car. Driving into open water returns you to shore on foot.

Impacts can push and spin simulated cars, dent body panels, scrape paint, break lights and crack glass. The meter shows the most damaged panel. Cars carry their momentum over drops and lose steering and braking in the air. Hard landings dent both ends and damage the suspension, reducing grip for the rest of the drive. The collision shape stays the same. Struck cars keep their positions and damage until they leave the local simulation or you get out. Decorative parked cars stay fixed. A borrowed Mass Ave model returns to its original parking space when you get out.

While moving on foot or by bike with the building card closed, you can bump into simulated cars or get knocked sideways by one. Hard collisions can knock you off the bicycle. Choose **Bike** to remount. Hills affect coasting speed and hard falls briefly interrupt movement. Try crossing a busy street around [Central Square](../walk.html?cars=weekday-1050#street=central). Guided walks, commutes and ride-alongs keep their own routes.

These are gameplay approximations. The simulation uses the Walk ground and bridge heights, rectangular vehicle bodies and estimated grip, braking and impact response. It does not model real injury, crash risk or vehicle safety. Walking and cycling collisions move the visitor, while the heavier car continues its simulated trip.

## Where the estimate is weakest

Sensors cluster around Kendall Square and along Massachusetts Avenue. Of 4,329 street directions, 120 have a sensor, 25 a recent count and 361 an older one. The other 3,823 are estimated from their neighbors, and the tooltip says so. North and West Cambridge side streets depend most on this. State roads at the edge, such as Route 2 at Alewife, have no City count and are probably too quiet here.

## Rebuild

```
python3 traffic/fetch.py          # download and total the City and Census records
python3 traffic/build.py --test   # hide each sensor, write accuracy.json
python3 traffic/build.py          # write data.json
node --test traffic/*.test.mjs
```

The Python steps need `requirements.txt` plus `scipy` and `pyproj` (reproduced with 1.18.1 and 3.8.0, respectively). The page and the tests do not.

After changing `traffic/data.json`, the parking inputs, the Walk street outlines or the illustrated cars on Mass Ave, rebuild Walk's clearance table and bundle from the repository root. The table ships in Walk's existing extras pack.

```
python3 walk/curb-clearance.py
node viewer/walk-build.mjs
node --test viewer/walk-traffic.test.mjs viewer/avenue-life.test.mjs
```

Use `python3 walk/curb-clearance.py --check` to compare against the checked-in table without rewriting it.

A few City street lines have wrong corner numbers or are stored back to front. `rejoin` in `build.py` corrects them for this map only.

## Not included yet

Traffic signal timing, bikes, buses, people walking, turning lanes, weather and special events.
