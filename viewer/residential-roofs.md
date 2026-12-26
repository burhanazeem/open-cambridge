# Residential roof illustration

Walk adds dimensioned trim and aligns the shingle courses to the roof pitch in the illustrated view. The Geometry view and municipal files stay unchanged.

## Inputs

The renderer reads the existing `cambridge-2026-12-23` snapshot. Checked December 26, 2026.

- The [City of Cambridge GIS 3D collection](https://www.cambridgema.gov/gis/3d/3ddata/3ddatadownloadmap) supplies the roof and wall triangles. [Model notes](../walk/MESHES.md), the [archive manifest](../walk/mesh_sources.json) and the [model crosswalk](../walk/tiles/models.csv) identify the sources. Catalog dates range from 2010 to 2023. Each row gives its own date, credit and matching method.
- The [City FY2027 assessment](https://data.cambridgema.gov/Assessing/Cambridge-Property-Database-FY2016-FY2027/eey2-rv59) supplies broad form and covering families via the existing [exterior crosswalk](../walk/tiles/facade-evidence.json). See [linkage and limits](../walk/FACADES.md). Blanks remain unknown. The combined slate and clay class uses a cool gray wash. The renderer assigns a warm clay tint only to the separate tile class.
- [Walk's housing selection and fallback](residential.mjs) use the same snapshot rows. Where no registered mesh is available, trim follows the illustrated extrusion or clipped roof supplied by [houses.js](houses.js). A model without enough height or supporting geometry can receive a surface tint alone.

Principal and secondary roofs can differ in age and covering. One row-level tint cannot distinguish them. Dimensions, palettes, material finishes, joints and shadows are illustrative. Roof edges do not establish the presence of any equipment, chimney, opening, historic ornament or occupiable space. No new observations enter the building record.

## Geometry and visibility

[residential-roofs.mjs](residential-roofs.mjs) works in local US survey feet before terrain seating. It groups coincident vertices to 0.001 ft and checks both incident faces, independent of winding. A wall must drop below the roof edge. A wall split into smaller segments can support a longer edge only where its endpoints agree with the edge in plan and height within 0.035 ft. Ambiguous spans, coplanar diagonals, rising walls and very short segments receive no trim. Sharp inside corners and mismatched source triangles may leave short gaps or overlaps.

- A projecting soffit and fascia follow horizontal eaves and sloping gable rakes. Projection ranges from 0.32 to 0.99 ft before the drip lip. Lower wings have shallower overhangs.
- Folded caps lie against both falling planes at a ridge or hip. Valleys get narrow flashing. Assessed mansard and gambrel roofs can receive flashing at a change in slope.
- Near-level edges on flat or unclassified roofs get a low curb and a projecting coping. The top ranges from 0.43 to 0.82 ft above the drawn deck. This is a drawing allowance, excluded from the height record.
- The shared texture spans 10 ft along a course and 8 ft up the slope. Pitches and bearings round to half-degree steps to reduce seams between triangles. Low-slope surfaces keep the original plan projection. Roof colors indicate broad finishes. Metal uses the common texture with a separate tint. Membrane and rolled finishes use seam patterns, while gravel uses fine mottling. All three are visual approximations.

The houses pass groups the trim into one instanced mesh per local block. Every instance keeps the source row for terrain seating and picking. Trim extends to 230 ft from the footprint bounds. Close detail uses a 140 ft radius, reduced to 90 ft on narrow screens. Secondary mouldings and valley flashing drop out on complex models of at least 900 triangles, or 450 on narrow screens. Exterior washes and texture coordinates also apply to distant housing shells. Shared sites keep their own roofs. [Pilot and waterfront studies](residential-studies.mjs) may pass their existing illustrated shells through the same trim batch.

## Reproduce

Use Node 24 with the viewer dependencies installed. From the repository root run the following command.

```sh
node --test viewer/residential-roofs.test.mjs viewer/building-geometry.test.mjs viewer/neighborhoods.test.mjs
```

For a local visual check, compare Geometry and illustrated views from the same camera. Two examples in [the parcel crosswalk](../data/building-parcel-overlaps.csv) each have a single 100% parcel match. Both models are credited to CyberCity 3D using Infotech imagery dated April 14, 2010 in the catalog.

| Walk view | Snapshot row | Building ID | Map-lot | Tile | Inspect |
| --- | ---: | --- | --- | --- | --- |
| [Cambridgeport](../walk.html#F_760873_2955730~roof~row-3745) | 3745 | 715-41 | 100-46 | E-4 | Sloping gable boards and dormer |
| [Riverside](../walk.html#F_760523_2959398~roof~row-5143) | 5143 | 532-9 | 131-40 | E-3 | Tiled slope, stepped wall heads and low wing |
