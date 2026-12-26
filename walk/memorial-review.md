# Memorial Drive building review

On December 25, 2026 the first audit of the illustrated corridor showed 85 building rows with at least 15 feet of difference between the City footprint peak and the highest point on the drawn body. This was a **selection rule**, not a count of incorrect buildings. Some addresses refer to several roofs, wings or very small attachments.

The [original 85 rows](memorial-review.csv) retain both sets of results. Each line carries the City building ID, lot, source row, camera label, capture month, Google Maps link, written observation, drawing decision, earlier and revised height, and the independent evidence. The [full audit](memorial-buildings-audit.py) checks the December 23 snapshot against the original shapefile, parcel links and City models. Its output includes parcel overlaps. [Height methods and limitations](memorial-buildings.md) explain the separate supplemental checks.

## What changed

| Original set | Reviewed | Revised |
| --- | ---: | ---: |
| All flagged records | 85 | 48 |
| Visible from the modeled drive, including slivers | 52 | 32 |
| Visible from either the drive or bike course | 57 | 35 |

The visibility counts overlap. The revisions cover 43 façade or trim changes and five shape changes, some of which also include a new finish. The five roofs belong to 17167 at 325 Main, the attached structures on rows 17024, 17177 and 17174 at MIT, and the pavilion on 16559 at the Hyatt. Changes to the drawing leave the source heights and parcel selection intact. Use **Geometry** in Walk to compare with the original source.

The [30 supplemental height checks](memorial-buildings-supplement.csv) include the other footprint at 325 Main and 29 structures where the original extrusion simply repeated the City value. These corrections bring the total number of drawn peaks differing from the footprint field by 15 feet or more to 115. Those 30 were evaluated separately using City models, aerials and laser returns. They are outside the Street View count.

Seven more finishes belong to the same Peabody Terrace complex as the reviewed wings. The [Harvard site plan](https://www.huhousing.harvard.edu/sites/default/files/2026-09/pt_site_map.pdf) and City address points group the three towers (4993, 15847, 4926), balcony wings (4970, 16941, 15834) and low ranges (16940, 4995, 16939). The [garage](https://harvardplanning.emuseum.com/sites/details/425A/peabody-terrace-garage) is 4948. The low ranges inherit the ribbed treatment seen on 16939. Balcony placement, concrete color and the garage posts are approximations. See the [river elevation](https://media.thecrimson.com/photos/2023/11/30/141756_1367350.jpg) and [balcony study](https://www.acmereporter.com/blog/2018/8/19/life-at-peabody).

## What was visible

Google Maps Street View was opened at all 85 locations. The camera label is the label displayed for the panorama. On a campus or along a divided road it can be different from the parcel address. Some links land on a neighboring panorama. Select **See more dates** where available, particularly for the November 2020 views of Eliot House. The 2026 summer views are covered by renovation sheeting. Two usable angles are contributor panoramas at the Green Building and 30 Brattle. The CSV records alternate readings separately where they helped, along with the initial camera. Google may replace imagery, remove it or choose different imagery for the same link.

| Street image | Rows | Interpretation |
| --- | ---: | --- |
| Front | 43 | The characteristic façade or street wall is legible. The roof may be outside the frame. |
| Partial | 24 | Only some details, older views or the edge of the building could be identified. |
| Blocked | 17 | Foreground structures, trees or intervening walls prevent a reliable reading. |
| Unavailable | 1 | The initial camera opened an unrelated interior. |

Two of the 18 obstructed or unavailable cases changed on independent roof evidence, 17024 and 17174. Their finishes follow the adjoining construction and remain estimates. The other 16 retain the prior illustration. Three small Harvard Kennedy School courtyard features have no reliable classified roof samples. Those remain placeholders. The older Eliot–Kirkland link should be rechecked when work on Eliot House is complete.

The source images were used for inspection only. There are no Street View photos, textures or remote imagery requests in the renderer. All textures are procedural. For the Green Building, [MIT List](https://listart.mit.edu/art-artists/green-building-1962) specifies nine bays across eighteen rows. [MIT Capital Projects](https://capitalprojects.mit.edu/projects/building-54-infrastructure-renewal) documents the subsequent envelope work and radome replacement. The published City solid still determines the silhouette.

## Reading the sightline columns

The drive and bike labels describe the **earlier model**. A separate ray test sampled the two routes at roughly 10 and 20 feet respectively, within 1,860 feet of each building. The camera eye was 5.75 feet above the course. For each building the test sampled 360 points distributed by surface area and up to 48 points near the roof peak. The visibility check accounted for nearer bodies, the MIT architectural study, bridges, fences and tree trunks. It reduced the weight of leaves and distant surfaces. A clear rating means a projected square of roughly six degrees or more, partial means one to six degrees and skim indicates a smaller glimpse. A blocked rating means the sampled rays did not reach that target. The test does not establish current visibility through actual trees or detect every narrow gap.

The [finish assignments](memorial-finishes.json) are keyed by both row and ID in the pinned snapshot. The viewer uses the same materials in both modes, preserves the existing Mass Ave and landmark treatments and uses separate IDs for the hotel and its pavilion. The per-row decisions refer to that shared Memorial Drive drawing. Where another street study owns a building, Walk can show that study instead.
