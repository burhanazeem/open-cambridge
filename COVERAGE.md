# Street coverage

Use the [street totals](data/street-coverage.csv) to pick a group, then open the matching `walk_url` in the [building list](data/building-detail.csv). A link visits a parcel. If several structures share the parcel, check the building ID and footprint in the viewer.

The report measures what the close-up renderer builds. Window positions, colors, stairs, doors and canopies are illustrations. A person still needs to check any claim about an actual exterior against a dated public source.

See the [residential study](viewer/residential.md) for the housing selection, roof forms, raised decks and exclusions. The regular window count excludes attic details, roof trim and deck components.

The [commercial study](viewer/commercial.md) adds storefronts, lobbies, upper wall details and rooftop equipment. This report centers the standard renderer on each building. Custom scenes can retain a different façade or roof. Only the storefront planner contributes to the shop totals. An illustrated lobby can also have doors and a canopy.

The optional building reports cover 11,644 eligible housing rows and 1,212 eligible commercial rows. Their 414 shared rows count once in the 12,442 distinct candidates. Running the standard renderer in isolation records housing details on 11,459 and commercial details on 1,202, with 408 in both. These counts omit dedicated renderers and do not measure the number of changed views. Reproduce them from the repository root with the following command.

```sh
node viewer/coverage.cjs --check --housing /tmp/housing-render.json --commercial /tmp/commercial-render.json
```

## Reading the snapshot

| Measure | All building footprints | With a parcel address label |
| --- | ---: | ---: |
| City type `BLDG` | 14,206 | 13,312 |
| Original study buildings | 238 | 233 |
| Other buildings tested for new detail | 13,968 | 13,079 |
| Other buildings with new windows | 13,185 | 12,330 |
| Regular window bays across those buildings | 793,710 | 737,816 |
| Other buildings with residential entrances | 7,703 | 7,703 |
| Other buildings with both regular windows and a residential entrance | 7,702 | 7,702 |
| Other buildings with a storefront door | 103 | 103 |
| Storefront bays on those buildings | 241 | 241 |
| Other buildings with any new window, trim or entry geometry | 13,520 | 12,662 |

The original four-street study produces geometry for **304** IDs. It includes 238 buildings plus 66 outbuildings, walkways and mobile structures. The list includes all 304 and leaves the new layout fields blank for them. Street totals count these other 66 only in `pilot_other`. A study building can belong to a cross street in the parcel data.

There are 706 street and place labels. New window geometry appears under 677 and new entrances under 586. The last summary row has an empty street. It accounts for 894 buildings, including 838 with no parcel overlap and 56 with no address on the selected parcel. The 13,312 labeled buildings include 28 street names without a number. One parcel uses the number zero.

## What each field measures

- Use `building_row` as the key within this [building snapshot](buildings.md). Some `building_id` values repeat. `loc_id` identifies the parcel with the largest recorded share of the footprint. `primary_overlap_pct` measures that share. `main_on_parcel` follows the viewer, which favors a building and then a larger bounding box. This is a drawing preference. The [review index](verify/README.md) compares measured intersection areas separately. Parcel names can cover more than one building. The address label preserves number ranges and strips unit suffixes. The street field also normalizes a few spellings, such as Gray Gardens East.
- `mesh_matched` indicates a loaded [City 3D model](walk/MESHES.md). The mesh date and parcel record can differ. Other geometry uses extruded footprints. The `flags` column identifies missing links, street-only and zero-number labels, overlap below 85%, secondary buildings, and recorded construction years later than the model year.
- `wall_family`, `reported_stories`, `roof_form` and `roof_cover` come from the [assessing links](walk/FACADES.md). There are 5,992 buildings with all three of wall family, stories and roof form. `residential_levels` separately counts documented occupied levels. A blank means that attribute was unavailable. `site_hint` marks an independent source note, which may include a visual hint.
- Porch, stair and deck polygon counts refer to [spatial matches](walk/PORCHES.md). Of all buildings, 9,950 have a porch or stair match. A match can lie behind the building. The `mapped_*_used` flags indicate which features guided the selected entry. `hood_or_canopy`, `porch_posts` and `bay_trim_count` describe the illustration.
- `close_layout` records the original pilot, a storefront, generated windows, trim only, a detailed pass without relief, a standard textured volume or empty geometry. Each regular `window_bays` unit produces two glazing planes. `glass_planes` also includes the separate `shop_planes` count and commercial curtain-wall glazing. `trim_instances` includes footing and storefront pieces. `entry_added` requires a separate residential entrance mesh. Standard paint, distant textures and pilot illustrations have no comparable bay count. Street columns beginning with `new_` cover only buildings outside the original study. Counts measure distinct building rows except for bay and door totals. Categories can overlap.

## Storefronts

The 100 illustrated shopfronts span 31 street labels. For example, [561 Cambridge St](https://burhanazeem.github.io/open-cambridge/walk.html#F_768146_2960837) has three illustrated bays sharing one door. The display gives no business names. Each site can have one shop wall of up to four bays in the close view.

The selector compares `parcel_use` with `assessor_style`. A retail store, restaurant, market, fast-food restaurant or shopping center must have a compatible commercial or mixed-use parcel label. A mixed neighborhood center can qualify with an explicit ground-floor commercial designation or a matching food permit and compatible commercial use. A linked permit can also support a ground-floor shop on a parcel with an assessment link and explicit ground-floor commercial use. Residential-only parcels and office sites are excluded. The building must overlap its primary parcel by at least 85% of its footprint. The renderer checks for a continuous ground-level wall facing the named street, sufficient width and height, and clearance from road surfaces and other walls. The evidence supports an illustration. It cannot establish a current tenant, exact door location, display glazing or awning.

## Rebuild and test

From the repository root with Node 20 or newer, install the viewer dependencies once, then run the offline builder and its byte comparison.

```sh
cd viewer
npm ci
node coverage.cjs
node coverage.cjs --check
```

The script reads the bundled walk data and calls the current scene builders. It loads every mesh tile, runs the original pilot, and centers the detail calculation on each remaining building. It checks finite geometry, triangle and instance ownership, total glazing against regular and shop bays, and agreement between planned and emitted residential entries. It substitutes untextured materials in Node. This tests generated geometry before drawing pixels. Occlusion, camera position, shadows and real-world appearance require visual review. The walk adapts detail as you move. Rebuild the walk data before rerunning this report when inputs change.

## Repeated street batches

The `batch_candidates` column gives the size of each local review list. The following command prints the second set of twelve public rows in street-number order. Replace the street with `'*'` for citywide batches.

```sh
node coverage.cjs --batch 'Aberdeen Ave' --size 12 --page 2
```

This helper reads the building CSV locally. It selects primary buildings outside the study with a positive street number, at least 85% parcel overlap, a walk link and no extra site hint. Keep the snapshot and page size fixed between batches. Save the building rows with the snapshot version before a refresh. A public evidence review can then record the source, date, supported field and uncertainty for each row. Leave unsupported fields blank and omit names, contacts, unit details and photographs. This list is separate from the parcel review queue. The helper makes no claims, sends no requests to an agent and publishes nothing.
