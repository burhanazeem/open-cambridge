# Shadow study geometry

City of Cambridge, Massachusetts GIS publishes these layers under the [Open Data Commons Public Domain Dedication and License 1.0](https://opendatacommons.org/licenses/pddl/1.0/). Dates in the table identify GIS revisions. The [repository source register](../data/source-dates.csv) and [parcel manifest](../data/sources.json) document the December 23, 2026 snapshot. The additional [open space download](https://gis.cambridgema.gov/download/shp/RECREATION_OpenSpace.shp.zip) was retrieved December 25, 2026. The local archive keeps the five required shapefile members unchanged.

| Source | Revised | What the map uses |
| --- | --- | --- |
| [Building footprints](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_buildings) | 2026-10-28 | 18,235 nonempty rows, including accessory structures and fragments. 250 rows have no usable height. |
| [Assessing parcels](https://www.cambridgema.gov/gis/gisdatadictionary/assessing/fy2027/assessing_parcelsfy2027) | 2026-09-29 | 12,920 polygons or multipolygons with GlobalID and LOC_ID. |
| [CDD land use](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_landusefy2027) | 2026-07-28 | 12,763 primary address labels from the [parcel inventory](../PARCELS.md), matched by GlobalID. 157 blank labels preserve unmatched or ambiguous links. |
| [Open space](https://www.cambridgema.gov/gis/gisdatadictionary/recreation/recreation_openspace) | 2026-06-16 | 276 features. `code` holds FCODE, `join` holds JOIN_ID. The 59 unnamed features use “Open space #” plus JOIN_ID. |
| [Roads](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_roads) | 2025-11-04 | Road surfaces excluding separate traffic islands. |
| [Street centerlines](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines) | 2026-10-29 | 2,643 named segments. Row 2,643 was empty. |
| [Water bodies](https://www.cambridgema.gov/gis/gisdatadictionary/hydro/hydro_waterbodies) | 2021-07-27 | Water and wet areas for orientation. |

## What to verify at a site

Use the building layer checksum with the one-based physical row. Building IDs repeat. The footprint layer extends about 200 feet beyond the city in many places. Near its edge, buildings outside the map can cast unmodeled shadows. TOP_GL is the highest mapped point above local ground. Extruding the footprint to this height can overstate shade from pitched and stepped roofs. Null indicates a missing or nonpositive height. Confirm the survey, grade, roof details, new construction and demolition dates before drawing site conclusions. A parcel boundary alone cannot establish the development site.

An open space polygon may include private land, buildings, roads or facilities. Confirm the portion used by pedestrians and any elevated receiving surface. FCODE 43 identifies rooftop gardens at JOIN_ID 297 and 336. Their ground projection cannot establish exposure on the roof. The GIS layer does not establish access rights, solar panel locations or the full set of sensitive places for a particular project.

## Reproduction

From the repository root, use Python 3.13 with [the pinned dependencies](../requirements.txt).

```sh
python3 shadow/build_data.py
python3 shadow/build_data.py --check
```

The first command generates `city.js` locally. The second rebuilds in memory and compares the exact decoded JSON. The script checks projection and SHA-256 over the concatenated .cpg, .dbf, .prj, .shp and .shx members. The roads checksum identifies the repository's [reduced DBF](../streets.py) with original geometry. The open space checksum is `6804b82f31200340acc2fa905f4ae19912bd514c36fdf62d733509c78c58582c`. The decoded `meta` object contains layer dates, checksums, output counts and the parcel CSV checksum.

`window.SHADOW_PACK` stores base64-encoded gzip JSON. Coordinates are absolute eastings and northings in US survey feet, NAD83 Massachusetts Mainland State Plane (EPSG:2249). Each `polys` array contains polygons. Each polygon starts with an exterior ring followed by its holes. Each ring is a flat sequence of alternating x and y coordinates, implicitly closed. Only the display surfaces for roads and water use the [street compiler](../streets.py) to simplify at 0.5 ft, clip and snap to 0.1 ft. Fill these pieces without outlining tile edges.

Buildings, parcels and open spaces retain all polygon components and holes. The builder rounds to 0.01 ft, increasing precision when necessary to preserve validity. It checks each part's discrete Hausdorff distance against a 0.007072 ft rounding bound. This measures conversion error only. The building pack omits empty row 18,210 and retains row 17,371, which collapsed in the [coarser overview atlas](../buildings.md). There are 18,244 building parts and 52 interior rings.
