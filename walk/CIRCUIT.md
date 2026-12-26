# Charles Circuit

Start from [Walk](../walk.html?light=autumn#street=central) with **Race**, or choose **Views → Race the Charles Circuit** on a small screen. [Start directly at the grid](../circuit.html). WebGL 2 is required. The closed street race is fictional.

## Drive

Choose a one-lap sprint or three laps. Hold ↑ or W for gas. Steer with ← and → or A and D to pass, take a tighter line or counter outward drift. The course guides your heading. Crossing the race boundary costs speed. The arrows change from mint to yellow and red on the approach to slower corners. Brake with ↓ or S before the turn. Hold Space for a burst of speed. Braking and drafting behind another car recharge the boost meter. On touchscreens hold Go and tap the steering, brake and boost controls with a second finger.

C switches between chase, driver's view and a clean chase view. Escape or P pauses and resumes. R restarts. Use the note for [music](../audio/README.md) and the Engine button for motor and tire sounds. On narrow screens, pause to access the engine switch. Best elapsed times for the two events are saved separately in the browser when storage is available.

## Course and limits

The grid is 100 feet beyond Putnam Square, heading toward Central Square. Follow Mass Ave past City Hall, Central and MIT. At the Cambridge end of Harvard Bridge take the surface ramp to westbound Memorial Drive. Stay on the north bank past the boathouses. Turn up Gerry’s Landing Road and Fresh Pond Parkway. Take Concord Avenue back to Garden Street, then cross Harvard Square on Mass Ave and Brattle Street and follow Mount Auburn Street back to Putnam.

The lap is 41,536.1 survey feet, about 7.87 miles, on 107 distinct links in the December 2026 Open Cambridge snapshot. The [route generator](circuit-route.py) checks the links against the [City centerline inventory](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines). All 20 marked one-way links run with the recorded direction. Six links lack a code. Restrictions on individual movements and temporary changes have not been verified. Do not use this as driving guidance.

The generator fits turns against the road polygons, refuge islands and [City 2026 orthophotography](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer) checked on December 25, 2026. It checks a six-foot buffer, bridges a small pavement polygon seam near the Reid Overpass, and samples both road edges. Clearances use the minimum over a 20-foot window. The car’s steering envelope leaves extra space for the body and tight curves. The bridge ramp, rotary, painted paths, sight lines, lighting, grade, opponents and barriers to movement are approximations for play. Buildings and roads use Walk’s flat presentation, including at grade separations. The recording of each lap uses the crossing time interpolated within a physics step.

## Artwork

* [Street details](STREET-DETAILS.md) cover the passing scenery, spectators, seasonal light and reflections.
* [Mass Ave studies](AVENUE-REFERENCES.md) supply the storefronts, MIT, street materials, station details and architecture. The asphalt and ambient shading adaptations retain [Boston Drive’s MIT license](../viewer/BOSTON-DRIVE-LICENSE).
* The circuit uses the [Memorial Drive study](MEMORIAL.md) for its park, paths, waterfront, trees, architectural finishes, boats and landmarks. It uses the shared flat Walk interface. The other project’s separate vehicle game, ramps and gates are not part of this circuit.
* [West Cambridge](CIRCUIT-WEST.md) documents the return, including the parkway, the Armory, the Sheraton Commander, Cardullo’s and the Saint Paul’s complex. [Brattle Square](CIRCUIT-PLAZA.md) covers the elevator, stairs and finish decisions. Rendered signs, planting, surfaces and selected fallback heights are interpretations. No City records are altered.
* The original four rally cars use curved panels, rotating wheels and brake lights. The engine and tires use in-browser synthesis. Music files ship with the game. This game has no live traffic or telemetry.

## Rebuild

Use the project’s Python and Node environments from the checkout root. The race imports the same waterfront layer as Walk. Its builder uses the versioned municipal site and Memorial Drive building files, so rerun it after rebuilding either input. If the waterfront building request fails, the circuit can still show ordinary city buildings.

```sh
python3 walk/circuit-route.py --check
python3 street_build.py
node viewer/circuit-build.mjs
python3 check_project.py --viewer
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local grid](http://127.0.0.1:8000/circuit.html). Test both directions of the link between Walk and the race. The compiled race is loaded only on the game page. It shares Walk’s local GIS and tile files.
