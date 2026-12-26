# Residential windows in Walk

[Source](residential-windows.mjs) · [Frontage](frontage.js) · [Tests](residential-windows.test.mjs)

The illustrated view uses the current house selection and the existing assessor style, material and year where available. A building's sash color and casing finish stay consistent across its walls. The opening layout still comes from [the bay generator](details.js). Sash sizes, pane divisions, colors, hoods, mouldings, shutters and brackets are estimates. The work makes no claim about the present appearance of a particular house. Geometry mode retains the municipal shell.

## Design references

Checked 2026-12-26. These sources provide examples of local design. No images or survey data were imported.

- Cambridge Historical Commission, [Painting Historic Exteriors](https://www.cambridgema.gov/historic/districtshistoricproperties/paintinghistoricexteriors), discussion of body, trim and moving sash colors. The webpage gives no observation date for individual buildings.
- Cambridge Historical Commission, [East Cambridge preliminary report](https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/ecstudyfiles/ecncdcpreliminaryreport10192022final.pdf#page=111), October 2022, printed pp. 105–106 and 110. Figure 1 and the short history explain the double-hung sash and changing pane sizes.
- Cambridge Historical Commission, [East Cambridge, Residential Architecture](https://www.cambridgema.gov/-/media/Files/historicalcommission/pdf/ecbook_commercialarchitecture/ecbook_residential.pdf), figures 193–195, 224–229 and 244–247 with surrounding descriptions. Examples include projecting hoods, pedimented windows, brackets and two-over-two glazing. Photographs span different dates, including 1964 for figure 193. The examples inform a family of forms across Cambridge. Recent replacements and individual renovations are unknown.

## Layout and checks

A small difference between the normals of two triangles can put the halves of a rectangular wall in different groups. The local window layout reunites isolated triangles only where they share an exact diagonal and the two remaining corners match within 0.01 ft. It keeps the entry's coordinate frame and leaves the selected shop front alone. This can recover bays and increase the trim count on affected walls. Otherwise profile geometry replaces stock pieces one for one and the two glass surfaces still share a room.

The renderer batches the shapes by profile and retains building rows for terrain seating and picking. Walk keeps window profiles within 210 ft of the loaded block center so the closest façades retain their trim for an entire 155 ft stride. Other viewers use a 110 ft profile radius, or 60 ft on phones. Distances use Walk's local feet. Distant walls and large buildings outside the detail range retain simpler treatments. Run `node --test viewer/residential-windows.test.mjs` from the repository root.

Review examples for snapshot `cambridge-2026-12-23` use the [City overlap table](../data/building-parcel-overlaps.csv). Each has one recorded overlap and a mesh dated 2010-04-14.

| Walk location | Row and building ID | Parcel and GlobalID | Overlap | Check |
| --- | --- | --- | --- | --- |
| [45–47 Putnam Ave](../walk.html#F_760552_2959590~roof~row-5222) | 5222 / 532-3 | 131-59, `{317738E1-3A4B-404E-AFBF-F32DC86EB7CB}` | 95.7088% | Upper openings above the entry and on the two diagonal returns |
| [266 Sidney St](../walk.html#F_762381_2955007~roof~row-3519) | 3519 / 744-7 | 66-105, `{2FB4F02C-52AF-48CE-A423-6D29D8766031}` | 100% | Painted sash and projecting hoods |
| [53 Henry St](../walk.html#F_761988_2954856~roof~row-3491) | 3491 / 743-28 | 65-11, `{BD6D7C0D-D1DE-46CE-9135-0B1FBF8D67E0}` | 100% | Moulded jambs and shaped head blocks |
