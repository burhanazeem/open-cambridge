# Cambridge in 2026

[Open the parcel map](https://burhanazeem.github.io/open-cambridge/baseline.html) · [Check model ages](https://burhanazeem.github.io/open-cambridge/baseline.html#place=city&dates=1&air=0) · [Compare Kendall Square with 1916](https://burhanazeem.github.io/open-cambridge/baseline.html#place=kendall&year=1916)

Start with the lots. The **December 23, 2026** release combines the City’s FY2027 assessing map, land use records, October footprint layer and a city image service labeled 2026. The year on a map service, the revision date of a dataset, a construction year and the date of a 3D model mean different things. A 2026 map can still contain geometry derived from a 2010 photograph.

## Building sources

[Open the citywide evidence map](https://burhanazeem.github.io/open-cambridge/baseline.html#evidence=1&place=city&air=0&lots=0). Select a marker to zoom to its footprint, read the evidence and open the original source. **Next** visits each documented building in footprint row order. **All** returns to the city. Use **Check this building** to get a research prompt for the selected row, including footprints without a marker.

Dots represent FY2027 assessor profiles. The roll year identifies the assessment cycle. Squares show dated events, including permits and proposals with their status. Diamonds mark exterior observations. A marker is a navigation aid inside the building outline. It gives no door location. The evidence applies only to the details described in the note.

## What changed here?

[Explore dated changes on the map](https://burhanazeem.github.io/open-cambridge/baseline.html#lot=F_767676_2958560&row=17973&dates=1). Choose **Next** in the sidebar to visit the other buildings. Compare the dates of a conversion, completion or move with the dates of the building and its 3D model. A company moving into a building only establishes occupancy by that point. A new floor plan may leave the roof unchanged.

[Download the observations](data/site-history.json). Each entry includes the observation type and date, a public source, the review date and a limitation. To add a site, confirm its address, source row, building ID and primary lot in the current snapshot, then check the original evidence and add one record. The map checks all four keys before displaying a note. These observations stay separate from the geometry and date-conflict calculation.

## Five places to inspect

| Place | What to look for |
| --- | --- |
| [Main Street in Kendall Square](https://burhanazeem.github.io/open-cambridge/baseline.html#place=kendall&year=1916) | Drag the divider past the labels for the Broadway foundry and the printing company on the old map. Follow Main Street and compare the size of the blocks. |
| [Massachusetts Avenue in Central Square](https://burhanazeem.github.io/open-cambridge/baseline.html#place=central&year=1947) | Compare the street edges, open lots and parked vehicles. Select 1916 for a drawn record of the street and track layout. |
| [Harvard Square](https://burhanazeem.github.io/open-cambridge/baseline.html#place=harvard&year=1916) | Follow historic Brattle Street toward the square. The modern lots appear only on the right. |
| [165 Main Street](https://burhanazeem.github.io/open-cambridge/baseline.html#lot=F_768934_2957450&row=17471&dates=1) | The 2020 model has about 94% footprint overlap. [MIT reports 2022 completion](https://capitalprojects.mit.edu/projects/165-main-street-kendall-square). A close match can still predate the finished tower. |
| [105 Brattle Street](https://burhanazeem.github.io/open-cambridge/walk.html#F_757123_2962624~roof) | Compare Illustrated and Geometry. The [National Park Service](https://www.nps.gov/long/planyourvisit/park-brochure.htm) describes the colors, pilasters, windows, shutters and door. The trim dimensions and color values are estimates. |

Search by address or map–lot. Select a lot to see two area measures and open the 3D atlas or street view. Zoom in for boundaries. Buildings on a shared site can have different source dates. Click the individual building. **3D model dates** colors the current mapped footprints by their matched 3D source. The inspection button cycles through records where a later year needs review. **City imagery** switches the right side to a lightweight local drawing. The address bar preserves the view for sharing.

## What the dates mean

| Layer | Date basis | Role |
| --- | --- | --- |
| [FY2027 assessment polygons](PARCELS.md) | September 29, 2026 revision | 12,920 polygons including rights of way and water. Each can be part of a larger zoning lot. |
| [FY2027 land use](PARCELS.md) | July 28, 2026 revision | Separately linked area, address, use and number of units. A missing link stays unknown. |
| [Building footprints](buildings.md) | October 28, 2026 revision | 18,234 displayed features, including accessory structures and fringe coverage outside Cambridge. |
| [Matched models](walk/tiles/models.csv) | Individual source dates from 2010 to 2023 | 13,567 matches. Of those, 11,706 have 2010 source dates. The other 4,667 footprint features have no matched model. |
| [Roads, sidewalks and trees](STREETS.md) | Separate revisions by layer | Road surfaces, walkways, markings and mapped tree points. The road graph is a visual guide. |
| [Central Square transit](https://burhanazeem.github.io/open-cambridge/baseline.html#transit=1&air=0&lots=0) | April 2018 aerial photography and November 2025 rail edition | The City mapped six subway entrance structures and six bus shelters along Mass Ave. Select a symbol to see its footprint and height above local ground. MassGIS provides the approximate underground alignment. [See dates and limits](layers/README.md#central-square-at-street-level). |
| [Hampshire fixtures](walk/FURNITURE.md) | 2020–26 revisions | A small corridor extract. The absence of a record elsewhere tells us nothing about the presence of the object. |
| [Exterior records](walk/FACADES.md) and [mapped porches and stairs](walk/PORCHES.md) | Fiscal year and layer revisions | Building-specific evidence and spatial matches inform illustrations. [Coverage](COVERAGE.md) reports generated detail separately. |

The [source register](data/source-dates.csv) lists the individual layers and date conventions. [All feature dates](data/building-dates.csv) link the footprint row to the primary assessing parcel, 3D source, dates and review flags. The [short review list](data/date-review.csv) contains the 12 detected date conflicts in this release. Eleven come from the reported year built and one from a dated project completion. Missing or approximate dates can hide other conflicts. The count is a lower bound on records requiring investigation.

The [independent building notes](data/exterior-observations.json) identify sources for individual landmarks. Dates marked “checked” record when the reference was reviewed. The cited feature may describe a historic condition. The [City’s address points](https://www.cambridgema.gov/gis/gisdatadictionary/address/address_addresspoints) help distinguish 101 Brattle from the parcel labeled 99 Brattle and 44 Bow from its Mount Auburn Street parcel. A note does not imply that every feature has been modeled.

## Historical comparison

The [1916 survey atlas](https://www.cambridgema.gov/gis/gisdatadictionary/images/historical_cambridge_maps/bromley1916) was published by G. W. Bromley & Co. Cambridge credits the Harvard Map Collection for the scans and georeferencing in 2007, and Softility for the 2018 mosaic. The date on the map is the publication year. It cannot establish a 1915 parking supply. The 1947 and later views show particular moments. Parked vehicles, traffic and shadows change within a day. Estimating parking supply requires dated curb regulations, usable curb lengths, driveways and restrictions.

Earlier images and the [2026 layer](https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer) load on demand directly from [Cambridge GIS](https://gisserver.cambridgema.gov/arcgis/rest/services/Images). The repository does not redistribute those images. Service names identify years. Exact flight times and mosaic composition have not been established. The server receives a bounding box, output resolution and layer selection. A map request can reveal the area on screen. Searches use local records. If a service fails the viewer identifies the missing layer. The right side can still show saved vector data.

Coordinates use EPSG 2249, Massachusetts Mainland in US survey feet. The map uses a local origin of 761000 east and 2963000 north. Both image requests use the same bounding box and pixel dimensions. No manual warping is applied. Paper-map distortion, terrain, roof displacement and subsequent street work can all produce offsets. Do not move a current lot line to match an older scan.

## Reconcile a change

1. Save the snapshot date, stable source identifiers, source link and file fingerprint when available. Keep the original geometry. A building row is unique within this edition only. Some building IDs repeat. Use the parcel GlobalID, location ID and overlap crosswalk to check identity.
2. Record the kind of evidence. A permit records authorization. Completion records the project milestone. A photograph records a visible condition. A dataset revision concerns the layer. Leave unknown dates empty.
3. Check shape overlap, height differences, multi-lot buildings and date conflicts independently. Keep the old model until a better dated geometry is supported. Include predecessor and successor IDs when a lot splits or merges. Mark unresolved matches for human review.
4. Keep a proposal in a separate scenario with its own assumptions. Preserve dated baseline records and publish any new snapshot alongside its source manifest. Keep individual illustrations separate from measured heights, zoning calculations and land areas.

Use the repository [rebuild instructions](README.md) first. Run the following commands after changing the sources.

```sh
python3 street_build.py
python3 baseline.py
python3 baseline.py --check
node viewer/coverage.cjs
node viewer/coverage.cjs --check
```

Future work can attach ordinance versions to parcels, fiscal-year valuation and levy assumptions to assessment records, and measured turn restrictions and signal plans to a directed network. These are separate analyses. The [intersection study](walk/STREETS-PILOT.md) gives a small example. A game or other reuse should draw from a versioned export with appropriate attribution and permission for every included asset.
