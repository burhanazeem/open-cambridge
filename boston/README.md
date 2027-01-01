# Boston across the river

Walk draws Boston and a little of Brookline as a view from Cambridge: from the riverbank, the bridges and the drone. It covers Allston, Boston University, Kenmore Square, the Fenway, Back Bay, Beacon Hill, the West End and downtown. It is scenery beyond the edge of the map. Boston has no streets to walk or drive, records to open or search results. The drone can follow [the illustrated streets](streets.md) onto the surveyed terrain, including the marathon finish and both memorials on Boylston Street. Elsewhere the flight limit stays at 1,500 feet beyond the Cambridge street network. No other page draws it.

It loads the first time a visitor comes within 900 feet of the Charles or takes off with the drone, and adds about 1.1 MiB. The drone fetches about 370 KiB of closer street detail separately. In rain and mist the haze still closes in.

A separate [aerial layer](DISTANCE.md) fills the view beyond this footprint with simplified roof blocks for Roxbury, Dorchester and other Boston neighborhoods. It loads as the drone climbs.

## Files

- `fetch.py FOLDER` downloads the inputs.
- `build.py FOLDER` writes `walk/boston.json.gz` (buildings, ground, shoreline, trees). It needs numpy, scipy and shapely 2.1.
- `streets.py FOLDER` reads that snapshot and writes `walk/boston-ground.webp` and `walk/boston-streets.json.gz`. It also needs Pillow. The [street notes](streets.md) include a rebuild without the laser scan.
- `../viewer/boston.mjs` draws them. `../viewer/boston-landmarks.mjs` holds the landmarks drawn by hand. `../viewer/river-haze.mjs` clears the haze over the river while Boston is showing.

## Measured, and guessed

| Part | Basis |
| --- | --- |
| Building outlines | Mapped roof outlines. Buildings with two outlines keep one |
| Heights and setbacks | 2021 laser scan, simplified to a few flat levels |
| Streets and paths | MassGIS roads fitted to city curb widths, sidewalks, paths and marked crossings. Lane and sidewalk widths are estimates |
| Ground and shoreline | 2021 laser scan every 200 feet, and City shoreline maps |
| Trees | Tall treetops in parks and near the river from the scan. Shapes and colors are generic. Trees touching a building are left out |
| Wall colors and windows | **Guessed** from height and neighborhood. Not a survey of materials |
| Lit windows at night | **Made up** |
| [Generic roof colors](roof-colors.md) | Spring 2025 MassGIS imagery for exposed sections with a consistent color. Unsampled roofs keep the illustrative palette |

## Landmarks drawn by hand

Newell Boathouse, the river bridges and the Museum of Science have their own models. Nothing here is drawn on top of them, and `../viewer/hand-drawn.test.mjs` checks that. A bridge added to `riverCrossings` is protected the same way.

WHOOP's headquarters, the Citgo sign, BU's Center for Computing & Data Sciences, the Prudential Tower, the old John Hancock building and its beacon, the State House, the Custom House roof, Harvard Stadium, Baker Library, [BU Law, Student Village I and six Business School buildings](river-exteriors.md#bu-and-harvard-business-school-river-buildings), the BU West Campus towers, One Western Avenue, DoubleTree Suites and the former Genzyme plant, the Zakim Bridge, the Hatch Shell and [the Esplanade's bridges and docks](esplanade.md). Their details are simplified. Signs are redrawn from scratch and show where things are; they suggest no sponsorship.

Several buildings changed after the laser scan.

- **One Kenmore Square** has eight floors and a curved WHOOP wordmark above the corner of Commonwealth Avenue and Deerfield Street. Its stepped outline comes from the city model.
- **The CITGO sign** has two 60-foot-square faces. Its position above 660 Beacon Street follows the former sign in Boston’s 2011 model and the [reported 2026 move](river-exteriors.md#kenmore-square) of about 120 feet east and 30 feet up.
- **BU's Center for Computing & Data Sciences**: The stepped envelope follows the City's 2019 project model. Its west and south screens follow photographs of the completed building.
- **Winthrop Center**, **South Station Tower** and **Raffles Boston**: plain glass blocks at their published heights.

The [Union Boat Club](union-boathouse.md) boathouse follows the laser scan and two photographs.

The Zakim Bridge follows its mapped road. Its tower and cable sizes are approximate and have not been checked against drawings.

## Sources

| What | Source | Terms |
| --- | --- | --- |
| Building outlines | [MassGIS Building Structures](https://www.mass.gov/info-details/massgis-data-building-structures-2-d). Credit: MassGIS, City of Boston | Public record |
| Roads | [MassGIS-MassDOT Roads](https://www.mass.gov/info-details/massgis-data-massgis-massdot-roads) | Public record |
| Parks, water and shoreline | [Analyze Boston](https://data.boston.gov/) Open Space, Hydrography and 2020 census tracts | Open Data Commons PDDL |
| Heights, ground and trees | USGS 3DEP lidar, Central Eastern Massachusetts 2021 | Public domain |
| Hatch Shell | [Laser scan fit, aerial and photographs](hatch-shell.md) | Listed there |
| Citgo sign's move | [City of Boston](https://www.boston.gov/news/familiar-glow-returns-kenmore-square) and local reporting, November 2026 | Facts only |
| Newer building heights | BU, WHOOP, Boston Planning Department and Skyscraper Center descriptions | Facts only |

The [landmark survey and exterior notes](river-exteriors.md) list the city models, dates, photo credits and limits for individual illustrations. The near-river background still uses the 2021 laser scan.

## High graphics from the river

High keeps the mapped outlines and the original drone clearance index. The illustrations in
`viewer/boston-fronts.mjs` distinguish blue mirror glass, dark glazing, horizontal spandrels,
fins, bronze, brick and stone. The existing daylight colors and sun drive a filtered sky
reflection. The lower reflected skyline, room lights, bay spacing and cladding are estimates.
The Prudential has service bands and 111 Huntington has an open crown above its last setback.
Some wide top floors end in a smaller mechanical enclosure within the recorded peak.
The clock view uses the clear river sightline in High. Rain and mist keep their haze.

### Photographic references

These Wikimedia Commons photos guided the illustration. No photograph pixels ship in the viewer.
Checked December 28, 2026. The older pictures predate some current buildings.

| View | Photographer and date | License | Used to study |
| --- | --- | --- | --- |
| [BU and Back Bay](https://commons.wikimedia.org/wiki/File:BU_and_Back_Bay_skyline,_October_2021.jpg) | Chris Rycroft, October 28, 2021 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | One Dalton's dark glazing and the blue of 200 Clarendon |
| [Sunset from Longfellow Bridge](https://commons.wikimedia.org/wiki/File:Back_Bay_Panorama_-_Sunset.jpg) | Eric Kilby, September 9, 2009 | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | Reflected sunset and the open crown at 111 Huntington |
| [From the Charles](https://commons.wikimedia.org/wiki/File:Back_Bay_skyline_from_Charles_River_%2854592142897%29.jpg) | Ethan Long, camera date uncertain | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | Prudential service bands |
| [Longfellow and downtown](https://commons.wikimedia.org/wiki/File:Aerial_photos_of_Longfellow_Bridge_and_downtown_Boston_skyline.jpg) | CaribDigita, August 28, 2024 per EXIF | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Downtown vertical fins and Beacon Hill below |
| [Panorama from Cambridge](https://commons.wikimedia.org/wiki/File:Boston_skyline_from_Cambridge_March_2016_panorama_2.jpg) | King of Hearts, March 26, 2016 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | West End materials and contrast |
