# Harvard Bridge in the illustrated walk

The [bridge renderer](../viewer/avenue-bridge.mjs) covers Massachusetts Avenue from the Charles River side of Memorial Drive to the end of Cambridge’s street graph. All distances here are in local US survey feet. These are present-day drawings based on records from different years. They have no effect on the 1916 scene.

## Where the map ends

The [City street snapshot](street-sources.json) gives this part of the route a different name. In [the street data](streets.json.gz), Massachusetts Ave ends at node 1661 at (5298.5, −7554.0). The Harvard Bridge record runs through (5322.9, −7665.0) and (5813.2, −8999.9) to node 1673 at (6007.3, −9528.2). The stored order is the reverse of that walk. The graphic uses station zero at the first point after node 1661. Its axis points from there to node 1673 at station 1984.92. Offsets are positive on the east side.

These values can be checked by intersecting the road, walk and paint polygons in the December 23, 2026 snapshot with perpendiculars to that axis. Divide the stored coordinates by ten before taking distances. The drawing follows the slight shift of the deck and the much larger shift of the double center stripe. It smooths the survey lines.

| Station | West and east road edges | East walk edges | Center of double stripe |
|---:|---:|---:|---:|
| 0 | −25.5 to 26.9 | 26.6 to 36.2 | −5.0 |
| 320 | −24.8 to 27.3 | 27.3 to 37.2 | −4.4 |
| 850 | −23.7 to 28.1 | 28.4 to 38.2 | 2.1 |
| 1300 | −22.8 to 29.0 | 29.4 to 39.1 | 2.9 |
| 1770 | −19.5 to 32.5 | 32.5 to 43.7 | 3.5 |

The four road polygons end by station 1882, roughly 103 feet short of the last route point. Only the east sidewalk appears as a continuous walk polygon. Both sides are visible in photographs. The illustration mirrors the sidewalk profile, covers the deck with an asphalt strip and carries it past the last mapped edge into a visual backdrop. The route still ends at node 1673. Neither Beacon Street nor the Back Bay frontage is a navigable extension or a new parcel survey.

## What the images support

* In the [MassDOT drawings published October 24, 2022](https://mass.streetsblog.org/2022/10/24/massdot-calls-harvard-bridge-road-diet-extremely-effective-says-changes-will-become-permanent-this-fall), compare the Memorial Drive plan with the Beacon Street plan. The first shows a red northbound approach lane, broken paint near the right turn and bicycle buffers. The [City’s bus priority page](https://www.cambridgema.gov/departments/transportation/gettingaroundcambridge/bytransit/buspriority) also lists these approaches. The plans alone cannot establish present paint condition.
* **The red fill is omitted.** A [City photograph on slide 22, February 2023](https://www.cambridgema.gov/-/media/files/cdd/transportation/transitcommittee/2023/02feb/20230202_tac_slides_web.pdf#page=22) shows white BUS ONLY lettering on dark asphalt. The [2026 City aerial](../evidence/records/harvard-bridge-bus-paint.json) independently shows the gray surface, six right-turn arrows close to Memorial Drive and two BUS ONLY legends near stations 139 and 361. It also shows staggered lamps and long white buffers. These observations take precedence over the proposed coloring. The widths, emblem placement and Boston transition remain approximate.
* The [October 26, 2023 Streetsblog photos](https://mass.streetsblog.org/2023/10/26/eyes-on-the-street-posts-replace-cones-on-mass-ave-bridge) show the [change from cones to white posts](../evidence/records/harvard-bridge-flexposts.json). The opening view toward Boston shows chevrons, yellow double lines, a low round roadside rail, dark outer fencing and a lamp with a curved brace. The reverse view behind the workers shows the concrete footway and post bases. These take precedence over the earlier cones. There are no corresponding bridge lamps in the walk light points. Their design, spacing and stagger are approximated. The drawing replaces generic fence instances within the deck strip only.
* [MIT’s account of the measurement](https://news.mit.edu/2026/mit-media-unpack-my-cambridge-president-sally-kornbluth) gives the 1958 origin and the 364.4 figure. The [July 2024 photograph](../evidence/records/harvard-bridge-smoot.json) places the camera near the Cambridge end on the east side. The terminal mark is redrawn in the observed colors and shifted onto the sidewalk. Other interval marks are omitted. No claim is made about the latest repainting.
* The [2021 photo published with the 2022 account](https://mass.streetsblog.org/wp-content/uploads/sites/16/2022/10/MassAveBridgeConeProtectedBikeLane.jpg?w=1024) shows the stepped Prudential silhouette and a slender curved tower to its right. The 2023 view closer to Boston shows trees, red masonry, projecting bays and a traffic signal beyond the water. The far shore uses simplified silhouettes with compressed rendering depth. Building positions, crowns and window grids are artistic estimates. No Boston address or business is assigned.

## Limits and checks

All references above were checked December 25, 2026. The geometry of the water surface comes from the existing City hydrography triangles. A shader places the ripple pattern visually below the eye. It does not measure river level or model bridge clearances. The slight rise near the far edge keeps the drawing clear of the land mask. Lamps, shadows, walkers, cyclists, vehicles, greenery and signal states are illustrative. The study contains no downloaded photographs.

Run `node --test viewer/avenue-bridge.test.mjs` and `python3 evidence/check.py` from the repository root. To compare visually, look south toward Boston from the middle of the crossing. Turn to face Cambridge, then compare the east sidewalk at the Memorial Drive end with the dated terminal mark. Switch to Geometry to inspect the original flat surface data.
