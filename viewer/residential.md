# Residential buildings in Walk

Open [8 Alberta Terrace](../walk.html?light=day#F_756072_2969820~roof~row-13505) for a gable, [45–47 Putnam Avenue](../walk.html?light=day#F_760552_2959590~roof~row-5222) for upper windows and [28 Fayerweather Street](../walk.html?light=day#F_754110_2963151~roof~row-9109) for a raised deck. Switch to **Geometry** at the same camera to see the unadorned source. **Street** uses the nearby public street network. Search by address for other homes.

## Snapshot and sources

All row numbers refer to **cambridge-2026-12-23**. Distances are US survey feet in Massachusetts Mainland State Plane EPSG 2249, relative to (761000, 2963000). Checked December 26, 2026. Public layer and assessment dates do not establish the date of any individual visible feature.

* The [City of Cambridge CDD FY2027 land use archive](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_landusefy2027) lists a July 28, 2026 revision. [Parcel methods and dates](../PARCELS.md), [all overlaps](../data/building-parcel-overlaps.csv) and the [building index](../data/building-detail.csv) give the crosswalk. Repeated IDs require snapshot, footprint row, building ID and primary parcel together. Check the GlobalIDs of secondary parcels before interpreting an address.
* [Cambridge GIS and CyberCity 3D models](https://www.cambridgema.gov/gis/3d/3ddata/buildngmodelobj) supply triangle walls and roof surfaces. See [model dates and heights](../walk/tiles/models.csv) and [source archive checksums](../walk/MESHES.md). The [City property database](https://data.cambridgema.gov/Assessing/Cambridge-Property-Database-FY2016-FY2027/eey2-rv59) supplies broad styles, story counts, exterior families and years where linked. [Linkage rules](../walk/FACADES.md) distinguish single records and condominium summaries. A missing value is unknown.
* The [City deck survey](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_decks) maps outlines and height above ground. The underlying WSP flights were April 12 and 22, 2018. See [selection and limits](neighborhoods/README.md) for porch, stair, wall, fence and neighborhood references. The 708 platforms at 656 buildings include 609 additional platforms at 562 buildings. Six other polygons conflicted with modeled entries.

## What changed

The [land-use screen](residential.mjs) sums positive footprint shares across residential, residential with commercial, residential with ground floor commercial, commercial with residential, education residential and boarding house or assisted living parcels. The total must exceed 50%. The program retains the stricter threshold of 85% on a principal residential parcel for the entrance planner. A parcel can include several separate buildings or wings. An exterior treatment does not establish dwelling count, occupancy or a unit address.

The screen found 11,871 building rows with some housing overlap. Of these, 222 fail the majority rule and five more have a shared site or a special model. The remaining 11,644 qualify for illustration. The [coverage audit](../COVERAGE.md) records details for 11,459 when centering the standard renderer on each row. This test omits the pilot and other dedicated renderers. Nearby district studies keep their own designs in Walk.

* [Roof trim](residential-roofs.md) follows supported eaves, hips, ridge lines and valleys. Roof courses follow the slope. Membrane, gravel and rolled covers use their own [finishes](residential-finish.mjs). Pilot and waterfront buildings retain their own authored forms where present. [Special studies](residential-studies.mjs) use their actual illustrated surfaces for matching trim.
* For 133 previously flat extrusions in the standard renderer, a linked assessor category allows 98 gable, 15 mansard, 9 hip, 8 gambrel and 3 shed roofs. [The generator](residential.mjs) clips wall edges and triangulated footprints against roof planes. An oriented bounding rectangle estimates the ridge direction. The new shell preserves the footprint and available peak. It rejects holes, poor fits and roofs that cannot reach the target peak. Thirteen buildings missing both mesh and peak use an illustrated 10.5 feet per reported level plus 2 feet. Walk identifies those estimates in the building details.
* [Windows](residential-windows.md) recover bays split by numerical wall grouping. [Gable details](residential-gables.mjs) use the wall triangles above the normal opening grid. A dormer needs a supporting slope at its base. The attic sashes, louvers, colors, trim profiles and large apartment facade grids are schematic. On larger buildings the extended [entry planner](entry.js) needs a mapped porch or stair and checks the wall backing, projection and sidewalk clearance.
* [Coverage](../COVERAGE.md) measures the ordinary close-up renderer in isolation. A custom street or riverside study can replace it in Walk. Some roof changes remove high window rows that ran into the newly sloped portion of a house. Frontages, apartment details and roof trim have distance limits. Do not use the illustrations for measurement, legal access or conclusions about current construction.

## Rebuild and check

Use Python 3.13 and Node 24 from the repository root. The checked-in municipal inputs suffice for a local rebuild.

```sh
python3 viewer/neighborhoods/build.py
python3 street_build.py
node viewer/coverage.cjs
python3 viewer/neighborhoods/build.py --check
node viewer/coverage.cjs --check --housing /tmp/housing-render.json
python3 check_project.py --viewer
```

The optional housing JSON gives the ordinary renderer's per-row eligibility, estimated peak, roof trim, recovered form, window profiles and attic counts. Mapped decks have a [separate selection](neighborhoods/selection.csv). The project tests check roof area, peak, openings, picking and terrain support, including the sightline of each deck test camera at two distances. A person should review source matches, rights and current condition before publication.
