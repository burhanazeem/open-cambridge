# Cambridge at street level

Open [Prospect Street](../walk.html?light=day#massave=prospect), [Pearl Street in autumn](../walk.html?light=autumn#massave=pearl) or [Riverbend Park](../walk.html?light=morning#riverbend). Choose **Display → Simulated street life** to hide or show passing people, bikes and motor traffic. The setting starts on. In Walk, the system’s reduced-motion preference holds the street animation still. Geometry, rooftops and underground views omit the moving layer. On smaller screens, Geometry is inside Display.

The [Memorial Drive ride](../memorial.html) starts with a bicycle. The path has its own alignment, distinct from the motor course. Cars pass on the adjacent drive when riding the bike. The fastback, sweeper and [Charles Circuit](../circuit.html) race on closed roads without that extra traffic. Spectators stand on the sidelines of the circuit.

## What to look for

* [People](STREET-LIFE.md) follow pre-fitted paths. The bicycle and rider share one crank angle. The 617 jersey is original game artwork.
* [Pavement](SURFACE-DETAILS.md) follows mapped curbs, road paint and selected cover centers. Walk and the circuit keep a flat crossing. The ride draws the graded underpass with steel framing, stone courses and damp edges.
* [Trees](MATERIALS.md) use a shared bark texture with furrows generated offline by MapSynth. The same guide covers when to use it for new surface details.
* [The river](RIVER-DETAILS.md) has a moving surface, planted banks and an estimated distant canopy. Gravel edges use distances to the mapped outlines, excluding cuts between adjoining cells. Tree and grass textures, shoulder wear and seasonal color are estimates.
* Clouds use a locally generated, repeating noise field. Morning, day, spring mist, golden hour and autumn use the sun direction from the active scene. Live weather keeps its own sky. On larger displays the final view can use depth to shade contact points around feet, tires and trunks. Smaller screens and faster quality modes omit this pass.
* At full quality on desktop, the chase camera sees the sky and surrounding scenery reflected on the player’s car. A pair of small render targets refreshes as the car moves and turns. This approximates reflections above the roof. It cannot reproduce every object beside or behind the car. The circuit prepares the park and shared textures before the countdown and keeps shaders alive during block changes.

## Passing traffic

[The offline fitter](parkway-traffic.py) reads the same [street snapshot](street-sources.json), [Memorial roadway](MEMORIAL.md), [cycle path](memorial-paths.md) and [illustrated parking](avenue-life.md) used by the viewers. The [cache](parkway-traffic.json) records input hashes. Its coordinates are tenths of a US survey foot east and north of (761000, 2963000) in EPSG 2249. Six lines follow road surfaces inset around curbs and islands. Thirteen illustrated parking placements are omitted where a vehicle would overlap a line. The graded view also samples the through course directly.

All moving traffic is scenery. Vehicles repeat a fixed path with gaps and fade near its ends or a roaming camera. Mass Ave signals have an illustrative through phase. Vehicles do not model yielding, signal timing, ridership or real bus locations. Enabling live buses hides all simulated motor traffic in Walk, including while the feed loads. The simulation never updates the municipal layers, building records, address lookup, route planning or race physics.

## Reproduce

Use Python 3.13 with the project requirements and Node 24. On a fresh checkout, [rebuild the snapshot](../README.md#rebuild-the-snapshot) first. The street builder needs the intermediate `atlas.b64` produced by that sequence. Run these commands from the checkout root.

```sh
npm ci --prefix viewer --ignore-scripts --no-audit --no-fund
python3 walk/paving-covers.py --check
python3 walk/streetside-life.py --check
python3 walk/parkway-traffic.py --check
python3 street_build.py
python3 memorial_build.py
node viewer/circuit-build.mjs
python3 check_project.py --viewer
python3 -m http.server 8000 --bind 127.0.0.1
```

With Chrome installed and an external copy of `playwright-core` on Node’s module path, use a second terminal for these optional WebGL checks.

```sh
node viewer/check-street-detail.cjs http://127.0.0.1:8000/
node viewer/check-memorial.cjs http://127.0.0.1:8000/
```

Set `BROWSER=webkit` for a matching Playwright WebKit installation or `PHONE=1` for an emulated touch viewport. The first script accepts `ONLY=walk` or `ONLY=race`. It checks the activity switch, reduced motion, Geometry, weather presets, viewport changes and one lap including all ten legs. Set `LAPS=3` to exercise both lap transitions and the separate three-lap record. The second checks all three rides and returning to Walk. Both accelerate the frame clock during long runs. Their timings are useful for comparisons on the same machine. Actual device performance will vary.

For a Chrome check of Walk’s block loading, run `node viewer/check-walk-streaming.cjs http://127.0.0.1:8000/`. It compares seven street views at the same camera position on either side of a block refresh, then measures animation frame gaps on a 4× walk through Central Square. The image check allows small changes in trees and distant trim. The timing check prints the result for comparison on the same device.
