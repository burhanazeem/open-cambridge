# Lessons for agents modeling cities

*Open Cambridge retrospective · December 25–31, 2026 · Cambridge, Massachusetts*

Look up Cambridge building ID `129-7` in the City's footprint data and you get two buildings on different streets. Each straddles two lots. A lookup that takes the first hit can put a perfectly drawn house on the wrong street.

Try it from the repository root.

```sh
python3 -m layers.records --building-id 129-7
```

| Footprint in `cambridge-2026-12-23` | Share of footprint on each assessment parcel | City 3D source |
| --- | --- | --- |
| 18197 | 86 Avon Hill St · 53.8% and 88 Avon Hill St · 46.2% | April 2010 |
| 18198 | 19 Hillside Ave · 51.9% and 17 Hillside Ave · 48.1% | No accepted match |

On December 31, [#723](https://github.com/burhanazeem/open-cambridge/pull/723) fixed this exact ambiguity in the photo and sketch tools. Three reused IDs affected six footprints. The fix used the footprint row within the snapshot and checked the lot before attaching an address.

**Give every model a way back to the observation that justifies it.** A roof, shop name, parcel edge and bus arrival can all have different dates and different levels of support. Keep those distinctions through the final click in the viewer. For a new city, spend the first day on identity, dates and a working comparison view. In this snapshot, accepting only buildings linked to exactly one lot would throw away 3,149 usable City meshes before anyone looked at a roof.

[Start a city](#the-first-block) · [Choose sources](#which-sources-earned-their-keep) · [Fit buildings](#from-a-footprint-to-a-front-door) · [Model movement](#from-a-street-to-a-trip) · [Test claims](#what-the-map-can-support) · [Coordinate agents](#how-to-scale-the-work) · [Reproduce the numbers](#reproduce-the-counts)

## The first block

Start with one ordinary block that includes a difficult corner. A shared lot, a rear house, a sloping road and a crossing will teach you more about your data than a freestanding landmark. Keep a different block out of development so you can tell whether your rules travel.

| Pass | What the next person should receive | When to stop or narrow the claim |
| --- | --- | --- |
| Define the product | A boundary, target date, intended view and question. Can someone recognize the street, inspect a record or compare a proposal? | If the question changes, revisit the required precision. A skyline can tolerate a guessed entrance. A walking route cannot. |
| Inventory the sources | Start with the [source register](../data/source-dates.csv). Add publisher, rights, units, extent, page or feature, capture interval and retrieval time wherever missing. Save a checksum. | If reuse terms are unclear, keep a citation and withhold the asset. If dates conflict, retain both. |
| Align the layers | An untouched snapshot, a transform in both directions and a map of offsets at known corners, high points and tile edges. | A uniform offset suggests a reference frame problem. A hill-dependent one suggests a height or projection problem. Resolve these before nudging individual buildings. |
| Join records | A table of every candidate link with source keys, overlap, reason for selection and runner-up. Count missing and ambiguous matches. | Keep unmatched objects visible in their own layer. Queue ambiguous links with the question that would resolve them. |
| Build and compare | A plain reference scene, an optional detailed scene and repeatable views from above, from the pavement and across a block boundary. | Save useful partial work. Keep the earlier drawing active if the new one hides a door or breaks a neighbor. |
| Try the second block | The same builder, frozen rules, a record of failures by type and an independent review of the evidence. | When you change a rule after seeing a failure, add a regression test and choose a fresh holdout. |

Here is a first assignment to give an agent.

> Pick one intersection and the buildings facing it. Return a source list, the original outlines with stable keys, a table of every proposed match, and one view from each approach. Mark what you measured, what you inferred and what remains unknown. Show one rejected match and explain what evidence would change your decision. Leave the source files untouched.

### When local data runs thin

Check the regional mapping agency first. Start a flat map with a boundary and either building outlines or a street network. Index the names and IDs you have. For a skyline, keep assumed heights in a separate display layer. For a street-level study, look next for dated views of the actual block. A parcel layer can wait.

Outside Massachusetts, these are candidates to test on the pilot block. Cambridge's results below do not establish their quality in another city.

- Compare [Overture Buildings](https://docs.overturemaps.org/guides/buildings/) with [OpenStreetMap](https://www.openstreetmap.org/copyright) and a dated local sample. Check for joined row houses, missing sheds and duplicated footprints. Overture incorporates OpenStreetMap, so agreement may come from shared inputs. Check [attribution and license terms](https://docs.overturemaps.org/attribution/) before combining or redistributing data.
- For distant relief, [Copernicus GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) offers global 30 m coverage. It records the surface, including vegetation and buildings. Using it as bare ground can put a second building on top of the first. Seek local elevations for streets and doorways.
- For transit, look for the operator's dated [GTFS files](https://gtfs.org/documentation/schedule/reference/). If all you have is a schematic, model station order and transfers. Leave track geometry and travel times open.

**What transferred beyond Cambridge?** [Somerville and neighboring areas](../neighbors/README.md) reuse MassGIS roof outlines, roads, water and federal lidar. The builder removes overlaps with existing coverage and estimates widths and finishes. [Boston](../boston/README.md) adds curbs, paths, individual landmarks and stepped roofs. Both are scenery. Walking, driving and record search stop at the supported network. The drone can still show the surrounding landscape. At the [regional scale](../region/README.md), a USGS elevation mosaic, ESA WorldCover and Census TIGER/Line water and roads are enough to carry the horizon. Choose the simplest source that answers the question at the viewing distance.

## Which sources earned their keep

### Land, buildings and addresses

Municipal GIS was the best starting point for outlines. The [Cambridge footprint layer](../buildings.md) includes a 200 ft fringe, outbuildings and even overhead walkways. Of 18,234 exported features, 14,206 carry the `BLDG` code. Keep the original type, polygon holes and multipart features. Define the boundary and eligible types before quoting a building count.

We counted the links in the [parcel crosswalk](../data/building-parcel-overlaps.csv) against the [building table](../data/building-dates.csv). Here is what an agent would lose by requiring a single lot before looking for geometry.

| Recorded parcel overlaps per `BLDG` footprint | Footprints | With an accepted City mesh |
| --- | ---: | ---: |
| None | 838 | 130 |
| One | 10,093 | 9,599 |
| More than one | 3,275 | 3,019 |
| **Total** | **14,206** | **12,748** |

Requiring *any* match discards 130 usable meshes. Requiring *exactly one* discards 3,149. Some extra intersections are tiny. Just 722 of the 3,275 have a second parcel covering at least 10% of the footprint. That cutoff is an example for ordering reviews. Retain the smaller intersections too.

- **For geometry**, key the footprint by snapshot and one-based source row. Freeze the export first. For a paginated feed, assign snapshot keys after deduplication. Keep the native ID as a cross-check. On refresh, match old to new polygons and explicitly record splits, merges and unexplained moves.
- **For land**, use a stable parcel key such as Cambridge's assessing GlobalID. The [FY2027 land-use join](../PARCELS.md) found unique map–lot links for 12,763 of 12,920 polygons, with 151 unmatched and six ambiguous. Seven unique links had less than 95% polygon intersection over union. Compare shapes even when strings agree.
- **For search**, index [municipal address points](../addresses/README.md) as well as parcel labels. The address list gives City Hall as 795 Mass Ave and the parcel label says 815. Preserve both with their sources. A point used to find a property can still be a poor place to put a door.

### Getting complete, aligned inputs

Download the publisher's archive and data dictionary together when possible. For a capped ArcGIS service, [Boston's importer](../boston/fetch.py) shows two patterns. Tile the request, follow `exceededTransferLimit` and deduplicate IDs across cells. Where supported, request the IDs first, fetch bounded batches and split a batch again if the server truncates it. The importer checks the count. For a new implementation, also compare the returned IDs with the requested set. Reject a short extract before it can look like an empty neighborhood.

Pick one projected working coordinate system. Cambridge uses Massachusetts Mainland, EPSG 2249, in US survey feet. The [viewer origin](../layers/README.md) is 761000 east, 2963000 north. Subtract it once. Round only at export. Track the vertical datum separately. The [terrain builder](../layers/terrain.py) converts USGS meters to survey feet using 3937/1200. A roof elevation above NAVD88 and a peak above local grade need a common ground reference before comparison. Test a round trip from a known source point through the viewer and back.

### Heights, trees and surfaces

The spring 2021 [USGS 3DEP point cloud](../walk/roof-levels/README.md) did several jobs because the builders selected different returns for each one. Check the local survey's classification and density before reusing these choices.

| Question | Evidence and method | Failure to look for |
| --- | --- | --- |
| Where is ground? | Use class 2 ground or a bare-earth elevation model. Keep the measurement grid separate from the smoothed display surface. | A bridge deck disappears from a good bare-earth model. Buildings on a slope can float if every entrance uses the footprint center's elevation. |
| Where is the roadway over water? | On two [Charles crossings](audit/bridges.md), sample class 17 deck points every 25 ft, take a median in each square and fit alternate stations. | The remaining 56 deck midpoints test interpolation. They say little about clearance above today's water. |
| Which tree is that? | Start with [inventory points and diameters](../tree-models/README.md). Match crowns to trunks and compare the flight with planting dates. Fall back to a local diameter curve or mark the size as assumed. | At Triangle Park a 25.6 ft crown in 2021 predates a 2022 planting. [Seventeen candidate matches](audit/streets.md#tree-heights-and-planting-dates) were set aside. Most retained matches still lack a planting date. |
| What color should a distant roof be? | [MassGIS leaf-off imagery](../walk/aerial-roofs/README.md) supplied 7,918 illustrative swatches. Sample inside the roof to reduce displacement, mask vegetation with near infrared and reject glare, deep shadows and mixed colors. | A roof can shift relative to its footprint. In [Boston](../boston/roof-colors.md), sampling higher steps first and joining complete cores across tile edges recovered 181 swatches at seams. Recompute when geometry changes. A color cannot identify a material. |

![BU and Harvard Bridge profiles. The earlier curves run below the deck returns. Points held out of fitting closely follow the revised profiles.](audit/bridge-profiles.svg)

At BU Bridge, the mean absolute difference at 14 withheld deck stations fell from 7.18 ft to 0.06 ft. The fitting and test points came from the same flight. A separate check against five 2018 City breakline vertices covered only the Cambridge approach. Across the river span, the small residual shows how well the curve interpolates that flight.

## From a footprint to a front door

### Choose the simplest defensible shape

1. **Keep a fallback.** Draw the outline with a documented height if available. A maximum can badly overstate a building's mass. At [675 Mass Ave](../journey/central/README.md) the front tower reaches about 54 m and the rear wings about 5 and 10 m.
2. **Try the municipal mesh.** Project the triangles onto the ground, union them and compare the result with the footprint. [Cambridge's matcher](../walk/MESHES.md) required 65% intersection over union with a matching ID or 85% without one, rejected a second candidate at 50% and checked center and peak differences. Calibrate these numbers locally with accepted and rejected examples. Of 13,793 accepted meshes, 11,767 were dated 2010. At [165 Main](../BASELINE.md), roughly 94% overlap still paired a 2020 model with a project completed in 2022.
3. **Inspect the rejects before relaxing a rule.** Attached parts 206-9 and 206-10 both reported 100.8 ft. Their models reached 55.4 and 103.8 ft. [#303](https://github.com/burhanazeem/open-cambridge/pull/303) recovered 226 meshes by allowing a lower wing when all five elevation fields repeated on a nearby footprint and the other tests passed. Lidar supported seven of ten sampled cases within 10 ft. Three were unclear.
4. **Fit broad levels before ornaments.** For [129 Kendall and MIT skyline roofs](../walk/roof-levels/README.md), the builder split lidar grid cells seven ways. Five sets fit levels, one screened candidates, one measured the result. Mean absolute vertical difference on 26,827 held-out cells fell from 24.68 ft for single-height blocks to 3.51 ft for stepped roofs. These were selected roofs from one flight. Use a different date or survey to test whether a building has changed.

### Match photos before measuring them

The [assessor index](../building-models/assessor-photos/photo-index.csv) covers 21,607 accounts. Of those, 21,427 list a photo in the 2026 copy and 9,713 list a sketch. Another 172 accounts have an older photo flag and no 2026 photo. An account can represent a condo, a building or a campus. Several accounts can share a picture. Counting accounts cannot tell you how many façades you can see.

Use the [documented mirrors](../building-models/assessor-photos/city-photos.md) or authorized local images. Keep automated requests off Cambridge's property pages. Collect the overlapping lots, deduplicate the images and compare a contact sheet with the footprint. Start with distinctive evidence such as a projecting bay, roof intersection, stair turn or gap to a neighbor. Check sketch lengths. A unit plan may cover one floor or be mirrored. Mark each view as a match, doubtful or wrong before spending time on the camera.

Search older views even after a match. A leafless winter photo can reveal a side wall hidden in summer. Record when the photo was taken separately from when it was copied. One Cambridge camera sometimes ran four years early. If the chronology cannot be settled, preserve the conflicting readings. Keep raw working photos private and respect the collection's reuse terms.

**Check for a replacement before fitting.** In a [pilot](../building-models/assessor-photos/batches.md), the photo, scan and footprint agreed. A newer photo showed the house had been torn down and replaced. A permit or year-built entry later than the image is a reason to seek a fresh view. A permit alone cannot tell you that work finished.

### Fit and inspect each view

Label each part by its source. The [kit](../building-models/assessor-photos/README.md) uses `laser`, `photo`, `record`, `reported` and `guess`. A single porch might have a recorded plan, a laser-derived deck elevation and a guessed handrail.

- **Roof first.** The [roof check](../building-models/check.py) uses first returns classified as building, over 6 ft high. It starts 2.5 ft inside the outline to avoid walls and tries 0.75 ft if fewer than 50 samples survive. Inspect clusters of misses, low wings and points classified as vegetation. Report bias and coverage alongside the median. The [kit](../building-models/assessor-photos/review.md) requires a median absolute error at most 0.5 ft and coverage of at least 90% of sampled returns. Unsampled roof area remains unknown.
- **Then the camera.** Mark visible corners at different heights, including a ground anchor. Inspect the projected image on the model and the model edges on the image. Siding smeared onto the ground suggests a bad camera. One misplaced bay suggests a local modeling error. Keep each opening tied to its own photograph. [#389](https://github.com/burhanazeem/open-cambridge/pull/389) fixed a scorer that tested boxes in other images and reported the last camera's result.
- **Then the omissions.** Count visible windows by wall. Look for unsupported doors, closed-in porches, doubled trim and objects visible through the wrong surface. The [practice model for row 18127](../building-models/assessor-photos/first-model.md) passed with 0.12 ft median error and 100% sample coverage. It still dropped a window and three photographed chimneys. The scan may have missed them, or they may have disappeared between dates.
- **Finally the neighbors.** Compare roofs, party walls, decks and openings together. At [883 Cambridge St](../walk/SHOPFRONTS.md) a measured storefront transferred onto a new roof model while retaining all 12 glazed sections. At 740 the changed bay would lose four sections, so the original wall was kept. In [#802](https://github.com/burhanazeem/open-cambridge/pull/802), a close view caught duplicated bay openings on row 15154. Checking the packed drawing matters even after the source model passes.

**A promising street-scale alternative under review.** [#781](https://github.com/burhanazeem/open-cambridge/pull/781) describes 78 walls on 46 Central Square buildings from OpenStreet3D street photography and mobile lidar. Its [working guide](https://github.com/ocbarron/open-cambridge/blob/b77e96942489f9db65c14d15fdc22587d3e20cb5/walk/cyvl-build/GUIDE.md) reports a roughly four-foot coordinate mismatch and a 0.316-second camera offset. Align frames and clocks, rectify each wall to a frontal view, then measure editable shapes. The first approach used 43 MB of photos and left parked cars and shadows stuck to the scene. The editable frontage data took 759 KB, according to the author. The proposal flags CC BY-NC 4.0 terms, lacks a field survey and had yet to demonstrate a clean rebuild. It is outside the main-branch counts below.

## From a street to a trip

### Make three separate drawings of the street

**The surface.** Use [road and sidewalk polygons, curb lines, driveways and markings](../STREETS.md) for what people see. Intersect cross sections with actual edges. For a proposed turn, sweep the vehicle's corners and sides through it, as in the [turning-path checks](traffic-paths.md). A centerline that clears an island can still send the rear wheel over it.

**The network.** Use centerlines for connections. Look for duplicated nodes at a corner, self-loops, wrong-way links and apparent intersections at different levels. Keep corrections in a [versioned repair step](../commute_graph.py) that fails when a named segment disappears or a reversed segment loses its one-way classification. The [commute comparison](../walk/COMMUTE.md) tested six landmarks in both directions against OpenStreetMap routing. Distances agreed within 10% for 30 of 30 walks, 23 bike rides and 22 drives. Check each mode separately. The model still treats 51 blank direction fields as two-way.

**The evidence for using it.** At [May and Lawn](../examples/walkable-city/README.md), two ramp points and six painted stripes look convincing. Both ramp records contain zeros for width and lip, with unclear units. The pilot keeps those measurements unknown and accessibility unassessed. Record the missing field check. A similar problem arises [inside MIT](../viewer/campus/inside/ROUTES.md), where Main floor 2 connects at the level of North floor 3 and an old route description still mentions a demolished bridge. Use explicit connections and dated plans.

### Put a clock on every observation

| Source | What worked | How to catch a plausible mistake |
| --- | --- | --- |
| [MBTA schedule feed](../layers/SUBWAY.md) | Save the General Transit Feed Specification (GTFS) ZIP and checksum. Apply weekday calendars and exceptions, then keep trip, direction, stop sequence and boarding rules. The December 28 edition yields 7,726 trip records and 102,112 dated trips over 104 service days in the modeled stretches. | Search adjacent service days in agency time. A departure at `25:05` is after midnight. Scheduled times, live positions and the animation between stations need separate labels. |
| [Station pathways](../layers/SUBWAY-STATIONS.md) | From each platform, follow directed connections to the first street door. Reverse only bidirectional edges. | At Central and Kendall/MIT the two directions give different exits. Ride both ways, step outside, walk forward and check that the follow camera also clears the wall. |
| [Archived bus positions](../buses/README.md) | Match observations against the timetable in force that day. This study used 11 feed versions. | Buses that moved forward to wait appeared to leave ten minutes early. Counting time before service made Mt Auburn St look like 0.8 mph at 6 am. Inspect dwell and check the next stop. |
| [Turning studies](../walk/COUNTS.md) and [automated counts](audit/mobility.md) | Read the cover date and sum the quarter-hours independently. Test time zones across a clock change. | A file named for 2023 contained a 2022 study. One printed total exceeded its rows by 439 vehicles. Preserve the discrepancy. At 20 counters a one-hour shift across the daylight saving transition improved median correlation from 0.924 to 0.998, evidence for interpreting the offset-free clock as UTC. |

### Test a simulation where it can fail

A convincing trip through a city is easy to animate. Estimating how many people took it is much harder.

- **Coverage.** The [intersection scenarios](../traffic/scenarios/README.md) fill 2,268 junction-periods. Only 252 use sensors and 44 use studies. The other 1,972 are estimates. Keep measured zero, missing, excluded and estimated values distinct. A car counted at two junctions is still one car.
- **Prediction.** The separate [citywide traffic model](../traffic/README.md) hid each of 19 sensors in turn. Median absolute percentage error across positive directional counts was 20% for a weekday. At Garden and Mass Ave the local median was 91%. Publish the worst locations alongside the typical result.
- **Ambiguity.** Two [bike models](../bikes/README.md) fit the counts about equally well with roughly 39,000 and 59,000 daily own-bike trips. Seek another independent count before choosing one total. Similarly, [Census commuting shares](../walk/DAILY-LIFE.md) can inform a synthetic weekday and [river gauges](../river/README.md) can inform flow. The pedestrians and boat outings remain invented.

## What the map can support

**Permits and homes.** First decide whether you are counting forms, projects, units authorized or completed buildings. [Four permits at 181 Grove](../housing/README.md) each listed four homes. The City project records four new homes and one removal. Preserve permit IDs, group by project and year for the annual series, and report missing fields. Keep application, issue, construction, completion and occupancy dates separate. At [121 Broadway](audit/landmarks.md) a filing, a wind model under a former address and a permit give 400, 430 and 456 ft. Until the roof references agree, keep all three and identify which envelope you draw.

**Zoning and scenarios.** Intersect all base districts and overlays, then cite the ordinance edition, exceptions and unresolved lot boundaries. [Every Lot](../lots/README.md) flags comparisons with selected new-construction rules. An existing building can lawfully differ. [Zoned Capacity](../capacity/README.md) assumes redevelopment and varies design conditions. Show the existing case, base case and conditional case side by side. For [shadows](../shadow/README.md), hold receiving points and times fixed, report lost and regained sunlight separately and repeat at finer resolution.

**Parking.** Start with mapped stalls. Divide the remaining usable curb only after accounting for driveways, corners and restrictions. Vary stall length and setbacks. [Eight area comparisons](../parking/README.md) together came in 3% low, but some blocks were counted twice and the revision had already seen all eight areas. At Gray Gardens East the model found zero where the City counted 24. Keep a new area blind and publish the block errors. A capacity estimate says little about whether it is legal to park there now.

**Underground infrastructure.** Validate plan position, connectivity, elevation and operating status as separate claims. The [utility audit](audit/README.md) found 5,823 sanitary and combined gravity mains. Of those, 3,396 matched manholes at both ends and only 577 supported center-depth estimates at both ends. Check section shape, branch, units, reference level and date against [dated profiles](audit/sewer-plans.md). A second export of the same inventory is one source. Leave unsupported depths unknown even if the renderer needs a default. These models cannot guide excavation or establish safe clearance.

**Earlier eras.** Fit each sheet to surviving corners and leave each control out in turn. The [1854 Walling map](../topo/OTHER-MAPS.md) had median errors of 6.4 m in the west and 3.4 m in the east. Longfellow House, far from useful street controls, missed by about 22 m. Use Sanborn sheets for construction and height clues, Bromley for period context and dated photographs for visible faces. At [Central Square](../journey/central/README.md) a photograph establishes the order of four buildings. The archive says the car was pasted in. Even the best single source can be excellent for one claim and useless for another.

## How to scale the work

The week began with a parcel atlas and an existing 3D viewer called Walk. [December 25 brought terrain](https://github.com/burhanazeem/open-cambridge/pull/108) and [December 26 brought curb estimates](https://github.com/burhanazeem/open-cambridge/pull/122). On December 27 the [cross-layer audit](https://github.com/burhanazeem/open-cambridge/pull/166) and [building kit](https://github.com/burhanazeem/open-cambridge/pull/162) made it easier to question the evidence and add models in parallel. The next four days show why the integration work needs its own plan.

| End of day in Cambridge | Saved model specifications | Close-detail files | Evidence records |
| --- | ---: | ---: | ---: |
| [Dec 25](https://github.com/burhanazeem/open-cambridge/tree/a01bf5004dd7795e1271626230eb6e6c607875f9) | 0 | 0 | 77 |
| [Dec 26](https://github.com/burhanazeem/open-cambridge/tree/7a883eecd97f33f18c4d09466025704ebe673202) | 0 | 0 | 91 |
| [Dec 27](https://github.com/burhanazeem/open-cambridge/tree/80a5020f23c7677d6f81108824a54f4daf3e0992) | 3,955 | 26 | 278 |
| [Dec 28](https://github.com/burhanazeem/open-cambridge/tree/e614c42e49d79f09fcd17d24bd97fcbec3020fca) | 5,381 | 33 | 290 |
| [Dec 29](https://github.com/burhanazeem/open-cambridge/tree/7662289f8837459355329b22b1f85751ca7b9eea) | 6,202 | 207 | 290 |
| [Dec 30](https://github.com/burhanazeem/open-cambridge/tree/49c91662f9bc02d59c1a94603bb4f55661d37d43) | 6,513 | 519 | 295 |
| [Dec 31](https://github.com/burhanazeem/open-cambridge/tree/fca54b05363205497a44dc854a9fa12e75c84433) | 6,749 | 658 | 298 |

These are counts of tracked files on the first-parent history of `main`. An evidence record can concern a sewer, a theater or a tree. It has no one-to-one relationship with a building spec. Zero specs on December 25 leaves out all the City geometry and earlier illustrations.

At week's end [6,749 saved specifications](../buildings/coverage.json) included [6,106 shapes packaged for Walk](../walk/house-models/index.json), of which [658 had close detail](../walk/house-details/index.json). That leaves 643 saved without a packed shape. A saved model can still need review, or an existing drawing can be better. None of these counts measures what loaded in a particular browser or what a person verified.

### Divide work by object and question

1. **One person or agent prepares the sample.** Search the [work board](https://github.com/burhanazeem/open-cambridge/issues/173) and open changes. Try two or three examples yourself, then run a [five-building pilot](../building-models/assessor-photos/batches.md) with different failure modes. Include a deliberately ambiguous photo and an attached pair. A correct decision to skip is a useful result.
2. **Give modelers small, explicit assignments.** Include the snapshot, rows, allowed sources, target part and existing work to preserve. Let one agent measure a roof while another checks the shopfront. Have each return the input reading, what changed, comparable views and a reason for every skip. Test the work queue too. [#694](https://github.com/burhanazeem/open-cambridge/pull/694) found a documented limit of eight builds still allowed twelve to start.
3. **Give the reviewer the evidence first.** Withhold the maker's verdict. Ask what is missing, invented or inconsistent with a neighbor. [One batch](../building-models/assessor-photos/review.md) sent all 26 first attempts back, often for dimensions estimated by hand that the automated checks never measured. In another, four shared chimneys disagreed across individually passing models. Have a person check factual changes, rights and privacy.
4. **One integrator rebuilds the combined scene.** Refresh from the current branch, reconcile conflicts at the source and regenerate bundles and indexes. Test unchanged neighbors as well as additions. In [#198](https://github.com/burhanazeem/open-cambridge/pull/198) a parcel-wide rule had removed details from 48 nearby homes. In [#818](https://github.com/burhanazeem/open-cambridge/pull/818), the new 60 Kirkland model stayed saved only, preserving both existing exteriors after the shared-wall test failed.

Here is how an agent could hand off the [165 Main investigation](../BASELINE.md).

> **Question** · Does the City mesh represent the completed tower at 165 Main?
>
> **Identity** · `cambridge-2026-12-23`, row 17471, building 620-10, lot 14-59.
>
> **Evidence** · The matched model is dated September 30, 2020. [MIT reports completion in 2022](https://capitalprojects.mit.edu/projects/165-main-street-kendall-square/).
>
> **Decision** · Retain the dated model and flag the time gap. The dates alone cannot establish that the roof changed.
>
> **Next check** · Compare a post-completion roof survey or dated view with the model at this footprint.

For an actual contribution, use the [evidence format](../evidence/README.md) with publisher, locator, observation date, date checked and limits. Keep private working files out of the change. Propose confirmed events separately through the [building review workflow](../verify/README.md). The maintainer verifies the source and reviews the match. Keep generated images and [materials](../walk/MATERIALS.md) in the illustration layer.

### Deliver a viewer that preserves the work

- **Keep identity through optimization.** The [scene exporter](../layers/SCENES.md) assigns a building to one 256 m cell by its centroid and allows overhangs. Reunite clipped parcel pieces by GlobalID. When batching geometry, preserve the triangle-to-object lookup. Check that clicking a roof near a tile edge still returns the same record. In the Berkshire sample, picking roof `b6156` should lead back to row 6156 and lot 37-48.
- **Load detail on demand.** At the same Decatur view, [#532](https://github.com/burhanazeem/open-cambridge/pull/532) reduced decoded JavaScript requested for Geometry from 11.96 to 2.57 MB. This measured script bytes alone. Measure opening time, frame stalls and memory separately on a named device. Test cold load, warm return, missing tile, retry and a mode change during download.
- **Replay the actual task.** Use matched cameras on desktop and phone, switch between Geometry and Illustrated, cross a tile boundary, select the target, then return by a copied link. For a route, board and exit in both directions. [#818](https://github.com/burhanazeem/open-cambridge/pull/818) retained known selection misses in its comparison. Matching yesterday's behavior only rules out a regression in that test.
- **Label what the clock changes.** [Time Machine](../walk/SKY.md) changes the sky for a date. It cannot restore a demolished block. Keep historical reconstructions, live feeds and artistic presets independently selectable. Test a failed feed with the base map still available.
- **Carry credits into every format.** A [film](../film/README.md), a screenshot and an exported scene can leave the viewer behind. Include a date, the status of any proposals shown, source credits and media terms. Check captions and offer a mute control for [sound](../audio/README.md).
- **Track publication separately.** Record the source commit, build, merged revision and deployed asset version. Verify the public page at the intended distance and settings before promising that a drawing is visible.

## Reproduce the counts

The review covers December 25–31 in Cambridge local time, from the [December 24 baseline](https://github.com/burhanazeem/open-cambridge/commit/6a14a8fea1cb425b65546b9dab0bf27be4f96f01) through [the December 31 integration](https://github.com/burhanazeem/open-cambridge/commit/fca54b05363205497a44dc854a9fa12e75c84433). The underlying footprint snapshot is December 23. Earlier sources explain the starting conditions. The numbers describe this revision, and the examples are selected case studies. The plan for the first block is a proposed way to reuse them elsewhere.

Run this from the root of a checkout at `fca54b05` with Git history and Python 3.13. It reads the inventory locally.

```python
import csv
import json
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

def table(path):
    with open(path, encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))

shares = defaultdict(list)
for link in table("data/building-parcel-overlaps.csv"):
    shares[link["source_row"]].append(float(link["footprint_share_pct"]))

totals, meshes = Counter(), Counter()
second = 0
for item in table("data/building-dates.csv"):
    if item["kind"] != "BLDG":
        continue
    parts = sorted(shares[item["building_row"]], reverse=True)
    group = min(len(parts), 2)  # 2 means two or more
    totals[group] += 1
    meshes[group] += bool(item["model_id"])
    second += len(parts) > 1 and parts[1] >= 10
print(totals, meshes, second)

accounts = table("building-models/assessor-photos/photo-index.csv")
print(len({a["property_id"] for a in accounts}),
      sum(bool(a["photos_2026"]) for a in accounts),
      sum(bool(a["sketches_2026"]) for a in accounts),
      sum(not a["photos_2026"] and "1" in (a["photo_2019"], a["photo_2021"])
          for a in accounts))

def keys(path, field):
    return set(json.loads(Path(path).read_text())[field])

saved = keys("buildings/coverage.json", "models")
packed = keys("walk/house-models/index.json", "rows")
detail = keys("walk/house-details/index.json", "rows")
assert detail <= packed <= saved
print(len(saved), len(packed), len(detail))

def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()

for day in range(25, 32):
    end = f"2026-12-{day}T23:59:59-05:00"
    rev = git("rev-list", "-1", "--first-parent", "--before=" + end, "fca54b05")
    paths = git("ls-tree", "-r", "--name-only", rev).splitlines()
    counts = [sum(p.startswith(folder + "/") and p.endswith(ext) for p in paths)
              for folder, ext in [("building-models/specs", ".json"),
                                  ("walk/house-details", ".bin"),
                                  ("evidence/records", ".json")]]
    print(day, rev[:8], *counts)
```

For another city, keep the questions in this check. How many objects disappear at each join? Which have usable geometry even when a link is missing? Which drawings make it into the build? Every count should lead back to a list of objects someone can inspect.
