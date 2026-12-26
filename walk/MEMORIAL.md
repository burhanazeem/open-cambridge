# Memorial Drive

Start at [Riverbend Park](../walk.html#riverbend) in Walk Cambridge and choose **Ride & race**. The same experience is available from **Views → Ride Memorial Drive** and as a [standalone page](../memorial.html). The bike is the initial selection. Choose the car or the fictional Cambridge Public Works sweeper for the roadway course. **Back to city** returns to your previous position in Walk. The standalone file needs a current browser with WebGL 2, WebAssembly and gzip decompression.

Select the music note in the online game to choose a [track](../audio/README.md), change volume or mute. Music follows the vehicle and pauses with the ride. The standalone HTML file works without the music library.

## Time trial

See the [street-level notes](STREET-DETAILS.md) for the shared waterfront, bike path, simulated traffic and rider.

The 4.05-mile bicycle route follows the waterfront path from the Longfellow Bridge approach to Gerry’s Landing. The two motor vehicles follow a separate 4.03-mile westbound route. Hold Up to pedal or accelerate, use Down to brake and steer into bends with Left and Right. WASD and on-screen controls also work. B rings the bike bell. Steering assist follows the selected route. Hitting the edge costs speed and adds 1.5 seconds. The browser stores a separate best time for each vehicle when storage is available. Speeds and turning forces are game settings. No live traffic is simulated.

## Cruise

Travel automatically, or choose **Explore route** for paused views of landmarks, the park paths, the bridge approaches and the Cambridge waterfront from the river. Drag to look around, use C to switch cameras, Space to pause, H to hide or show the controls and R to restart. The menu offers three lighting setups and render resolutions up to 3840 × 2160 on a 1920 × 1080 viewport. Performance mode reduces pixel count and skips moving river reflections. The stationary river views retain reflections.

## How this fits into Walk

Both modes use the same registered building cache, building renderer, MIT studies, paths, landscaped river edge, tree inventory and boat geometry. Walk loads the building cache only near Memorial Drive. It replaces the illustrated finish of eligible records in the active Walk block within the 1,200-foot corridor, checks row and city ID together, and leaves existing studies and Mass Ave façades in place. Picking uses the original parcel and building records. The race draws the wider corridor for distant views.

**Display → Memorial Drive details** toggles the local Walk additions. **Geometry** bypasses them entirely. Walk keeps its regular flat road navigation and the mapped bridge surfaces. The race adds raised bridge spans, graded roadway approaches, gates, signals, the illustrated Eliot cupola and its own moving cameras. Source heights, footprints, model registry, parcel links and the street graph are unchanged.

See the [85-building Street View review](memorial-review.md) for the visual checks, roof evidence, corrected rows and locations that remain obscured.

## How the road was built

This illustration uses the Open Cambridge snapshot of December 23, 2026. The [street layer guide](../STREETS.md) and [manifest](street-sources.json) identify the original Cambridge GIS inputs and revisions. The [centerline builder](memorial-route.py) joins 30 connected paths named Memorial Dr, starting at First Street. On divided sections it selects the westbound through alignment. The centerline measures about 21,281 US survey feet. The game rounds stations down to the last five-foot interval. The local origin is (761000, 2963000) in EPSG 2249. Positive X is east, Y is up and Z is south. The illustration layer leaves the factual datasets intact.

The [terrain builder](memorial-ground.py) extracts the road, water, path, sidewalk and marking polygons. The drive follows a smoothed line with lateral offsets guided by pavement cross sections. The overlay colors selected longitudinal markings near the midpoint of undivided sections yellow. Some lane and turn markings may be misclassified. The moving car, signal poles, green signal states, name boards, checkered stripes and timing gates are game illustrations. The junction names and locations were checked against City street paths and selected [traffic signal records](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_signals). The game does not reproduce legal turns, posted speeds or actual signal timing.

The city ground layer is flat. Bridge spans, heights and slopes, including the Massachusetts Avenue underpass, are visual estimates. [MassDOT’s Broad Canal and Memorial Drive project](https://www.mass.gov/cambridge-memorial-drive-and-broad-canal-bridge-bundle) describes the westbound crossing near the Longfellow Bridge. [MassDOT’s Reid Overpass description](https://www.mass.gov/info-details/about-the-reid-overpass-project) locates the rotary underneath its deck. [DCR’s Greenway Phase III](https://www.mass.gov/info-details/memorial-drive-greenway-improvements-phase-iii) describes changes west of JFK Street. This scene retains the municipal snapshot, including older lane geometry, without modeling construction or projecting a finished design. The opposite bank is simplified. Sources checked December 25, 2026.

See the [bike and pedestrian paths](memorial-paths.md), [waterfront](memorial-waterfront.md), [building](memorial-buildings.md), [landmark and boat](memorial-landmarks.md), [tree and street fixture](memorial-park.md) and [wall and fence](memorial-fences.md) notes for dates, source links, dimensions, estimates and tests. The [CC0 fastback](../tour/traffic/README.md) uses the tour’s paint, wheel and glass helpers. Original project code uses the [MIT license](../LICENSE). The HTML includes the engine and library notices. Source data and meshes retain their separate credits and terms.

## Rebuild and test

From the project root with Node 24 and Python 3.13, use the shipped caches to bundle the page.

```sh
npm ci --prefix viewer --ignore-scripts --no-audit --no-fund
python3 memorial_build.py
# With the usual Walk snapshot inputs, also rebuild Walk
python3 street_build.py
node --test viewer/memorial-*.test.mjs
python3 check_project.py --viewer
```

For an optional browser regression test, serve the checkout with `python3 -m http.server 8000 --bind 127.0.0.1`. With Chrome installed and `playwright-core` available to Node, run `node viewer/check-memorial.cjs` from the root. The test drives the rendered course in both modes with all three vehicles, speeding up the frame clock. It checks the 18 viewpoints, route progress, saved times, and a round trip from Walk. Use `PHONE=1 ONLY=walk` to repeat the integration test at a touch viewport or `BROWSER=webkit` with Playwright’s WebKit installed. Performance measurements require an unmodified clock.

To regenerate the extracts first, install the pinned project requirements in a virtual environment and run the following commands. The [path](memorial-paths.md) and [park](memorial-park.md) notes cover their additional archives and offline inputs. The building generator can reuse the pinned studies in the checked-in cache.

```sh
python3 walk/memorial-route.py
python3 walk/memorial-ground.py
python3 walk/memorial-buildings.py
python3 walk/memorial-paths.py --fetch
python3 walk/memorial-park.py --fetch
python3 walk/memorial-fences.py
python3 walk/memorial-waterfront.py
python3 walk/memorial-buildings-audit.py --csv Memorial-Drive-building-audit.csv
python3 memorial_build.py
```

To review a change, inspect both carriageway approaches under Mass Ave and both ends of the Reid Overpass. Compare the Cambridge side at Killian Court, River Street, DeWolfe Street and Riverbend Park. Check a full drive at speed with shadow updates and changing detail, then repeat with a narrow screen and touch controls.
