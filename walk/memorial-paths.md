# The Charles River ride and Cambridge sidewalks

The modeled ride follows the Cambridge bank of the Charles on the Dr. Paul Dudley White Path. It starts at Longfellow, passes MIT, crosses the approaches to Harvard Bridge and Boston University Bridge, continues by the River and Western Avenue bridges, passes Weeks and Anderson, then runs through Riverbend Park toward Gerry’s Landing. The final modeled point is on the riverside trail approaching the Eliot Bridge area. Bikes remain on the Cambridge side.

## Evidence and limits

City metadata and DCR presentation checked December 25, 2026. The [City bike network](https://www.cambridgema.gov/gis/gisdatadictionary/recreation/recreation_bikefacilities) dated April 1, 2026 identifies the named path. Several parts of that line follow the street edge. Simply using it for the front wheel would put riders on the curb. The [builder](memorial-paths.py) instead fits the network to the shapes of the actual [public footpaths](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_publicfootpaths) and [sidewalks](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_sidewalks). It uses [pavement markings](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_pavementmarkings) for the crossing bars and path dashes. City layer revision dates in the [street manifest](street-sources.json) are August 5, 2025 for the footpaths, February 13, 2026 for sidewalks and August 25, 2025 for paint. The data carry [Open Data Commons PDDL 1.0](https://opendatacommons.org/licenses/pddl/1.0/). Layer dates may postdate the underlying survey.

The [Massachusetts DCR September 2025 presentation](https://www.mass.gov/doc/memorial-drive-improvements-phase-iii-meeting-presentation-992025/download#page=5) shows the rebuilt path near MIT with yellow paint and a second, buff pedestrian surface along the river on page 5. Page 7 shows narrower, aged pavement with bare shoulders near Riverbend. Those photographs guide the differences in color, grain, pavement seams, edge wear and foliage. The model keeps the mapped road and sidewalk arrangement at Riverbend. The lane reduction and wider paths on page 15 are a proposal. The [Phase III project page](https://www.mass.gov/info-details/memorial-drive-greenway-improvements-phase-iii) describes ongoing work. Construction staging, diversions, recent changes, special-event closures, access rules and real-world riding conditions are outside the simulation.

## Geometry and drawing

- Three connected polylines from the City bike network, zero-based records 508, 258 and 447, establish the direction and course. The generator samples them every four feet. Selected offsets from the road axis disambiguate parallel paved and pedestrian tracks. Transverse cuts across the path polygons estimate the center and width. Smoothing makes the bends rideable. Widths in the game range from 6½ to 11 feet.
- The route crosses six surface road sections, including the two sides of the Boston University Bridge junction. Paint is clipped from mapped polygons, with estimated colors. The game places the crossing surfaces slightly above the street for visibility. Longfellow passes overhead. At Broad Canal the flat path and illustrative rail continue over mapped water. At Massachusetts Avenue the bike stays on the surface while cars use the lower roadway. All crossings are simplified for the ride.
- The generated course is about 21,386 ft long. Its 4,257 points correspond to progress on the drive, with their own travel distances. The renderer adds about 50 feet of deck behind the starting gate for the camera. Heights, slopes, material boundaries, pavement texture, joints, the railing and the exact curve through junctions are drawing choices.
- The [extract](memorial-paths.json) stores bike points as east, north and height in US survey feet from (761000, 2963000) in EPSG 2249. Widths and crossing stations are in feet. Paving rings store east, north and street station in tenths of feet with hole indices. Paint rings use hundredths of feet. The Walk exclusion list gives tree or light coordinates in tenths of feet within 6½ feet of the bike course.
- The [renderer](../viewer/memorial-paths.mjs) returns a single group. Hide it for a direct comparison against the existing base layers. It leaves the parcel and building sources unchanged.

## Rebuild and check

From the repository root, after generating the street, route and ground data, use the project Python and viewer dependencies.

```sh
python3 walk/memorial-paths.py --fetch
python3 walk/memorial-park.py --fetch
python3 walk/memorial-fences.py
node --test viewer/memorial-{paths,park,fences}.test.mjs
```

For the first command, offline builds accept `--raw /path/to/archives` with the [City bike archive](https://gis.cambridgema.gov/download/shp/RECREATION_BikeFacilities.shp.zip) saved as `RECREATION_BikeFacilities.zip`. The generator checks the uncompressed SHP hash. It checks for a simple continuous line, separation from the car line, six crossing sections and coverage by mapped paving or road surfaces. The geometry test checks the whole line against opaque triangles of the road, railings, park, fences and western bridge models in a corridor 5.7 ft wide between heights 0.55 and 7.7 ft. It checks the rendered scene only.
