# Building models

Turn one Cambridge building into a GLB model and a small JSON file with the measurements and source links needed to rebuild it. The model illustrates public records. It leaves the map, the City's files and verified building data unchanged. Walk draws the shape once it is packed, as described under [Show the models in Walk](#show-the-models-in-walk). "Before" pictures show the City's shape from `walk/tiles`, without paint.

## Ask for a building

[Find the building](https://burhanazeem.github.io/open-cambridge/buildings/) and look for the same row on [the work board](https://github.com/burhanazeem/open-cambridge/issues/173). A roof can have a saved model while the windows still need checking. Add the side and date of your observation to the existing thread if you find one.

[Open a request](https://github.com/burhanazeem/open-cambridge/issues/new?template=building-model.md) with the address or [property page link](https://www.cambridgema.gov/propertydatabase). No code needed. The most useful thing you can add is what the street photo cannot show: back porches, side windows, bays, and anything that has changed.

## Make one yourself

**Start with [assessor-photos](assessor-photos/README.md).** It is a complete guide to modeling from the December 2026 mirror of the City's assessor photos and sketches, the main source for new models. It has a practice building, skills and agent briefs, and downloads what a building needs without contacting the City.

The rest of this page describes the scripts underneath, which can also start from assessor pages you saved yourself. Use Python 3.13 in a separate environment. The example below uses a local copy of the assessor page. See [Source files](#source-files) for the folder layout.

```sh
python3.13 -m venv .venv && .venv/bin/pip install -r building-models/requirements.txt
.venv/bin/python building-models/model.py start row:9544 --property-id 20144 --assessor-dir building-models/work/assessor
# read work/9544/read.png into readings.json, as READING.md explains
.venv/bin/python building-models/batch.py apply readings.json --model <model ID> --thinking <level>   # or --by-hand
# or describe the building in work/9544/spec.json by hand, then:
.venv/bin/python building-models/model.py finish building-models/work/9544
.venv/bin/python building-models/model.py save building-models/work/9544   # add --by-hand if you wrote spec.json
```

`start` accepts an exact address, a building row or a City property page URL. If the parcel has several buildings, select a specific row after checking the footprints. If several assessment accounts share a parcel, specify the account with `--property-id`. You can also write [spec.json](SPEC.md) by hand.

### Source files

For photos and sketches, use [the mirrors](assessor-photos/city-photos.md) first: `assessor-photos/tools/prepare.py ROW` makes the same work folder as `start`. The rest of this section is for saved pages.

Keep private material under the ignored `building-models/work/` directory. In the example above, save the original HTML source for [property 20144](https://www.cambridgema.gov/propertydatabase/20144) as `building-models/work/assessor/20144.html`. Preserve the original links. Save the linked images under the same folder using the path after `/Assess/PropertyDatabase/`, for example `Photos/0161/IMG_0005[1]_161406.JPG`. Include the first three photos and first two sketches if available. The script reports missing files.

The City’s [robots.txt](https://www.cambridgema.gov/robots.txt) asks crawlers to avoid property pages. Prefer the mirrors, then local copies. Only use the direct single-building option (omitting `--assessor-dir`) when authorized to retrieve that specific record. The script limits those requests to one per second and does not run searches. `batch.py start rows.txt --assessor-dir DIR` requires local copies. While preparing new sources, the script still needs the City open data table for account matching and USGS for lidar. Packing downloads two pinned viewer libraries on first use.

`start` leaves existing work folders intact. A corrected reading starts from the laser draft and keeps the previous reading under `work/<row>/readings/`. The script refuses to replace separate hand edits to `spec.json`.

With an AI assistant, ask for "a model of 55 Fayerweather St" and point it to [WORKFLOW.md](WORKFLOW.md). Any model that can view an image and run commands can do the middle step. Claude Code finds the instructions through [a small skill](../.claude/skills/model-building/SKILL.md). So far only Claude models have been tried.

| Step | Script | Uses AI |
| --- | --- | --- |
| Photos, sketch, floor areas, footprint, laser points | `gather.py` | no |
| Roof planes, wall lines, ground heights, plan drawing | `survey.py` | no |
| Wings, roofs, dormers, chimneys, bays, porches | `draft.py` | no |
| Photo and plan on one gridded sheet, `read.png` | `sheet.py` | no |
| **Reading the photo: corners, windows, porches, materials** | **[READING.md](READING.md)** | **yes, or by hand** |
| Merging that reading into the draft | `apply.py` | no |
| Camera position, window sizes in feet | `solve.py` | no |
| 3D model (GLB) | `build.py` | no |
| Model over photo, four views, before and after | `look.py` | no |
| Photo painted on the model, seen from the sides and above | `drape.py` | no |
| Paint color of each wall, measured from the photo by height | `paint.py` | no |
| Each window: photo beside model, measured colors | `panes.py` | no |
| Score against laser and floor area | `check.py` | no |
| Pass, or the reasons a person or stronger model should look | `gate.py` | no |
| Offline viewer and shareable record | `pack.py` | no |

`model.py` runs these steps in one process through `render.py`, which vectorizes `look.raster`, `check.top` and `solve.project`, caches rendered views across steps, and caches `solve.camera` solutions in `work/<row>/cameras.json` with bit-identical output. `rebuild.py` regenerates GLB files directly from saved records created with `model.py save --with-build` (no photo, lidar file or work folder needed) and stops if the bounding box or material areas drift.

`batch.py` runs these for many buildings. Additional single-question helpers all take a work folder `building-models/work/<row>`:

- `section.py`, `crop.py`, `probe.py`: quick laser slice, gridded photo crop, and single-pixel back-projection.
- `laser.py`: `box` (planes, levels and wall lines in a box or around a named part), `draw` (`laser.png` plan/front/side plot), and `score` (per-surface lidar report).
- `low_roofs.py`: finds flat patches among non-building lidar classes (porch, bay and ell roofs often mislabeled as vegetation).
- `photo.py`: `zoom` (up to six regions or named parts with model edges), `feet`, `wall` (projecting an opening onto any wall, including angled faces), `pixel`, and `marks` (leave-one-out camera refit).
- `part.py`: inspects and edits `DIR/reading.json` (`list`, `show`, `set`, `add`, `drop`, `put`, `cut`).
- `backs.py`: sanity-checks unphotographed walls, rear doors, decks, railings, steps and neighbor overlaps. It follows a stair from landing to landing, and says when nothing leads down to the ground.
- `review.py`: builds a combined `review.png` contact sheet and prints a one-page summary.

## How the geometry is decided

- **Walls and roofs** come from the footprint and laser. Each wing gets the simplest of six roof shapes that fits.
- **The camera** starts from roof corners marked in the photo (with automatic neighbor-corner renaming when they disagree), using class-2 lidar points in the street corridor as the default ground prior. `solve.py` then refines the pose (and optional bounded radial distortion `k1`, stored as an 8th entry `cam[7]`) at full photo resolution against oriented photo gradients on visible 3D wireframe edges of the coarse building shell, keeping the refinement only when it improves the outline-plus-wireframe objective. It never moves a camera further outside 1 to 12 ft above the ground beneath it, and moving the marks further takes a larger gain in the outline. For a photo from a drone or an upper window, `"eye_ft": [60, 100]` on the photo replaces that range in the solver, the alignment and the gate. To keep the camera the marks give, set `"align": false` on the photo, which is saved with the building. Set `ALIGN_MODE=baseline` to disable these alignment stages and run the plain pinhole solver.
- **Windows** are measured from their pixels on the wall that is really there, then locally snapped onto oriented photo gradients with coherence, polarity, continuation (pole/clapboard), shutter, railing and overlap guards. One that misses its wall is left out and listed. Snapped pixel boxes are saved in `solved.json` (`snapped_px`) without mutating `spec.json`, and `gate.py` scores them using the same `rank` and 0.60 threshold (falling back to projected 3D perspective sides at 0.65 when a tilted photo or steep wall fails upright boxes). `"snap": false` holds a box you have checked.
- **Walls no photo shows** get plain windows, always marked as guesses.

`gate.py` flags readings for review when the corners, outline or openings miss the photo, the camera is not 1 to 12 ft above the ground, or the median roof error exceeds half a foot. An unlikely camera height usually means a mark is on the wrong corner, even when the overlay looks right. If the photo really was taken from a height, set `eye_ft` on it. These are screening rules. The roof must also cover at least 90% of sampled lidar returns so a small well-fitted part cannot pass for a whole roof. This coverage threshold is a project choice. Review `compare.png` for omissions such as a missing dormer even if the gate passes.

To reduce wall hits, `check.py` samples roof returns at least 2.5 ft inside the footprint. If fewer than 50 remain, it uses 0.75 ft instead. The score can miss errors at the eaves. The saved `check.model.inset_ft` records the distance. Older scores without this field used 0.75 ft.

The gate also checks door height and sill height. For a sill at least 7 ft above local ground, look at `upper_doors` in `gate.json`. An upper porch floor or a roof explicitly drawn as a deck can support the door. The platform must cover the threshold from 0.1 to 1.5 ft outward, allowing up to 0.14 ft for the jamb on each side. The drawn sill may sit from 0.2 ft below to 0.6 ft above the platform. These illustration tolerances allow for trim and reading error. Inspect the actual landing and the photo, especially where railings hide a sill. Ordinary roofs, ground slabs and guessed stoops cannot clear the warning.

For a house read from several photos, inspect `photos` in `gate.json`. Each view scores the openings marked on that image. The summary gives the largest corner error and the lowest available outline and opening scores. At least three openings must be read across the building. A weak view still triggers review, even when another view fits well. `drape.png` pads narrower pictures so all of the side views line up.

Known weak spots: recessed entries, angled footprints, facades behind trees, and roofs changed since the 2021 laser scan.

## Share the result

`save` writes the spec, source links, solved cameras, scores and attribution to `specs/<row>.json`. Review the diff before sharing. The sixteen initial examples retain their original kit fingerprints. Their scores describe a fit to source data and still need independent review.

To reproduce an example in a fresh work folder, run `python building-models/model.py rebuild building-models/specs/9544.json --assessor-dir building-models/work/assessor`. After the inputs and viewer libraries have been cached, use `--reuse` in place of `--assessor-dir DIR` for an offline rebuild. Rebuilding checks the snapshot, row, building ID, parcel, coordinate frame and photo references. New records include a photo checksum. Older examples only have URLs and dates, so compare the images before trusting an old reading.

A camera can be saved for a photo on the City's site, or for one from a collection listed in [photo-sources.json](photo-sources.json), such as the December 2026 mirror, if the record has the photo's checksum. `rebuild` gets the photo from the collection, or from a folder with the collection's name under `--assessor-dir`, and stops if the checksum differs. The checksum shows whether the photo changed later. It does not prove where the photo came from.

To propose another collection, add an entry with its web address, a credit and a short description, in its own pull request. The owner decides whether the source and its rights are acceptable.

Buildings and scripts change separately. Buildings can be submitted singly or in small batches. Leave script and instruction changes to their own pull request.

### Screen prepared models for close views

Choose individual rows after checking current drawings, parcel overlaps, pending work and the source photos. The optional command below needs the saved specs, corresponding shapes in Walk and trusted local work folders prepared with the same sources. The usual viewer libraries are needed on the first build. To try it, replace the example rows with your prepared ones.

```sh
python building-models/close_review.py 6732 6741 --resume
```

The command runs one rebuild at a time using `model.py rebuild --reuse`, then makes the review sheet, runs the rear-wall checks and estimates the packed size in memory. It refreshes generated files inside each work folder. It stops for different local readings, credits, frames or photos. Keep the folders private. A first build can download the two pinned viewer libraries. There are no City page or photo requests.

Each line of JSON identifies a row and returns `inspect`, `hold` or `error`. The command exits with a nonzero status if any row needs attention. Compare the saved and current camera errors in pixels in `camera_px`. The measured counts include only placed, visible photo boxes. Pane counts include repetitions and estimates. The timing and gzip figures describe a local run. Full diagnostics and the private checkpoint are in `work/<row>/close-review.log` and `close-review.json`. Resume rechecks the photos and requires matching inputs, scripts and review files. Omit `--resume` to retest after changing your environment.

A window cut can stop inside a solid wall and leave no visible window. The command holds a model when more than half the volume of a glass piece is inside a sealed cavity in a wall. `preview.sealed` gives the wall, the pane name in the rebuilt model and the enclosed fraction. Check the wall position and orientation against the source. An open recess facing another building can pass this check even when the window is hard to see from the street.

The packed drawing can also hide a pane behind a separate board or surround. `preview.screened` lists zero-based pane numbers and the fraction covered when looking straight at the pane. It flags coverage over 90% by faces between 0.007 and 0.68 ft in front of the glass. This calls for a closer look. An opaque door can intentionally cover the kit opening. Compare the photo, nearby trim and an oblique Walk view before changing the drawing. This check alone does not hold a model.

An `inspect` row still needs [the visual checks](WORKFLOW.md), especially unmatched windows, secondary photos, basement lights, rear access and guesses on visible walls. Compare the actual Walk drawing before and after, including neighbors, step heights, fences, phone views, selection and Geometry. No command here adds a building to Walk or reserves a row.

### How each one was made

```json
"made_with": {
 "kit": {"commit": "<full commit>", "local_edits": false, "fingerprint": "<hash of the scripts>"},
 "built": "2026-12-26",
 "reading": {"by": "model", "model": "claude-opus-5-6", "thinking": "medium", "date": "2026-12-26"}
}
```

`kit` is filled in when the model is built. The fingerprint still identifies the scripts if a merge rewrites the commit. `reading` comes from the `--model` and `--thinking` flags, or `--by-hand`. Any vendor's model ID and level work, and `unknown` is better than a guess. Changes made to the spec afterward are listed under `edits`. `save` warns if the scripts had uncommitted changes.

`python building-models/made.py` lists every saved building with its roof error, gate result, script version and model, worst first. Use it to pick what to improve.

`python building-models/story.py building-models/work/9544` draws `story.png`, a nine-panel explanation of how the model was made, for the pull request.

Photos, laser points and built models stay in `work/`, which Git ignores. The assessor's photos are linked and not copied. `compare.png` and `story.png` contain one, so before posting either, check it for people and plates.

## Rules the scripts keep

- Owner names and mailing addresses are never requested from the open data table or saved from the page.
- Every part of a model says where it came from: `laser`, `photo`, `record`, `reported` or `guess`. Walls nobody has seen are guesses, and the viewer's **Show sources** button colors them.

The project check runs `python3 building-models/test_records.py` without additional packages. Run the modeling tests separately with `.venv/bin/python building-models/test_kit.py` and `.venv/bin/python building-models/test_render.py`.

## Show the models in Walk

`python building-models/walk.py` packs the walls, roofs, bays, dormers and chimneys of every saved building into `walk/house-models/`, with the wall kind and the wall, roof, trim and brick colors. A building with several wall finishes keeps them. It checks the saved records and existing Walk drawings offline. No photo is required for packing. Then rebuild the pages that draw them:

```sh
python building-models/walk.py
python buildings/build.py
python street_build.py
(cd viewer && node circuit-build.mjs)
node viewer/coverage.cjs
```

- Illustrated Street, Rooftops, the street scenes and the race add finishes like those on neighboring buildings. The [postcards](../postcards/index.html) use the shapes with their own palette. **Geometry** keeps the City mesh or the original footprint fallback, including when switching back from Illustrated.
- Houses whose windows, doors and porches were measured from photos can be shown as modeled. With the work folder in place, run `python building-models/walk_details.py ROW` after `walk.py`, then rebuild the pages. Within about 450 ft Walk then draws the finished model from `walk/house-details/` instead of its own openings. Beyond that, and if the file cannot be loaded, it uses the plain shape. A model without glass is packed the same way, so walls the photo shows blank stay blank up close. Check the reported size and inspect the finished house in Walk. If the saved model changes, the tests ask for the file to be packed again.
  - For a new detail with at most 65,536 vertices, `python building-models/walk_details.py --compact ROW` can reduce both download size and memory use. The optional `delta16` layout keeps the same precision, face order and glass. Run `python building-models/walk_details.py --check` to check both layouts offline.
  - Use `--fit-grid` with `close_review.py` to preview a model on the 1/200 ft display grid. If rounding collapses or reverses a triangle, the packer can try a different corner of the same grid cell. It moves each shared point together. A railing whose original solid matches the saved parts can use its separate bars. Unresolved faces stop the preview for review. Inspect the close view, then use the same option when packing, for example `python building-models/walk_details.py --fit-grid --compact ROW`. It does not change the source model or the glass measurements.
  - An ordinary refresh keeps the existing layout and grid setting. Switching layouts changes the file hash. Check any version-specific stairs, finishes and entry paths against the actual drawing before changing a published file.
- The City's shapes stay in `walk/tiles`. The heights and dates in Walk's building panel are still the City's, and the panel links to the saved record in Illustrated. It calls out a median roof discrepancy over 0.5 ft. Also inspect individual roof planes where they meet low walls. A small bad section may barely change the median, as at [35 Follen and 7 Foch](https://github.com/burhanazeem/open-cambridge/pull/179).
- Walk adds its own windows, doors and front steps. Unless a house is packed by `walk_details.py`, the model's own openings and porches are left out. An upper floor standing on porch posts is carried down to the ground, so it does not float and the front door has a wall. Walls that stand on a separately modeled foundation are packed down to the ground too, because Walk leaves a wall blank if it starts more than 4 ft up.
- Walls of brick, wood, metal and so on keep their own finish and color, up close and in the distance. Only the skyline past the loaded blocks, and the postcards, still show one color for the whole building. The part with the most volume is the main finish and decides the style of windows and trim. Another finish is kept when it covers at least 3% of the wall area. Smaller parts, trim, foundations and dormers without a wall material of their own take the finish of the walls they are built into. A dormer that names a wall material keeps it. A custom color name such as `red` says nothing about the material, so it is drawn in the main one. Use `wood` or `brick` in the spec when the material matters. `paint` over the full height of a part on every side counts as its color. Bands and single painted walls are left out.
- The steep sides of a mansard are drawn as shingled roof, with no windows or wall trim on them. As in `build.py`, a sloped top is roof when the mass has a `roof` or is made of `roof` or `slate`. Upright gable ends, parapets and dormers stay wall. The steep sides take the color of their own roof material. All other roofs on a building share one color.
- An existing drawing takes priority over a model made in bulk. `viewer/custom-rows.mjs` checks site studies and individually drawn home fronts. A model built from detailed photographs of one building can replace its generated site study: add the site to `photographed` in `viewer/pilot.js`, as for the Baldwin School. For a tested example of fitting a storefront to both the City and model walls, see [883 Cambridge St](../walk/SHOPFRONTS.md#combining-a-frontage-with-a-saved-model). Other defenses, including published exterior records, still apply.
- Buildings with surveyed rooftop equipment keep the original City surfaces. Equipment locations use those roof planes. The residential exceptions in [city-walls.json](../viewer/homes/city-walls.json) also retain their City walls.
- For an elevated deck, the packer projects the replacement triangles and repeats the [wall fit checks](../viewer/neighborhoods/host_fit.py). A deck needs more than 2 ft of clearance below the peak, at most 8% overlap, a gap of at most 1.25 ft and at least 4 ft of boundary within that distance. If any platform fails, Walk keeps the City shell for the whole building.
- A model is used only while its building ID still matches the row.
- Some specs place bays or dormers by photo pixels. After saving one, run `walk.py --read` while its work folder is there. It stops if a folder is missing.
