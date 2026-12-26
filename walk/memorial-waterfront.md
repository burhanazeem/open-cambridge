# The Charles River waterfront

The [waterfront module](../viewer/memorial-waterfront.mjs) renders illustrations along Memorial Drive. Walk shares the banks, plants, boat launches and rowing shells. Its at-grade crossings and city building meshes remain available. The raised decks and Eliot House belfry are confined to the Memorial course.

## Survey anchors

The anchors use local US survey feet east and north of (761000, 2963000) in EPSG 2249. The renderer reverses north to obtain Three.js Z. Regenerate the shore guides with `python walk/memorial-waterfront.py` from the repository root using NumPy and Shapely 2. These are three clips of the longest water outline by area in [sites.dat](sites.dat), simplified by 0.7 feet on the Cambridge side and 1.5 to 3 feet across the Charles. Original polygons and building records are unchanged. The plants and rocks are drawn from fixed seeds. The far-side canopy follows the bend and fades into the sky at the wide MIT basin. There is no Boston building inventory here.

Bridge axes follow the named lines in [the street snapshot](streets.json.gz). Intersections with Water, rounded to the nearest foot, give these checks on the abutments. The lane and sidewalk polygons in [the drive layer](memorial-ground.json) provide width checks where present.

| Crossing | Axis origin | Water along axis, ft | Illustrated width, ft |
| --- | --- | --- | --- |
| Weeks Footbridge | −1430.3, −3200.7 | 186–480 | 25 |
| Anderson Memorial Bridge at JFK Street | −2809.9, −2988.4 | 253–486 | 61 |
| Western Avenue Bridge | −1075, −4985.6 | 82–356 | 57 |
| River Street Bridge | −1041, −6020.4 | 68–355 | 58 |
| Eliot Bridge | −5434.2, −2152.6 | 115–387 | 73 |

The Eliot axis begins on the far bank. River Street's skewed near shore ranges from station 55 to 94 across the roadway. Its illustrated first pier uses station 78 to clear the bicycle crossing. The deck rises, widths, pier locations within the river, lights, paving and ornament are approximations. Only the rendered flat pavement in the channel is clipped from the drive, so it does not show through an arch. The bike course stays level across the approaches. Water is at −4½ feet. The geometry should not be used to infer real grades or boating clearances.

## Visual checks

Reviewed 25 December 2026. The source images are external references. All the geometry and foliage art in the module are procedurally drawn.

* [Weeks Footbridge](https://www.sgh.com/project/john-w-weeks-footbridge/) and the [river view](https://commons.wikimedia.org/wiki/File:Weeks_Footbridge_Cambridge,_MA.jpg) guided the three red spans, pale arch rings, roundels and pierced balustrades.
* [MassDOT's Anderson project record](https://hwy.massdot.state.ma.us/ProjectInfo/Main.asp?ACTION=ViewProject&PROJECT_NO=605517), [BSCES, November 2017, page 4](https://www.bsces.org/wp-content/uploads/BSCESNewsNovember2017.pdf#page=4) and an [earlier view of the bridge](https://commons.wikimedia.org/wiki/File:Anderson_Bridge_Cambridge.jpg) informed the pointed openings, brick parapet, pale belt and banded pier faces. Earlier photos do not establish current finishes.
* The [Eliot Bridge preservation presentation](https://www.mass.gov/doc/massdot-meeting-presentation-boston-cambridge-eliot-bridge-92123/download#page=2) and [low river view](https://img1.advisor.travel/1200x630px-Eliot_Bridge_15.jpg) show broad masonry spans, white trim, ribbed soffits, paired luminaires and narrow pier panels.
* The [Western Avenue](https://commons.wikimedia.org/wiki/File:Western_Avenue_Bridge_2023c.jpg) and [River Street](https://commons.wikimedia.org/wiki/File:River_Street_Bridge_2023b.jpg) photographs guide their three pale concrete spans. Western Avenue has stepped horizontal bands. River Street has projecting cutwaters.
* Weld Boathouse, row 5365, ID 437-11, uses its existing E-3 mesh. Two projecting wings in its footprint set the launch alignment. The [Harvard Athletics photo](https://images.sidearmdev.com/convert?type=webp&url=https%3A%2F%2Fdxbhsrqyrr690.cloudfront.net%2Fsidearm.nextgen.sites%2Fgocrimson.com%2Fimages%2F2021%2F9%2F1%2FWeld_Boathouse.jpg) and [river elevation](https://townsquare.media/site/699/files/2022/09/attachment-GettyImages-732706.jpg?q=75&w=780) informed the twin ramps, nine arched openings and balcony. The recess, windows and doors are simplified.
* Cambridge Boat Club, row 6729, ID 383-1, uses its existing D-3 mesh. The [club's account and regatta photograph](https://cambridge-boat-club.org/page/About) informed the seven bays, white crossed rails, mast and launch. The dock dimensions, flags, racing shells and finishes at both clubs are illustrative.
* Eliot House, row 16957, ID 437-13, retains E-3 mesh CAM_KGD4R-88F5E-DEZ4E. The four highest corners average to (−2425.41, −2785.52) with the model top 85.86 feet above catalog ground. The [Harvard Crimson photo](https://media.thecrimson.com/photos/2010/03/07/152501_1229149.jpg) informed the upper clock stage and cupola. The white openings, clock faces, copper cap and vane rise to approximately 143 feet in the illustration. These details are estimated and excluded from Walk.

## Review

Run `node --test viewer/memorial-waterfront.test.mjs` from the project root. Checks cover finite geometry, bridge clearance at the bike waypoints, open water beneath each center arch and the at-grade Walk option. Useful renderer poses are (east, north, grid bearing, pitch, eye height) with angles in degrees.

| View | Pose | Vertical field of view |
| --- | --- | --- |
| Anderson from the Cambridge bank | −3050, −3037, 164, 1, 5.5 | 31° |
| Eliot Bridge from beside the boat club | −5825, −1955, 149, 2, 5.5 | 38° |
| Weld Boathouse and Eliot House from the water | −2790, −3419, 13, 6, 5.5 | 36° |
| Cambridge Boat Club from the water | −5700, −2110, 270, 4, 5.5 | 37° |
