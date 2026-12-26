# Raised decks across Cambridge

Walk’s illustration adds **708 raised platforms at 656 residential buildings** on 253 named streets in the `cambridge-2026-12-23` snapshot. Switch to **Geometry** to hide the illustrations. This pass leaves the factual model and parcel records unchanged.

Try [153 Magazine St](../../walk.html#F_760873_2955730~roof~row-3745), [65–67 Putnam Ave](../../walk.html#F_760523_2959398~roof~row-5143), [28 Fayerweather St](../../walk.html#F_754110_2963151~roof~row-9109) or [169 Upland Rd](../../walk.html#F_757178_2966218~roof~row-11697). Some decks face side streets or back yards. Orbit the building or use the camera records below.

## Coverage

| CDD neighborhood | Buildings | Raised platforms |
| --- | ---: | ---: |
| Area 2/MIT | 0 | 0 |
| Baldwin | 35 | 38 |
| Cambridge Highlands | 16 | 16 |
| Cambridgeport | 64 | 68 |
| East Cambridge | 15 | 16 |
| Mid-Cambridge | 54 | 57 |
| Neighborhood Nine | 129 | 144 |
| North Cambridge | 146 | 155 |
| Riverside | 30 | 31 |
| Strawberry Hill | 3 | 3 |
| The Port | 10 | 10 |
| Wellington-Harrington | 11 | 12 |
| West Cambridge | 143 | 158 |

Zero means no records met this selection. The study covers principal buildings on parcels classified Residential. It excludes mixed uses, secondary buildings, original pilot sites and individually detailed exceptions. Parcel classifications cannot confirm occupancy.

## Public sources and limits

- [City of Cambridge GIS decks](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_decks) supply the outlines and ELEV_GL, the elevation above local ground. WSP produced the 1 inch to 40 feet basemap from April 12 and 22, 2018 aerial surveys. The City lists April 15, 2020 as the layer revision. The [source manifest](../../walk/porch-sources.json) documents the archived building, deck, stair, porch, wall and fence layers and their checksums. The [City license](https://opendatacommons.org/licenses/pddl/1.0/) applies.
- The [parcel and land use records](../../data/source-dates.csv) supply FY2027 parcel links and the Residential category. [City mesh archives](../../walk/mesh_sources.json) and [model matches](../../walk/tiles/models.csv) cover several observation years. The fit check uses a horizontal projection of the actual rendered triangles for 652 decks and the mapped building footprint for the 56 without a mesh.
- [CDD neighborhood boundaries](https://www.cambridgema.gov/gis/gisdatadictionary/boundary/boundary_cddneighborhoods) supply display labels. The [pinned GeoJSON and metadata](https://github.com/cambridgegis/cambridgegis_data/tree/ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91/Boundary/CDD_Neighborhoods) identify the neighborhood containing over half the building footprint. The archive README lists September 13, 2021 and the City dictionary lists August 11, 2021. The citywide screen is independent of these labels.
- [selection.csv](selection.csv) traces every platform by snapshot, building row, building ID, primary parcel LOC_ID, primary and other linked parcel GlobalIDs, deck source row and part, ring index and elevation. The source archives and joins were checked December 26, 2026. City rows and parts start at one. Walk ring indices start at zero in [the porch match table](../../walk/porch-matches.csv.gz). Ring coordinates are tenths of US survey feet east and north of (761000, 2963000) in EPSG 2249. Heights and drawing coordinates are feet.

The aerial observations predate this snapshot. Current condition, entrances, stair elevations, construction details and appearance remain unverified. Walking surfaces follow the archived polygons and heights. Board joints, ties, supports, balusters and finishes are illustrative. Rail openings follow proximity to mapped stairs or the host shell. No doors, additional floors or access routes were inferred. Illustrated windows may meet a platform.

## Selection

The builder screens all 6,633 parts in the archived deck match table. It finds 6,176 direct assignments. Of these, 4,159 have a recorded elevation of at least 5.2 feet, above the range used by the low landing renderer. The [street review](../../data/building-detail.csv) supplies 2,796 of those on eligible principal residential buildings with a numbered label and at least 85% primary parcel overlap.

A selected polygon covers 26–450 square feet, stands 5.2–36 feet above ground and sits more than two feet below the host peak. At least 95% lies on its primary parcel and at most 0.5 square feet overlap other building footprints. Mapped wall and fence lines must clear the polygon inset by 0.3 feet. A deck must lie within 1.25 feet of the projected shell or footprint, overlap it by at most 8% and have at least four feet of edge close to that shell.

These checks leave 720 candidate polygons. Six have no clear railing segment. Another six intersect an existing illustrated entry. The latter are listed by building and deck source row in [build.py](build.py). Rows 11652 and 11765 retain their independent second landings. The renderer checks building ID, parcel indices and overlaps, original ring and height before drawing. After terrain seating, the renderer uses the full list of ordinary buildings and the block’s east/north center. It draws platforms whose first vertex lies within 250 feet of this center. A deck can belong to the waterfront renderer even when its building is absent from the regular facade batch. The two pickable batches retain the source row for every triangle and instance.

## Rebuild and verify

From the repository root with Python 3.13, the project requirements and Node 24, run the following commands.

```sh
python3 viewer/neighborhoods/build.py
python3 viewer/neighborhoods/build.py --check
node --test viewer/neighborhoods.test.mjs
```

No download is required. The builder verifies the archived municipal shapefiles and generated attachment digests, traces selected shapes and heights back to the original records, checks every linked parcel and writes [selection.csv](selection.csv), [decks.json](decks.json) and [deck-views.json](deck-views.json). The test suite uses these 656 camera positions to check platform visibility. Walk does not load the camera file. Each camera gives east and north feet, distance in feet, yaw in radians clockwise from north, pitch in degrees and target height in feet.

The cached label lookup is [areas.json](areas.json). To verify it from the [archived CDD file](https://raw.githubusercontent.com/cambridgegis/cambridgegis_data/ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91/Boundary/CDD_Neighborhoods/BOUNDARY_CDDNeighborhoods.geojson), run `python3 viewer/neighborhoods/build.py --areas /path/to/BOUNDARY_CDDNeighborhoods.geojson --check`. The script verifies the source checksum before processing. Omit `--check` to regenerate the lookup when reviewing a new selection.

Tests verify level surfaces, floor area, picking, stale matches, alternate waterfront shells and entry conflicts. They trace a ray to the deck from each camera at the designed range and twice that range, with surrounding buildings and terrain. This checks a point on the platform. It cannot establish unobstructed views of every corner or account for every tree, prop or optional layer.
