# North and West Cambridge at street level

The numbers below identify building rows in the December 23, 2026 snapshot. [Wall selections and building IDs](../viewer/neighborhood-west.mjs) use local feet. These illustrations leave the municipal footprints, measured roofs, parcel links and walking solids intact. The Geometry view omits the drawings. I checked the references on December 26, 2026. The City's Assessing photographs are undated unless otherwise indicated. They can show an earlier use. Colors, porch depths, window divisions, signs and landscaping are estimates. No photographs are distributed with the art.

## Porter and Russell

- **12333**. [Cambridge Fire Department, June 24, 2024](https://www.cambridgema.gov/cfd/news/2024/06/station4june24%2C2024) shows the front on Mass Ave at Station 4. The doors, inset panels and strip of windows use the actual split in the stepped wall. **12326** keeps the stepped roofline at Russell Apartments. The [City list, p. 16](https://www.cambridgema.gov/-/media/files/cdd/climate/beudo/2021beudo/2021_coveredproperties_maplotprocessed.pdf#page=16) gives the parcel number as 2060 and the street number as 2050 for building 87-3. Walk uses the street number on the sign.
- On the [neighboring site's existing conditions sheets, pp. 7 and 33](https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/ahoreview/92072massave/2072massave_aho_vol2_revised.pdf#page=7), the brick end of **12326** facing 2072 is blank. Around the corner the garden elevation has groups of narrow and wide windows, with a lighter upper wall. The model estimates spacing, vents and the partly obscured lower bays. See the [garden view](../evidence/records/russell-garden.json) and [address record](../evidence/records/russell-address.json).
- **16833 and 18176**. The two adjoining lots at Russell have separate footprints but the same 83-foot fallback and no individual roof meshes. The [corner photograph](https://www.cambridgema.gov/propertydatabase/14731) is particularly useful for seeing both together. It shows a low stone-trimmed brick section beside a taller corner storefront. Only the automatically colored façade on 18176 gives way to a studied one here. A future named Mass Ave study takes priority.
- **18058, 18056, 18057, 18063, 18062, 18060, 18061 and 18059**. Each house retains its own selection ID, wall width and approach. The former level 41.8-foot extrusions used the roof height for every wall. The illustrated upper floor steps back about seven feet and climbs from the lower eaves at 17.5 feet to a shared ridge near 41 feet. **12558, 12523 and 12543** show the copper-colored roofs, enclosed porch and cream siding on Russell.
- **11847, 11904, 11843, 11908 and 11906**. Upland Road. I used the dark red gable, masonry entry, projecting bays and stacked verandas in the exterior photos. **11790** keeps the paired gables on Mount Vernon. **16824 and 11997** show the masonry arch and red doors on Porter.

At **16833** the shorter offsets carry the upper windows and trim of the long side. Their dimensions and spacing are illustrative.

### Roof checks

[USGS MA Central Eastern 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/ept.json). I compared building returns 2.5 feet inside the footprints against median ground within a 35-foot exterior band. The 95th percentiles were 41.9 and 43.9 feet at 2101 and 2107. The drawings use eaves at 31.8 and 33.2 feet and high points at 41.55 and 44.21 feet. On the courtyard row the same check found 40.7, 40.1 and 40.6 feet on 18058, 18059 and 18062. Individual points can include equipment, trees and reconstruction artifacts. The illustrated slopes are approximate. The replacement is conditional on the original height, ID, type and lack of a City mesh.

## Elmwood

**7965 · 306-16 · 33 Elmwood Avenue.** The 1767 house, a National Historic Landmark, joins the garage and stable already drawn across its court. The City's 2010 model supplies the main house, hipped roof, gambrel wing and dormers. That model closes the north porch and caps it and the southwest wing at the top of their railings. The illustration opens the porch and lowers both roofs to 16.4 ft. The [USGS lidar of spring 2021](https://www.fisheries.noaa.gov/inport/item/69417) has them at 16.2 ft, and it also gives the chimney on the wing. The [state's 2025 aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery) shows the line of each balustrade.

Photographs checked on 2026-12-31. None is stored in the project.

- Midnightdreary, [November 2008](https://commons.wikimedia.org/wiki/File:Elmwood-Fall08.jpg) and [26 December 2008](https://commons.wikimedia.org/wiki/File:Elmwood-Winter08.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/): the east front, balustrades, chimneys, steps, yews and lamp posts. Front heights and spacing were read from the first, scaled to the City model.
- Daderot, [5 September 2005](https://commons.wikimedia.org/wiki/File:Elmwood,_Cambridge,_Massachusetts.JPG), CC BY-SA 3.0: the porch and doorway.
- Magicpiano, [January 2013](https://commons.wikimedia.org/wiki/File:Elmwood_with_outbuildings.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): the gambrel wing and the court.
- [Detroit Company, about 1900](https://commons.wikimedia.org/wiki/File:Elmwood_DetroitCompany.jpg), public domain, and [a 1914 book plate](https://commons.wikimedia.org/wiki/File:James_Russell_Lowell_House,_Cambridge.jpg), no known restrictions: the porch columns and front before the shutters came off.

The south, west and wing windows, the porch doors and all side steps are estimated. The survey shows the lawn beside the house about 2.6 ft higher than Walk's ground, so the stone foot is drawn taller than it looks in life. The garden balustrade south of the house and the brick walk are left out. Movement and the Geometry view are unchanged.

## Lovell Block

The Lovell Block at 1853 Massachusetts Avenue (row 11834) is an 1882 brick
commercial building. It keeps the City's 2010 walls and roof. The 2021 lidar
adds what that model lacks: the raised middle parapet, 44.5 feet above the
base, its two piers, and the billboard on the north side of the roof.

Three photographs guide the drawing: Daderot, 2010 (public domain); Xiao23,
2013 (CC BY-SA 3.0); and Beyond My Ken, 2017 (CC BY-SA 4.0). They show the
avenue front and the south side. Shop names are the ones in the 2017 photograph,
not a current directory. The billboard face is blank. Windows on the north and
back walls are estimated.

The avenue draws generic storefronts on commercial buildings it has no design
for. `drawnElsewhere` in `viewer/avenue.mjs` exempts this row.

## The Montrose

The Montrose at 1648 Massachusetts Avenue (row 10007) is a six-story apartment
house. The City model, which matches the 2021 lidar at the roof, carries the
walls straight down from the edge of the cornice and squares off the two front
bays. The near display keeps that roof and sets the buff-brick walls about two
feet back beneath it, with canted bays. The footprint, picking, movement and
Geometry still use the City model.

Daderot's 2010 photograph (public domain) shows the avenue front and the south
side. Heights of the floors, belts and doorway were scaled from it. The north
side mirrors the south. The red-brick wing behind keeps the City's walls, and
its windows are estimated. `drawnElsewhere` in `viewer/avenue.mjs` exempts this
row from the avenue's generic storefronts.

## The Lowell

Row 8638 is the Lowell, wooden apartments of 1900 at 33 Lexington Avenue. The drawing is in [neighborhood-the-lowell.mjs](../viewer/neighborhood-the-lowell.mjs).

- The City model gives the walls, bays and flat roof, 42 ft above the ground. The 2021 lidar shows the same outline and roof.
- [Daderot, 13 February 2010](https://commons.wikimedia.org/wiki/File:The_Lowell,_33_Lexington_Avenue,_Cambridge,_MA_-_pano-1.jpg), public domain, shows the whole Lexington Avenue front. It gives the scrolled pediments, Ionic pilasters, cornice, entrance, oval windows and porches. Heights are read from it with equal floors of 11.2 ft, which end at the City roof. The drawing contains no photographs. Checked on 2026-12-31.
- The City model fills the porches at both front corners. The drawing opens them 10 ft deep on all three floors. That depth, and the doors and windows inside, are estimated.
- The windows on the sides and back are estimated. The wooden decks behind the building are left out.

## Edward Dodge House

Row 9551 is the Edward Dodge House of 1878 at 70 Sparks Street. The drawing is in [neighborhood-edward-dodge.mjs](../viewer/neighborhood-edward-dodge.mjs).

- The City model gives the walls, turret, gables, chimney and roofs. The 2021 lidar shows the same outline and roof heights.
- [Daderot, 31 January 2010](https://commons.wikimedia.org/wiki/File:Edward_Dodge_House_-_70_Sparks_Street,_Cambridge,_MA_-_IMG_4034.JPG), public domain, shows the whole Sparks Street front. It gives the brick first floor, the shingles above, the arched porch, the leaded windows, the half-timbered gable and the turret windows. The drawing contains no photographs. Checked on 2026-12-31.
- The City model fills the porch. The drawing opens it between the floor and the eave.
- The City model carries the main roof about 2.6 ft too low over the second-floor bay. The near drawing raises that edge to the eave in the photograph.
- The small porch at the north corner is drawn as shaded arches on a solid wall. Its north side, the windows on the sides and back, and the shape of the front steps are estimated.

## Thomas Wentworth Higginson House

Row 9814 is the Thomas Wentworth Higginson House of 1880 at 29 Buckingham Street. The drawing is in [neighborhood-higginson.mjs](../viewer/neighborhood-higginson.mjs). It contains no photographs. Sources were checked on 2026-12-31.

- The City model gives the walls, dormers, roofs, chimney and garage wing.
- [Daderot, 31 January 2010](https://commons.wikimedia.org/wiki/File:Col._Thomas_Wentworth_Higginson_House_-_29_Buckingham_Street,_Cambridge,_MA_-_IMG_4040.JPG), public domain, gives the street front, the present colors and the house number.
- The Historic American Buildings Survey photographs of the late 1960s, public domain, show [the porch corner and north side](https://commons.wikimedia.org/wiki/File:Thomas_Wentworth_Higginson_House_-_079925pv.jpg), [the entrance porch](https://commons.wikimedia.org/wiki/File:Thomas_Wentworth_Higginson_House_-_079926pv.jpg) and [an older view of the front](https://commons.wikimedia.org/wiki/File:Thomas_Wentworth_Higginson_House_-_079929pv.jpg). They give the lattice, the garden arch and the tall stair window.
- The City model fills the corner porch. The drawing opens it to the street and to the garden.
- The porch depth, the south side, the back, the dormer windows and the garage door are estimated.

## Mary Fiske Stoughton House

Row 8104 is the Mary Fiske Stoughton House, designed by H. H. Richardson, at 90 Brattle Street. The drawing is in [neighborhood-stoughton.mjs](../viewer/neighborhood-stoughton.mjs). It contains no photographs. Sources were checked on 2026-12-31, and all are public domain.

- The City model gives the walls, turret, roofs, dormers and the wide west chimney.
- Daderot, 31 October 2009, shows [the gable and turret](https://commons.wikimedia.org/wiki/File:Mary_Fisk_Stoughton_House_-_IMG_1721.jpg) and [the garage wing](https://commons.wikimedia.org/wiki/File:Mary_Fisk_Stoughton_House_-_IMG_1717.jpg). These give the present colors, the leaded windows and the garage door.
- [George M. Cushing, October 1967](https://commons.wikimedia.org/wiki/File:Mary_Fiske_Stoughton_House,_90_Brattle_Street,_Cambridge_(Middlesex_County,_Massachusetts).jpg), for the Historic American Buildings Survey, and [a view from before 1900](https://commons.wikimedia.org/wiki/File:StoughtonHouse.jpg) show the turret finial, the porch and the broad windows with clipped corners.
- The City model fills the porch between the turret and the garage wing. The drawing opens it.
- The City model leaves out two brick chimneys. The drawing places them from the 2009 photograph and the aerial photograph. Their heights are estimated.
- The porch depth, its door and window, the Ash Street side, the west side and the back are estimated. The vines, pergola and front gate are not drawn.

## St. John the Evangelist

**13060**. The [Mass Ave elevation](https://commons.wikimedia.org/wiki/File:St._John_the_Evangelist_R.C._Church_North_Cambridge_Massachusetts.jpg), [oblique view](https://commons.wikimedia.org/wiki/File:Cambridge_MA_St_Johns_Roman_Catholic_Church.jpg) and [tower detail](https://commons.wikimedia.org/wiki/File:St._John_the_Evangelist_Church_tower,_Cambridge,_Massachusetts.jpg) in Wikimedia Commons show the five arches with three tall green entrances, pale patterned frieze, colored roundel and doubled belfry openings. The drawings simplify the ornament. Individual treads clear the inclined City mesh. **12987** uses the parish house front, paired arches and lawn board in its own City photograph. Lettering is abbreviated.

The [2017 photograph by Beyond My Ken](https://commons.wikimedia.org/wiki/File:St._John_the_Evangelist_R._C._Church_Parish_House_North_Cambridge_Massachusetts.jpg) shows three pairs of windows on the right side of **12987**. A pale diamond sits between the small arches above each lower pair. The upper windows share a sill. The [source note](../evidence/records/parish-house-paired-arches.json) identifies the visible wall. The opposite side and rear bays are estimates. The low wings of **13060** use smaller arched lights fitted below their own eaves. Their spacing and stonework are illustrative.

## Between Russell and Rindge

At **12860, 12942 and 13150** the side and rear windows follow the painted trim and floor levels of the Mass Ave drawings. Their spacing is estimated. The porch and covered walk stay at the street. Where another building or wing meets the wall, the window run stops.

- **12730, 12802 and 12826**. The photographs show three distinct treatments at 2200, 2218 and 2222 Mass Ave. I followed the iron balustrade and three dormer windows at 2200. The [Cambridge Office for Tourism listing](https://cambridgeusa.org/listings/a-cambridge-house-inn/) gives the inn's address. Its shaded porch has an open railing between the columns. The path meets the gap between the two hedges. The sign, door finish and private shrubs are illustrative. The next house has two small gables above the street windows and an enclosed porch.
- **12830 and 12860**. The red arch at 2203 sits under the upper bay. It uses the existing narrow wall and both chamfers. On 2211, the enclosed porch projects beyond the left bay and the front path connects to the sidewalk.
- **12942**. The red guesthouse canopy turns from the steps toward the side of the property. I estimated the path and the position of a pedestrian opening at 2240. The opening affects only the illustrated copy of the middle of the second span of fence 7835, where the line runs across the entire front to the neighboring shop. The fascia uses a short generic label.
- **13150**. The corner photo shows a red awning and enclosed outdoor seating under a stepped roof. I left off the restaurant name given the [October 2026 closure announcement reported by NBC Boston](https://www.nbcboston.com/entertainment/food-drink-nightlife/decades-old-middle-eastern-restaurant-in-cambridge-shutting-down-heres-why/4040211/). The storefront represents the earlier street view.

## The edges of Huron Village

The earlier studies of Formaggio Kitchen, the bookstore and the intervening shops stay in place. I matched the houses on each approach to the City's exterior photos and fitted trim to their surveyed bays, porches and gable vertices.

- **9812, 9821 and 9837**. The clipped roof at 390, dark shingle wall with two open porches at 386 and cream gable with the offset entrance at 382 face the very shallow sidewalk setback. Stair lengths stop at the walk.
- **9942 and 9974**. The three levels of the angled green bay and the enclosed upper porch under a gambrel roof differ from the mostly open porches across the street. Paths use gaps in the existing front fences.
- **10004 and 10009**. The blue gable and pale green gambrel on the north side of Huron use different slopes and bay depths. **9921 and 9925** have similar roof profiles, but the photos show a red double porch at one and gray siding, dark shutters and an exposed balcony at the other. The 324 Huron view is marked February 2020. The stairs and hedges are estimated within the narrow front yards.
- **9919, 9922 and 9918**. The front gables on the first pair sit off center. The porticos and three-window groups extend from the rectangular wall. At 306 the image marked July 2020 shows a deep balcony over the front entry. The drive remains open. **10081** uses the two arched doors, stone window caps and basement grille rhythm along 271 Huron.

## Rindge Towers

**12784, 12656 and 12788.** The three towers at 400 and 402 Rindge Avenue keep their City meshes, dated 2010-04-14, with every roof and shaft where the City has it. One plan serves all three. The middle tower, 12784, is turned end for end, so its stair shaft faces west.

* One long wall has 18 columns of windows in three repeating groups of six. The third and fourth in each group are wide. I measured their spacing in the [state's 2025 aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery), which leans far enough to show the whole east face of the middle tower.
* The opposite wall has 16 columns on either side of a stair shaft with one narrow light to a floor. [Hertz1888, 24 March 2015](https://commons.wikimedia.org/wiki/File:Rindge_Towers_-_March_2015.JPG), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and [Daderot, 31 July 2010](https://commons.wikimedia.org/wiki/File:Mayor_Danehy_Park_-_Cambridge,_MA_-_IMG_0216.JPG), public domain, show this order on two towers. They also show the blank ends, the small windows beside each end shaft and the roof fence.
* Windows repeat every 8.6 feet down the aerial, which gives 22 rows.
* The bowed blue-green canopy on the middle tower comes from the same aerial.

I checked these views on December 31, 2026. No open photograph shows the towers from close by. The window sashes, the louvers below them, the doors under the canopy and the plain ground level are estimates. Rooftop equipment on the west tower is left as the City's plain blocks.

## Fresh Pond

**10713**, the Walter J. Sullivan building at 250 Fresh Pond Parkway. The [Cambridge Water Department brochure, front cover](https://www.cambridgema.gov/-/media/files/waterdepartment/adminforms/waterbrochure.pdf#page=1) shows the stone arch, round lights above the curved window wall, the clock and the building from above. The [public reservation page](https://www.cambridgema.gov/water/freshpondreservation) places the clock facing the reservoir. [Building Design + Construction](https://www.bdcnetwork.com/home/article/55144328/aqua-pura) distinguishes the pond-side clock tower from the taller main entrance tower. The [2025 public tour poster](https://www.cambridgema.gov/-/media/files/waterdepartment/freshpondreservation/programs/2025/wtptour2025poster.pdf) shows the large tower profile. The City exterior photo is a check on the brick and trim. Only the exterior is drawn. The dial is fixed, the long side elevations are approximate and the other building on the lot retains its previous appearance.

## City exterior photograph index

Cambridge Assessing Department, exterior image at the top of each linked record. Each map and lot comes from the largest footprint overlap. The notes above take precedence on shared lots.

| Row | Building ID | Map and lot | Property photograph |
| --- | --- | --- | --- |
| 12333 | 82-13 | 181-52 | [PID 14751](https://www.cambridgema.gov/propertydatabase/14751) |
| 18176 | 74-4 | 181-38 | [PID 14731](https://www.cambridgema.gov/propertydatabase/14731) |
| 12326 | 87-3 | 200-90 | [PID 16988](https://www.cambridgema.gov/propertydatabase/16988) |
| 18058 | 72-10 | 181-203 | [PID 14790](https://www.cambridgema.gov/propertydatabase/14790) |
| 18056 | 72-11 | 181-202 | [PID 14789](https://www.cambridgema.gov/propertydatabase/14789) |
| 18057 | 72-12 | 181-201 | [PID 14788](https://www.cambridgema.gov/propertydatabase/14788) |
| 18063 | 72-14 | 181-200 | [PID 14787](https://www.cambridgema.gov/propertydatabase/14787) |
| 18062 | 72-15 | 181-199 | [PID 14786](https://www.cambridgema.gov/propertydatabase/14786) |
| 18060 | 72-16 | 181-198 | [PID 14785](https://www.cambridgema.gov/propertydatabase/14785) |
| 18061 | 72-17 | 181-197 | [PID 14784](https://www.cambridgema.gov/propertydatabase/14784) |
| 18059 | 72-19 | 181-196 | [PID 14783](https://www.cambridgema.gov/propertydatabase/14783) |
| 12558 | 72-20 | 181-189 | [PID 14780](https://www.cambridgema.gov/propertydatabase/14780) |
| 12523 | 74-17 | 181-39 | [PID 14739](https://www.cambridgema.gov/propertydatabase/14739) |
| 12543 | 74-12 | 181-40 | [PID 14740](https://www.cambridgema.gov/propertydatabase/14740) |
| 11847 | 119-5 | 177-46 | [PID 14260](https://www.cambridgema.gov/propertydatabase/14260) |
| 11904 | 109-18 | 178-92 | [PID 14518](https://www.cambridgema.gov/propertydatabase/14518) |
| 11843 | 119-6 | 177-45 | [PID 14247](https://www.cambridgema.gov/propertydatabase/14247) |
| 11908 | 109-16 | 178-93 | [PID 14519](https://www.cambridgema.gov/propertydatabase/14519) |
| 11906 | 109-17 | 178-94 | [PID 14526](https://www.cambridgema.gov/propertydatabase/14526) |
| 11790 | 119-14 | 177-78 | [PID 14451](https://www.cambridgema.gov/propertydatabase/14451) |
| 16824 | 110-4 | 178-80 | [PID 14510](https://www.cambridgema.gov/propertydatabase/14510) |
| 11997 | 110-6 | 178-34 | [PID 14478](https://www.cambridgema.gov/propertydatabase/14478) |
| 13060 | 56-3 | 196-163 | [PID 16549](https://www.cambridgema.gov/propertydatabase/16549) |
| 12987 | 56-1 | 196-164 | [PID 16548](https://www.cambridgema.gov/propertydatabase/16548) |
| 12802 | 62-2 | 198-28 | [PID 16590](https://www.cambridgema.gov/propertydatabase/16590) |
| 12826 | 62-1 | 198-27 | [PID 16589](https://www.cambridgema.gov/propertydatabase/16589) |
| 12730 | 62-8 | 198-98 | [PID 16655](https://www.cambridgema.gov/propertydatabase/16655) |
| 13150 | 45-21 | 182-8 | [PID 14800](https://www.cambridgema.gov/propertydatabase/14800) |
| 12942 | 56-6 | 196-109 | [PID 16492](https://www.cambridgema.gov/propertydatabase/16492) |
| 12860 | 57-13 | 182-65 | [PID 14847](https://www.cambridgema.gov/propertydatabase/14847) |
| 10004 | 197-30 | 233-165 | [PID 19786](https://www.cambridgema.gov/propertydatabase/19786) |
| 10009 | 197-31 | 233-164 | [PID 19785](https://www.cambridgema.gov/propertydatabase/19785) |
| 9921 | 234-8 | 237-32 | [PID 20156](https://www.cambridgema.gov/propertydatabase/20156) |
| 9925 | 234-5 | 237-33 | [PID 20157](https://www.cambridgema.gov/propertydatabase/20157) |
| 9919 | 234-7 | 237-71 | [PID 20178](https://www.cambridgema.gov/propertydatabase/20178) |
| 9922 | 234-4 | 237-72 | [PID 20179](https://www.cambridgema.gov/propertydatabase/20179) |
| 9918 | 234-6 | 237-56 | [PID 20167](https://www.cambridgema.gov/propertydatabase/20167) |
| 10081 | 215-9 | 232-10 | [PID 19598](https://www.cambridgema.gov/propertydatabase/19598) |
| 9974 | 225-13 | 234-67 | [PID 19889](https://www.cambridgema.gov/propertydatabase/19889) |
| 9837 | 238-4 | 236-148 | [PID 20151](https://www.cambridgema.gov/propertydatabase/20151) |
| 9821 | 238-5 | 236-42 | [PID 20094](https://www.cambridgema.gov/propertydatabase/20094) |
| 9812 | 238-6 | 236-41 | [PID 20093](https://www.cambridgema.gov/propertydatabase/20093) |
| 9942 | 225-17 | 234-168 | [PID 19967](https://www.cambridgema.gov/propertydatabase/19967) |
| 12830 | 57-16 | 182-74 | [PID 14857](https://www.cambridgema.gov/propertydatabase/14857) |
| 10713 | 96-4 | 266-34 | [PID 21702](https://www.cambridgema.gov/propertydatabase/21702) |

## Mount Auburn Cemetery gateway

The [entrance on Mount Auburn Street](../walk.html#F_752108_2961950~row-1052) is row 1052, an outbuilding with no parcel. The City's 2018 model and the [state's 2025 aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery) agree on its outline. The drawing is in [neighborhood-auburn-gate.mjs](../viewer/neighborhood-auburn-gate.mjs).

**Measured.** The City model gives the outline of the cornices and their heights: 24.7 ft over the passage, 13.2 ft on the lodges and 11.1 ft between them. The [USGS lidar of spring 2021](https://www.fisheries.noaa.gov/inport/item/69417) matches. The model fills the passage and both porches. The near display replaces it with open blocks. The City mesh, footprint, picking and movement stay as they were.

**What the photographs show.** Checked on 2026-12-31. The drawing contains no photographs.

- [Historic American Buildings Survey MA-1216, thirteen views by Jack E. Boucher](https://commons.wikimedia.org/wiki/Category:Main_gate_of_Mount_Auburn_Cemetery), public domain. Commons gives the date as December 12, 1987, with a query. They show all sides, the winged sun, both inscriptions, the porch columns and the spear-topped fence.
- [Swampyank, 2008](https://commons.wikimedia.org/wiki/File:Mount_Auburn_Cemetery_Entrance_gate.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), shows the cemetery side in color and the rear inscription.

**Fences.** Fence lines 6358 and 8631 keep their mapped positions. Walk had given them its ordinary low fence, and 8631 came out as white pickets. The photographs show tall black iron on both.

**Estimated.** The main piers are 4.1 ft thick, inferred from the overhang of the cornice. The depth of the porches, the fence height and the size of the carving are also read from the photographs. The two iron turnstiles beside the lodges are not drawn.

## Cooper-Frost-Austin House

The [house at 21 Linnaean Street](../walk.html#F_758327_2965409~row-11080) is row 11080, parcel 224-100. The City's address list gives 17 Linnaean. The drawing is in [neighborhood-cooper-frost-austin.mjs](../viewer/neighborhood-cooper-frost-austin.mjs).

**Measured.** The City model, dated 2010-04-14, supplies the saltbox roof, the chimney, the rear ell and the angled shed. It leaves out the front vestibule. The [USGS lidar of spring 2021](https://www.fisheries.noaa.gov/inport/item/69417) shows the vestibule between 17.7 and 28.3 ft along the 42.3 ft front, 5 ft deep at the eaves. The [state's 2025 aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery) places the rail fence and the gap at the front walk.

**What the photographs show.** Checked on 2026-12-31. The drawing contains no photographs.

- Daderot, 8 September 2018, CC0, shows the [front](https://commons.wikimedia.org/wiki/File:Cooper-Frost-Austin_House_-_Cambridge,_MA_-_DSC05599.jpg) straight on and the [east gable](https://commons.wikimedia.org/wiki/File:Cooper-Frost-Austin_House_-_Cambridge,_MA_-_DSC05602.jpg) with its overhang.
- [Fletcher, 25 April 2020](https://commons.wikimedia.org/wiki/File:Cooper-Frost-Austin_House,_Front_View.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), shows the arched shed, the west gable, the vestibule's side window and the sign.
- Daderot, 2005, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), shows the [door](https://commons.wikimedia.org/wiki/File:Cooper-Frost-Austin_House,_Cambridge,_Massachusetts_-_front.JPG) and the [back slope and ell](https://commons.wikimedia.org/wiki/File:Cooper-Frost-Austin_House,_Cambridge,_Massachusetts_-_rear.JPG).
- Bostonian13, 20 June 2013, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), shows the [front](https://commons.wikimedia.org/wiki/File:Cooper_Frost_Austin_House.jpg) and the [northeast corner](https://commons.wikimedia.org/wiki/File:Cooper_Frost_Austin_House_2.jpg).
- [John Phelan, 16 June 2010](https://commons.wikimedia.org/wiki/File:Gardens_at_the_Cooper-Frost-Austin_House,_Peabody,_Cambridge_MA.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), shows the east pickets.

**Fence.** The first five lengths of fence line 16237 are drawn as white pickets. The rest of that line keeps Walk's ordinary fence.

**Estimated.** The 9 inch overhang, the skylight positions, the fence heights, the place of the sign and the height of the vestibule. The marker shows lines in place of its text.

## Hooper-Lee-Nichols House

**8798 · 264-46 · 159 Brattle Street.** History Cambridge's headquarters, begun in 1685. The City's 2010 model supplies the three-story house, the side porch and the gabled wing behind. The vestibule at the front door is in the City outline but not in the model, so its plan comes from the outline (11.2 by 4.9 ft). The [USGS lidar of spring 2021](https://www.fisheries.noaa.gov/inport/item/69417) gives the chimney's place and height and checks the roof. The [state's 2025 aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery) shows the parapet's return over both gables.

Photographs checked on 2026-12-31. None is stored in the project.

- Midnightdreary, [26 December 2008](https://commons.wikimedia.org/wiki/File:HooperLeeNichols-Dec08.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/): window spacing and heights, parapet, vestibule and chimney. Front measurements were read from this view, scaled to the City model.
- Daderot, [5 September 2005](https://commons.wikimedia.org/wiki/File:Hooper-Lee-Nichols_House,_Cambridge,_Massachusetts.JPG), CC BY-SA 3.0: door, pilasters, shutters and quoins.
- Kbxyz, [2019](https://commons.wikimedia.org/wiki/File:2019-HLN-House-exterior-Lara-Kimmerer.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): current colors, the pink stucco west end and the screened porch.
- Leon H. Abdalian, [31 July 1930](https://commons.wikimedia.org/wiki/File:Lee-Nichols_House,_1660,_159_Brattle_St._and_Kennedy_Road,_Cambridge,_Mass._-_DPLA_-_a1eb9ebae208c4ca839c9117ba635fd9.jpg), public domain: the west end and its two window columns behind the stucco.

The east side, the back, the wing's windows and the planting are estimated. The gateposts and picket fence on Brattle Street and the brick walk are not drawn. Movement and the Geometry view are unchanged.

## Oliver Hastings House

**8507 · 288-12 · 101 Brattle Street.** A National Historic Landmark of the 1840s beside Longfellow House. The City's 2010 model supplies the walls, roofs and four chimneys, but fills the curved front porch and the small east porch with solid wall. The illustration opens both. The bow's roof curve is fitted to the City outline. The [USGS lidar of spring 2021](https://www.fisheries.noaa.gov/inport/item/69417) puts the porch canopy at about 26 ft, reaching about 7.5 ft from the wall, and confirms the attic and east porch roofs.

Photographs checked on 2026-12-31. None is stored in the project.

- Daderot, [31 March 2007](https://commons.wikimedia.org/wiki/File:Oliver_Hastings_House_(Cambridge,_MA).JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/): columns, ironwork, canopies, colors and chimneys. Front heights were read from this view, scaled to the City model.
- Sokoljan, [undated](https://commons.wikimedia.org/wiki/File:Cambr_Brattle_Hastings_house_CIMG0653.JPG), CC BY-SA 3.0: a nearly straight view that places the columns and doorway.
- Unknown author, [undated](https://commons.wikimedia.org/wiki/File:Oliver_Hastings_House_(Cambridge,_MA)_-_date_unknown.jpg), public domain: the doorway and the east porch.
- Leon H. Abdalian, [October 1920](https://commons.wikimedia.org/wiki/File:103_and_105_Brattle_Street,_near_Longfellow_House_-_DPLA_-_f6dfa7dd958e900b710e59e4d295c945.jpg), public domain: the east wing's bow.

The depth of the curved wall behind the columns, the iron pattern, the west side, the back and the planting are estimated. The survey shows a terrace about 2.5 ft higher than Walk's ground at the front, so the granite base and steps are drawn taller than they look in life. Movement and the Geometry view are unchanged.
