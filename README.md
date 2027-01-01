# Open Cambridge

We're recreating Cambridge, Massachusetts, block by block, as it looks today and as it looked in the past. Start with a street you know. Does the corner store have the right windows? Is the bus stop on the right side of the road?

[**Take the 3D tour**](https://burhanazeem.github.io/open-cambridge/tour/) · [**Walk the city**](https://burhanazeem.github.io/open-cambridge/walk.html) · [**Compare Central Square in 1916 and today**](https://burhanazeem.github.io/open-cambridge/journey/central/?split=50) · [**Explore the map**](https://burhanazeem.github.io/open-cambridge/baseline.html)

[Make a postcard of your block](https://burhanazeem.github.io/open-cambridge/postcards/) · [Find a tree on your street](https://burhanazeem.github.io/open-cambridge/trees/) · [See your street on old maps](https://burhanazeem.github.io/open-cambridge/topo/)

The [Cambridge soundtrack](audio/README.md) changes with the ride, weather and era. Use the music note to choose a track, change volume or mute.

Try the [79-stop architecture tour](walk/DISTRICTS.md) in Walk, from Harvard Yard and MIT to neighborhood libraries, schools, shops and recreation centers.

[Walk Mass Ave](walk/MASS-AVE.md) from the Arlington line through Porter, Harvard, Central and MIT to the Harvard Bridge. Other starting points include the [Stata Center](https://burhanazeem.github.io/open-cambridge/walk.html#place=mit) and the [Harvard Square kiosk](https://burhanazeem.github.io/open-cambridge/walk.html#place=harvard). [Choose a turn or add another place](walk/PLACES.md).

[![Open Cambridge citywide atlas](preview.png)](https://burhanazeem.github.io/open-cambridge/Cambridge.html)

[**Every Lot**](lots/) compares the mapped use and dimensions of every FY2027 parcel with selected November 2026 zoning rules. Try [6 Harrington Road](lots/#F_755629_2969907) and its neighbor [8 Harrington Road](lots/#F_755631_2969872). Read the [methods and limits](lots/README.md) before using the results.

[**Housing permits by year**](housing/) shows City projects and net unit changes since 2016, plus a sample of reported floor areas on new-construction permits. [Sources and method](housing/README.md).

[**Change the time in Walk**](walk/SKY.md) to compare sunlight on the same street in summer and winter. Select Time Machine from the sunlight menu.

For a clear view in Walk, choose **Display → Screenshot mode** or press **H** while looking at the street. Drag to frame your shot, then use your device’s screenshot shortcut. Your ride continues. Press **Esc** or choose **Exit screenshot mode** at the bottom right to restore the controls.

[**Play your commute in Walk**](walk/COMMUTE.md). Choose two addresses, a time of day, and walking, biking or driving, then watch the trip at up to 10x speed. It is a simulation, not directions. [Method, checks and limits](walk/COMMUTE.md#what-is-measured-and-what-is-estimated).

[**Study a building’s shadow**](shadow/) on nearby lots and open spaces. Try a hypothetical change beside Market Street Park, compare heights and print a seasonal study. [Methods and limits](shadow/README.md).

[**Explore curb parking estimates**](parking/) by street and block, with three scenarios and comparisons to City counts. [Method, checks and limits](parking/README.md).

[**See how well the buses run**](buses/): speed on every bus street, on-time performance and bunching at every stop, and a scorecard for 26 routes, from five weeks of MBTA bus positions. [Method, checks and limits](buses/README.md).

[**Cambridge on old maps**](topo/) lines up eleven maps from 1854 to 1978 with today’s streets. Pick a building to see it on every date, or see where the Charles used to be. [Dates, method and limits](topo/README.md). The oldest is [H. F. Walling's map of 1854](https://burhanazeem.github.io/open-cambridge/topo/#date=1854), with houses and owners' names. [Source and fit](topo/OTHER-MAPS.md#walling-1854). The most detailed is the [Sanborn atlas of 1900](https://burhanazeem.github.io/open-cambridge/topo/#date=1900-sanborn), with the outline, material and height of each building. [Source and fit](topo/OTHER-MAPS.md#sanborn-1900).

## Help get a block right

- **Know a door, window or roof?** [Draw your block](https://burhanazeem.github.io/open-cambridge/buildings/) shows existing drawings and a few checks to try. Pick one wall and [compare notes](https://github.com/burhanazeem/open-cambridge/issues/173).
- **Spotted a mistake?** [Point it out](https://github.com/burhanazeem/open-cambridge/issues/new?template=evidence.md). A place, a date and a source or [photo you took](evidence/README.md) can be enough. No coding required.
- **Want a first task?** [Pick a small one](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+label%3Astarter) or [check a building](https://burhanazeem.github.io/open-cambridge/verify/).
- **Starting something?** [See who's working on what](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+-label%3Aparcel-review+sort%3Aupdated-desc) and [post your plan](https://github.com/burhanazeem/open-cambridge/issues/new?template=working-on.md). Start right away. Nobody owns a block.
- **Looking for collaborators?** [Join Discord](https://discord.gg/WgdGwAdEnG), [discuss an idea](https://github.com/burhanazeem/open-cambridge/discussions) or [propose a project](https://github.com/burhanazeem/open-cambridge/issues/new?template=proposal-for-project.md).

Buildings, storefronts and street geometry come first. Historic Harvard, the T, bus routes, traffic signals and zoning each need their own dated evidence. Every factual change should let another person check the original source. We keep measurements, interpretations and illustrative details separate.

[How to contribute](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Evidence library](evidence/README.md) · [Build an app](BUILD.md) · [Coding agent guide](AGENTS.md)

## Explore the data

The [December 27 evidence review](docs/audit/) maps confidence in sewer and drain depths. Check [a conflicting pipe size](grid/#5,6~mains~depth~wet_gravity-1534), compare [two River Street elevations](grid/#1,6~mains~wet_manholes-821) or review the [dated checks for streets, transit, utilities and previously studied buildings](docs/audit/README.md).

The [street atlas](grid/) divides Cambridge into 256 m cells. Search a street, inspect the records in its cell and open Walk at street level, in X-ray or below ground. Open [Broadway’s underground routes](grid/#4,4~routes) to inspect historical electric, gas and telecom drawings. Try [overhead wires on Grozier Road](grid/#-10,-1~wires) or [Verizon conduit on Vassar Street](grid/#4,8~routes~ducts). The [coverage and methods](grid/README.md) describe where the City has mapped pipes, where it has only indexed plans and how depth estimates work.

This independent volunteer project uses a December 23, 2026 snapshot with 12,920 parcel polygons and 18,234 footprint features. Individual layers have different [source dates](BASELINE.md). An older model can show a building that has since changed.

[Take the full tour](TOUR.md) · [Download parcel data](data/cambridge-parcels-fy2027.csv) · [Layer catalog](layers/catalog.json) · [Try a sample block](https://burhanazeem.github.io/open-cambridge/examples/berkshire/) · [Parcel pilot](START.md)

[Replay traffic at 19 Cambridge intersections](https://burhanazeem.github.io/open-cambridge/central-traffic.html) using a day of City counts. Each 15-minute interval preserves the recorded mix and directions. [See the sources and simulation limits](docs/traffic-counts.md).

[See typical traffic by time of day](https://burhanazeem.github.io/open-cambridge/traffic/) across Cambridge. Follow a simulated car until it parks or leaves the map, and explore simulated crashes based on historical rates. [What is measured and what is estimated](traffic/README.md).

[Walk along the Charles](https://burhanazeem.github.io/open-cambridge/walk.html?light=morning#point=-1613,-3439) to see simulated crews row from each boathouse and MIT's dinghies sail, on water that follows typical or live wind and flow. [Sources and limits](river/README.md).

## Try it locally

Run these commands in a fresh checkout with Python 3.13. The example and the checks use only the standard library. No accounts or package installation required.

```sh
python3 check_project.py
python3 -m layers.records --row 6156
python3 -m http.server 8000 --bind 127.0.0.1
```

[Open the local block](http://127.0.0.1:8000/examples/berkshire/) or [explore the local site](http://127.0.0.1:8000/). Stop the server with Ctrl+C. The block runs locally. Some map layers on the larger site use external services.

## Rebuild the snapshot

<details>
<summary>Build commands and viewer notes</summary>

To regenerate the main atlas and walk, use the following sequence. It writes generated files, including the intermediate atlas.b64 and buildings.json that a fresh checkout lacks. Run in an unpacked copy. The contributor checks use Python 3.13 and Node 24. Python and npm package installation require internet access. The finished atlas works offline.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci --prefix viewer --ignore-scripts
python3 build.py
python3 buildings.py
python3 atlas.py
python3 check_streets.py
python3 walk/check_meshes.py
python3 envelopes.py
python3 street_build.py
python3 walk/check_facades.py
python3 walk/check_porches.py
python3 buildings/build.py
python3 check_project.py --viewer
```

Run `python3 atlas.py --ui-only` after changing the viewer if the intermediate atlas and pilot files exist. The 20 task files in this snapshot were downloaded from the viewer. Refresh those files explicitly if the underlying data or prompts change. Several counts and example locations in the viewer refer to this specific release.

The viewer checks also cover [postcards](postcards/) and [street trees](trees/). With Chrome, Playwright Core and a local server, run `node home/check-detours.cjs http://127.0.0.1:8000/` for desktop and touch checks. Set `BROWSER=webkit` to use Playwright WebKit. To refresh the two homepage illustrations, run `node home/detours.cjs http://127.0.0.1:8000/` with cwebp installed.

To run the street viewer locally, serve the project root with `python3 -m http.server 8000 --bind 127.0.0.1` and open [walk.html](http://127.0.0.1:8000/walk.html). It requires HTTP, WebGL 2 and support for gzip via DecompressionStream. The atlas HTML remains self-contained, including its traffic picker. When opened from a local file, Street view, Rooftops and the picker's playback and map links use the public site.

To rebuild the street viewer after editing its code, run `node viewer/walk-build.mjs`. It needs only the files in this repository. [viewer/walk-packs.mjs](viewer/walk-packs.mjs) lists the parts of Walk that load when a visitor first needs them, such as the illustrated drawings, trains and the underground view.

After changing its data, or a worker script, run `python3 street_build.py`. [PERMITS.md](PERMITS.md) covers building permits and planned buildings. The command combines the generated atlas with the included model registry and exterior hints, then bundles the browser code. [Zoning envelopes](ZONING.md) have their own source refresh. Separate [street](STREETS.md) and [3D](walk/MESHES.md) instructions cover source refreshes. The demo study in [pilot.js](viewer/pilot.js) is a curated input. Its 123 detailed models and remaining simplified forms can differ from the city mesh layer. Walk draws 77 background sites from their City models instead of the simplified forms. Four pilot outlines omit interior rings. Only the source layers enter parcel calculations.

Walk’s illustrated view adds [residential roofs and windows](viewer/residential.md), [raised decks](viewer/neighborhoods/README.md) and [commercial façades and rooftop equipment](viewer/commercial.md). Switch to Geometry at the same camera to inspect the source model. The [coverage report](COVERAGE.md) explains the selection and counts.

</details>

## How the drawing works

Calculations use the full original geometries in EPSG 2249. The overview atlas draws simplified flat-topped masses from the footprint and positive TOP_GL values, all on one ground plane. Heights are absent on 250 features. They appear flat. The map uses a local origin of 761000, 2963000 US survey feet and rounds coordinates to tenths of a foot for rendering. Shading is illustrative. Neither shadow positions nor flat roofs should be used for measurement. Square labels and street labels are navigation aids.

## Sources and reuse

The street trees use [MapSynth](https://github.com/xirtus/Matsynth) for bark detail generated offline. The [material guide](walk/MATERIALS.md) explains where it helps, how to reproduce the pattern and how to compare a new finish in the browser.

See [parcel metadata](PARCELS.md) and [building metadata](buildings.md). Additional Cambridge GIS layers include [street centerlines](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines) dated October 29, 2026, and [water bodies](https://www.cambridgema.gov/gis/gisdatadictionary/hydro/hydro_waterbodies) dated July 27, 2021. The viewer uses street label points on named lines over 75 feet long and excludes wetland polygons from open water. The build omits an empty centerline. The seven original atlas layers carry the [Open Data Commons PDDL 1.0](https://opendatacommons.org/licenses/pddl/1.0/). This is an independent analysis. No City endorsement is implied. No owner data is necessary to use the atlas.

The [MIT license](LICENSE) applies to original project code. The walking character’s [running motion](viewer/walker-gait.mjs) uses averages of joint angles from Fukuchi, Fukuchi and Duarte’s [public data set of running biomechanics](https://doi.org/10.6084/m9.figshare.4543435), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [seven camera studies](tour/) include a Central Square scene with [separate photo and render credits](tour/photos/README.md) and [CC0 vehicle models](tour/traffic/README.md). The bundled Earcut library carries the [ISC license](viewer/EARCUT-LICENSE). Three.js uses the [MIT license](viewer/THREE-LICENSE), as does [MiniSearch](viewer/MINISEARCH-LICENSE). The street navigation, facade texture, window, cornice and storefront modules were developed with Claude Duet. Source data retain their own terms. The [City of Cambridge GIS 3D collection](https://www.cambridgema.gov/gis/3d/3ddata) includes work by CyberCity 3D and Harvard Planning. See the [individual model credits](walk/tiles/models.csv) and [reuse notes](walk/MESHES.md). Central Square’s [storefronts and road surface](walk/cyvl-build/README.md) in Walk are drawings measured from street photos and laser scans by [OpenStreet3D](https://openstreet3d.org/cities/ma/cambridge/), built by Cyvl and contributors, licensed [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Those drawings keep the same terms, so they can’t be used commercially. Check reuse rights separately before adding photos, survey scans or detailed 3D assets.
