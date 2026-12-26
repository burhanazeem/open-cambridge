# Cambridge at street level

The street surfaces and navigation use 11 public datasets from the City of Cambridge, Massachusetts. Each City layer carries the [Public Domain Dedication and License 1.0](https://opendatacommons.org/licenses/pddl/1-0/). Map positions come from City data. The display adds simplified forms, materials and colors. The City has not reviewed this rendering. See [the building model notes](walk/MESHES.md) for the separate sources and terms covering roofs and exteriors.

## Read the scene

- **Street names and connections** come from [centerlines](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines). There are 2,643 named paths and 1,874 distinct endpoints shared across the network. One row lacked geometry, one lacked a street name and a two-part feature produced two paths. Only endpoints that coincide at display precision connect. The graph omits traffic rules and access restrictions. Use it for viewing, never for routing.
- **Surfaces** use [roads and traffic islands](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_roads), [curbs](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_curbs), [sidewalks](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_sidewalks), [parking lots](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_parkinglots), [driveways](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_driveways) and [public footpaths](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_publicfootpaths). Of the named path midpoints, 2,483 intersect the modeled road surface. Other midpoints can fall on medians, driveways or nearby land. The layers have different revision dates.
- **Paint** comes from selected [pavement markings](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_pavementmarkings). Closed shapes represent painted areas where practical. Open lines use estimated widths. The base snapshot omits fine text, short bike symbols and off-street stall lines. The [Detailed street surfaces](walk/SURFACE-DETAILS.md) option in Walk restores eligible bicycle and lettering strokes, uses mapped sidewalk materials and adds illustrated ramps. Paint color and wear are estimates.
- **[STOP signs](walk/APPROACH-SIGNS.md)** are off by default. Enable **Walk → Display → STOP signs (approximate)** or add `?stops=1` to a Walk URL. The 297 estimated signs are independent of **Detailed street surfaces** and stay hidden in Geometry and the design and utility overlays. [Berkshire at Cambridge](walk.html?light=day&stops=1#crossing=berkshire) shows how the sign faces approaching traffic.
- **Trees and lights** use 31,432 [inventoried trees](https://www.cambridgema.gov/gis/gisdatadictionary/environmental/environmental_streettrees) and 6,117 [street light locations](https://www.cambridgema.gov/gis/gisdatadictionary/infra/infra_streetlights). Only sites marked `Tree` are included. Diameter gives trunk size in inches at breast height. Zero means no usable diameter. Tree crowns, fixture dimensions, curb heights and arm orientations are visual estimates.
- **Terrain** in the walk follows [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) bare earth from lidar flown March 20 to April 24, 2021, in NAVD88 feet. The source was checked December 25, 2026. A point every 125 ft carries the average of the ground around it, so short banks, retaining walls and construction pits are smoothed. Each building keeps level floors at the elevation of its street front, with an illustrated foundation down to the lowest ground beside it. Turn off **Terrain elevation** under **Display**, or add `?terrain=0`, for a level street. The other views stay flat. Water follows the [water bodies layer](https://www.cambridgema.gov/gis/gisdatadictionary/hydro/hydro_waterbodies), excluding wetland polygons. The grass texture fills the space outside roads and water. It does not measure vegetation. Overpasses, underpasses and retaining walls may look incorrect.

## Rebuild and check

Run the root-level scripts from the project directory with the Python packages pinned in [requirements.txt](requirements.txt). The bundled [source archives](sources/) are enough for an offline rebuild. To check the existing [walk data](walk/streets.json.gz) against its [source manifest](walk/street-sources.json), run the following command.

```sh
python3 check_streets.py
```

To reproduce the street geometry without changing the bundled viewer, build into a separate directory. The second command checks the rebuilt geometry and compares the decoded JSON checksum with the shipped snapshot.

```sh
scratch=$(mktemp -d)
python3 streets.py --out "$scratch"
python3 check_streets.py "$scratch" --reference walk/street-sources.json
```

Running `python3 streets.py` without flags reads `sources/` and replaces `walk/streets.json.gz` and `walk/street-sources.json`. The validator checks geometry, counts, checksum and matching endpoints. It reports how many street midpoints fall on road polygons. Passing these checks does not establish that a road is open, safe or accessible.

## Source archives

The manifest gives each layer’s City revision date, download link, record count, processing notes and SHA-256 checksums. The builder verifies the five uncompressed shapefile components, allowing either the full or reduced version of each pinned input. The nine reduced archives preserve geometry and retain only selected attributes, such as tree site type and trunk diameter. The project uses its existing centerline and water snapshots unchanged.

`make_cache.py` is an optional packaging tool. It reads full or reduced inputs from `sources/` and stages nine reduced ZIP files under `slim/` by default. Use this command to check and reduce a separate local collection of full inputs without touching the bundled archives.

```sh
python3 make_cache.py --sources /path/to/city-archives --out "$scratch/reduced"
```

To fetch missing files explicitly, pass `--fetch` to `streets.py` and point `--sources` at a separate working directory. City downloads can include unrelated record attributes. Keep full downloads out of the release. If a City file has changed, the script stops before accepting it. Use the archived inputs for this snapshot.

## Geometry format

The gzipped JSON uses alternating east and north integers in tenths of a US survey foot relative to (761000, 2963000) in EPSG 2249. The scene places east along X, up along Y and south along Z.

| Array | Record |
| --- | --- |
| `paths` | Street name, flat coordinates, City road class, local start and end IDs |
| `roads`, `islands`, `walks`, `parking`, `drives`, `footpaths`, `markings`, `lawns` | Exterior ring followed by zero or more holes, each a flat list without a repeated closing point |
| `curbs` | Flat line coordinates |
| `trees` | East, north, trunk diameter in inches |
| `lights` | East and north |

The builder cuts the ground and pavement into pieces up to 500 feet on each axis to limit triangulation work. Paint strokes can be longer. Visible curbs follow the separate line data. The renderer builds five shared geometry batches around the viewpoint. Texture coordinates stay fixed when the camera moves.
