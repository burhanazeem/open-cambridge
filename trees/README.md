# Cambridge street trees

[Find a tree](https://burhanazeem.github.io/open-cambridge/trees/) · [Ginkgos](https://burhanazeem.github.io/open-cambridge/trees/#label=Ginkgo) · [Maples near Garden Street](https://burhanazeem.github.io/open-cambridge/trees/#street=Garden+St&label=Maple) · [A maple near Oxford Street](https://burhanazeem.github.io/open-cambridge/trees/#date=2026-12-25&row=4565)

Search a street or select a tree name. The leaves are shortcuts to five labels, other named records and records with no label. Each shortcut counts its group for the selected street, or for the city when the street field is empty. **Surprise me** picks a matching tree. **Browse** and **Next record** move through results in file order. At a shared point, choose a row in the detail view or tap the same point again to cycle through the records that match your filters. Try the [two records with different labels](https://burhanazeem.github.io/open-cambridge/trees/#date=2026-12-25&row=21598) or the [four ash records at one point](https://burhanazeem.github.io/open-cambridge/trees/#label=Ash&date=2026-12-25&row=24918).

Copy a link to the selected record or open a nearby street in [Walk](../walk.html). The copied link includes only the page address and supported view fields. The mobile shortcuts show Maple, Oak, Cherry and Ginkgo. The full name list includes Honeylocust and every other recorded short name.

Drag or pinch the map. With the map focused, use arrows to pan, plus and minus to zoom, Home to fit the city and Enter to choose the nearest visible dot to the center. Escape closes the record. In street search, use Up and Down to choose a suggestion and Enter to select it.

## Public records and limits

This map uses the existing [street atlas](../grid/README.md), checked December 25, 2026. The dates in the table come from its [source register](../grid/index.json). The finder reads public records already published in that snapshot. It does not request live data or geolocation.

| City of Cambridge GIS source | Layer date | What appears here |
| --- | --- | --- |
| [Street trees](https://www.cambridgema.gov/GIS/gisdatadictionary/Environmental/ENVIRONMENTAL_StreetTrees) | Nov 30, 2026 | `ENVIRONMENTAL_StreetTrees`, `SiteType=Tree`, rows marked `tree` or `wireTree` in `grid/surface.json.gz`. Each dot retains the one-based source row, coordinates, exact short label (`SpeciesSho`) and overhead wire flag. |
| [Street centerlines](https://www.cambridgema.gov/GIS/gisdatadictionary/Trans/TRANS_Centerlines) | Oct 29, 2026 | `TRANS_Centerlines`, `street` names and paths in `grid/core.json.gz`. |
| [Water bodies](https://www.cambridgema.gov/GIS/gisdatadictionary/Hydro/HYDRO_WaterBodies) | Jul 27, 2021 | `HYDRO_WaterBodies`, `river` paths in `grid/surface.json.gz`. |
| [City boundary](https://www.cambridgema.gov/gis/gisdatadictionary/boundary/boundary_cityboundary) | Jun 10, 2020 | The street atlas clips its records to the city boundary. The map draws the simplified outline in `grid/index.json`. |

- Walk includes 31,432 tree records in the City file. The street atlas retains 31,355 inside the boundary. Those records occupy 31,324 distinct plotted positions. At 28 positions, two to four rows occupy the same point. Counts preserve all 31 extra rows. They cannot establish how many distinct trees are present or measure the entire urban forest.
- There are 67 distinct nonempty short names and 6,172 blank names. Labels like “Maple” can cover multiple species. “Tulip Tree” and “Tuliptree” remain separate. The leaf drawings, colors and symbol sizes are illustrations. A wire note describes a point only.
- A street search includes every tree up to 100 US survey feet from any centerline segment of that name, including its ends. Trees near corners can match several streets. The detail view shows the nearest named street, which may differ from the search. Road widths and neighborhood labels are schematic. A Walk link rounds the inventory point to the nearest foot and opens nearby street geometry. It cannot identify an individual 3D tree.
- Select a tree with no filters to compare it with trees within a 250-foot straight-line radius, including that record. The dashed circle can extend past the boundary. All counts use only rows on this map. A shared label means the exact same short name.
- Record links carry the street atlas snapshot date and source row. A mismatched date, unknown label or missing row shows the full map with a warning. Recheck sample links, labels and totals whenever updating the snapshot.

## Build and check

Run these commands from the repository root with Python 3.13 and Node 24. The Python script only reads existing atlas files. Its output is a compact projection so visitors do not need to decompress the full street atlas.

```sh
python3 trees/build.py          # regenerate trees/map.json.gz after a source change
python3 trees/build.py --check  # compare every field with the existing street atlas
node --test trees/records.test.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local map](http://127.0.0.1:8000/trees/) in a browser with DecompressionStream support. With Chrome and `playwright-core` available, run `node trees/finder.e2e.cjs` from another terminal. Optional arguments are a local URL ending in `/trees/` and a screenshot directory outside the repository.

The packed `trees` array stores source row, east, north, short label and wire flag. The `streets` array stores names and paths. Each path alternates east and north. As in the atlas, coordinates use tenths of a US survey foot relative to (761000, 2963000) in EPSG:2249. See [the street grid builder](../layers/street_grid.py) for record selection and row numbering.
