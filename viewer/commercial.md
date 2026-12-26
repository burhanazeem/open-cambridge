# Commercial buildings in Walk

Try [179 Brookline St](../walk.html?light=day#F_762656_2956334~roof~row-3981), [290 Binney St](../walk.html?light=day#F_767676_2958560~roof~row-17973) or [585 Kendall St](../walk.html?light=day#F_768990_2957973~roof~row-17977). Use Illustrated for the study and Geometry for the City record. A building may share an address with other structures. Shop windows, entrances and finishes are illustrations. The model makes no claim about a current tenant.

## Selection

All rows refer to **cambridge-2026-12-23**. Checked December 26, 2026. Coordinates are Massachusetts Mainland State Plane EPSG 2249 in US survey feet relative to (761000, 2963000).

* The [City of Cambridge CDD FY2027 land use dictionary](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_landusefy2027) defines the parcel categories. The screen includes Commercial, Mixed Use and Industrial, explicit Residential with Ground Floor Commercial even when the broader category says Residential, parking garages (336) and medical offices (342). It considers City building footprints classified as BLDG. It excludes outbuildings, parking lots, trailers and detached signs. A parcel classification can apply to several wings or subsidiary buildings.
* [FY2027 parcels](https://www.cambridgema.gov/gis/gisdatadictionary/assessing/fy2027/assessing_parcelsfy2027), [building footprints](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_buildings) and [all parcel overlaps](../data/building-parcel-overlaps.csv) provide the crosswalk. The [builder](commercial.py) checks snapshot, source row, building ID, every parcel GlobalID and its location ID and footprint share. Of 1,371 footprints with a positive overlap, 1,221 have a uniquely linked qualifying primary parcel and over half their total area on qualifying parcels. The remaining 150 are held out. The renderer holds out nine rows with shared sites or special models, leaving 1,212 candidates. Dedicated district designs take priority where active.
* The [City assessment database](https://data.cambridgema.gov/Assessing/Cambridge-Property-Database-FY2016-FY2027/eey2-rv59) and [assessment links](../walk/FACADES.md) supply available material, style, age, stories and roof hints. [City and CyberCity 3D meshes](https://www.cambridgema.gov/gis/3d/3ddata/buildngmodelobj) determine the wall and roof planes. See [model dates and limits](../walk/MESHES.md). The dates of assessment, mesh capture and construction can differ.
* [Cambridge food establishment permits](https://data.cambridgema.gov/Inspectional-Services/Food-Establishment-Permits/iect-ma2e) supply one additional cue. The [local permit snapshot](../data/storefronts.json) was checked December 25, 2026 and includes issue dates from September 25, 2025. Only stationary permits in the places collection with the same row and primary location ID and at least 85% primary footprint overlap count. 356 qualifying rows have at least one. The renderer receives a boolean and never displays a business name. A permit could be for a cafeteria. It cannot turn an office or a lab into a retail property.
* [City storefront improvement guidelines](https://www.cambridgema.gov/-/media/files/cdd/econdev/smallbusiness/fy23storefrontimprovementprogramguidelines_cdd.pdf#page=3), FY23 section III A.4–9, informed the shop details. [Rooftop equipment and solar panels](commercial-roofs.md) use separate 2018 surveys, with an independent fit test on the waterfront meshes.

## Illustration

Small fronts have recessed glass, door hardware, shop lighting, transoms and projecting awnings. The planner checks the named street, parcel match, continuous wall backing and sidewalk clearance when choosing a new doorway. Mixed-use wings can retain all housing openings and receive corner piers and a bracketed cornice. Larger buildings use their existing triangles and room textures with curtain-wall framing, masonry trim, entry canopies or garage screens. The Avenue retains its named storefronts. Other wall planes and compatible roof surfaces can receive details independently. The four-street pilot, Harvard Square, district studies and Memorial Drive use dedicated renderers.

The City supplies neither a height nor a matched mesh on these three rows. Their illustrated forms require the exact building and primary lot. No municipal record changes.

| Walk building | Public description | Display choice |
| --- | --- | --- |
| 30 Hampshire St · 568-7 · 17891 | [Architect](../evidence/records/hampshire-30-stories.json) gives four stories at 15 ft | The district study takes priority. With districts off, the fallback estimates 60 ft and omits the exhaust stack. |
| 290 Binney St · 591-3 · 17973 | [Planning Board](../evidence/records/binney-290-planned-height.json) gives 250 ft and up to 17 floors. [BXP](../evidence/records/binney-290-stories.json) later reported 16 stories in service. | The [district study](../walk/NEIGHBORHOOD-EAST.md#17973--591-3--290-binney) and the fallback both use a 250 ft planned height with 16 stories. The surveyed peak is unknown. |
| 585 Kendall St · 620-4 · 17977 | [Developer and City address crosswalk](../evidence/records/kendall-585-height.json) give 250 ft, 16 stories and three curved tiers. The parcel label is 315 Kendall St. | The [district study](../walk/NEIGHBORHOOD-EAST.md#17977--620-4--585-kendall-and-the-platform) uses a 292.5 ft parapet from the proposed elevations. With districts off, the fallback uses the developer’s 250 ft description and estimates the upper setbacks. The developer gives no elevation datum. Neither figure is a surveyed peak. |

## Rebuild

Run from the project root with Python 3.13 and Node 24. See the [roof builder](commercial-roofs.md#reproduction) for the two archived survey inputs. Use a temporary directory for the optional screening and standard-renderer audit files.

```sh
python3 viewer/commercial.py --check
node --test viewer/commercial*.test.mjs
node viewer/coverage.cjs --check
```

To regenerate the index, omit `--check`. Add `--audit path.json` to export the full overlap screen, including excluded rows. After regenerating the roof fit, rebuild with `python3 street_build.py` and `node viewer/coverage.cjs`. The option `--commercial path.json` records which components the standard close-up renderer emits. That audit isolates a building at its center and cannot determine whether a separate street or campus scene owns it in Walk. Use the scene's actual illustrated view for visual review. [Street coverage](../COVERAGE.md) documents the CSV counts.
