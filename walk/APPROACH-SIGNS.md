# STOP signs in the illustrated Walk

Checked December 26, 2026. The [drawing data](approach-signs.json) places 297 estimated signs at 242 street pairs. These are selected historical controls with matching pavement evidence. The dates vary, the pole locations are inferred and many approaches are missing. Keep this layer out of routing, traffic replay, accessibility checks and any count of current City signs.

The 297 signs are off by default. In **Walk → Display**, turn on **STOP signs (approximate)** or add `?stops=1` to a Walk URL. Try [Berkshire at Cambridge](../walk.html?light=day&stops=1#crossing=berkshire) or [Antrim at Broadway](../walk.html?light=day&stops=1#crossing=antrim). The **Detailed street surfaces** switch works independently. Geometry and the design and utility overlays always hide these signs.

## What supports a sign

The City of Cambridge [traffic regulations](https://www.cambridgema.gov/transportation/aboutus/trafficregulations) list controlled approaches in [Schedule B, Section 8.2](https://www.cambridgema.gov/~/media/Files/Traffic/trafficregulations/schedules/bschedulejuly2014.pdf). The available table is dated September 15, 2014. Its 608 rows include removals, replacements and duplicate entries. The [index](approach-signs.csv) links each drawing to a page and data row within that page, counting from 1 and excluding the header. It also records the travel direction, the City GIS street names and the one-based shapefile rows for the incoming centerline and painted bar. The PDF is not redistributed.

1. Only use dated STOP entries without a removal date. Skip bicycle-only restrictions, signals and ambiguous wording. Leave out the three YIELD entries. A triangular pavement marking alone could indicate a pedestrian crossing.
2. Match both names at one shared junction in the [City centerlines](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines) revised October 29, 2026. Expand a few abbreviations without fuzzy matching. Reject divided roads, unknown or outbound travel directions and headings more than about 41° from the listed direction. Treat an explicit “Both” as permission to check each incoming arm separately.
3. Require one transverse `PM-STOPLINE` spanning the incoming lane, with its center on mapped pavement 12–60 ft before the junction. The [City markings](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_pavementmarkings) describe April 2018 aerial photography. August 25, 2025 is the layer revision date. The [street manifest](street-sources.json) identifies the pinned geometry and dates. A bar can also belong to a signal, so suppress junctions within 100 ft of a [mapped signal](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_signals). That inventory dates to June 2020 and can miss recent installations.
4. Skip the [River Street study](../examples/river-pleasant/) at Kinnaird, Cottage, Pleasant and William. The City's [2026 River Street construction notice](https://www.cambridgema.gov/departments/publicworks/cityprojects/2022/riverstreetreconstructionproject) for the new traffic pattern lists new signals at Franklin and River and at Franklin and Western. Both older matches are excluded.
5. Look from the bar toward the driver's right. Fit a post about 2 ft into the mapped sidewalk and shift up to 6 ft along the street for clearance. Avoid road and driveway surfaces, [ramps and panels](TACTILE.md), trees, lights, hydrants, utility poles, bins, safety signs and Hampshire Street racks. The [grid catalogue](../grid/sources.csv) and [Hampshire inventory](FURNITURE.md) identify obstacle sources. A 40 ft centerline chord estimates the facing angle. Exact signs, secondary plaques, support count, dimensions and sightlines remain unverified.

The City's [signs guide](https://www.cambridgema.gov/transportation/engineeringplanning/signs) points to the Federal Highway Administration manual. Visual references include the 30-inch R1-1 octagon in [Table 2B-1](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/Chapter2br1.pdf#page=4) and the 7 ft sidewalk clearance in [Section 2A.15](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/Chapter2a.pdf#page=20). They describe typical proportions, without establishing dimensions at an individual corner.

## Spot checks

Each linked City aerial is a 120 ft square in EPSG 2249 from the 2026 imagery service. All three show a transverse bar behind a striped crossing. Tree cover and shadows limit visibility. An overhead image cannot verify a sign legend.

| Approach | Schedule page / row | Marking | Independent check |
| --- | --- | --- | --- |
| [Berkshire northbound at Cambridge](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=766965,2960880,767085,2961000&bboxSR=2249&imageSR=2249&size=600,600&format=png&f=image) | 2 / 11 | 78521 | VHB's [2016 King Open traffic study, p. 13](https://www.cambridgema.gov/~/media/Files/publicworksdepartment/Engineering/cityprojects/kingopenconstruction/kingopencambridgeupperschooltrafficstudy12222016.pdf#page=19) describes the northbound stop. [Figure 1.b.3](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/kingopenconstruction/tsfigures12222016.pdf#page=11) shows the bar at the narrow end of the approach. |
| [Allston southeast at Brookline](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=762260,2955707,762380,2955827&bboxSR=2249&imageSR=2249&size=600,600&format=png&f=image) | 1 / 10 | 79393 | The [2008 City design, sheet 11, lower right](https://www.cambridgema.gov/-/media/files/cdd/transportation/projects/brooklinestreet/brooklinest_current_plan.pdf#page=1) calls out R1-1 at the crossing. Schedule B lists two directions. The GIS one-way field excludes the northwest approach. |
| [Amory northbound at Hampshire](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=764259,2961068,764379,2961188&bboxSR=2249&imageSR=2249&size=600,600&format=png&f=image) | 1 / 20 | 78886 | Row 19 records a removal on June 13, 1974. The replacement entry on row 20 has that installation date. Draw once. |

## Rebuild and inspect

From the repository root with Python 3.13 and the pinned [dependencies](../requirements.txt), check the local index and generated positions offline. Omit `--check` to rebuild the JSON.

```sh
python3 walk/approach_signs.py --check
python3 -m unittest walk.test_approach_signs
```

For a complete check against the original schedule, download the linked PDF outside the checkout and use Poppler's `pdftotext` (tested with 25.09.1). The builder checks its SHA-256 and table layout. Omit `--check` with `--schedule` to regenerate both files. The offline index alone cannot discover additional matches.

```sh
python3 walk/approach_signs.py --schedule /path/to/bschedulejuly2014.pdf --check
```

Each JSON array holds type, east, north, facing angle, marking row, Schedule B page and page row. Coordinates are tenths of US survey feet relative to (761000, 2963000), EPSG 2249. The angle is in radians counterclockwise from east. The sign face points toward approaching drivers.
