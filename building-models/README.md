# Building models

Turn one Cambridge building into a detailed 3D model: a GLB to view and a small JSON file that anyone can rebuild it from. The model is an illustration built from public records. It is not evidence, and it does not change the map or Walk. "Before" pictures show Walk's Geometry view, not its Illustrated view.

## Ask for a building

[Open a request](https://github.com/burhanazeem/open-cambridge/issues/new?template=building-model.md) with the address or [property page link](https://www.cambridgema.gov/propertydatabase). No code needed. The most useful thing you can add is what the street photo cannot show: back porches, side windows, bays, and anything that has changed.

## Make one yourself

Python 3.13, in its own environment:

```sh
python3.13 -m venv .venv && .venv/bin/pip install -r building-models/requirements.txt
.venv/bin/python building-models/model.py start https://www.cambridgema.gov/propertydatabase/20144
# read work/9544/read.png into readings.json, as READING.md explains
.venv/bin/python building-models/batch.py apply readings.json --model <model ID> --thinking <level>   # or --by-hand
# or describe the building in work/9544/spec.json by hand, then:
.venv/bin/python building-models/model.py finish building-models/work/9544
.venv/bin/python building-models/model.py save building-models/work/9544   # add --by-hand if you wrote spec.json
```

`start` also takes an address or `row:9544`. You can also write [spec.json](SPEC.md) by hand.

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

`batch.py` runs these for many buildings. `section.py`, `crop.py` and `probe.py` answer one question at a time: a slice through the laser, a zoomed photo with a pixel grid, and a pixel turned into feet.

## How the geometry is decided

- **Walls and roofs** come from the footprint and laser. Each wing gets the simplest of six roof shapes that fits.
- **The camera** comes from roof corners marked in the photo. If they do not fit, the solver tries the neighboring corner names.
- **Windows** are measured from their pixels on the wall that is really there. One that misses its wall is left out and listed.
- **Walls no photo shows** get plain windows, always marked as guesses.

`gate.py` stops a reading when its corners, outline or window boxes miss the photo, or the roof is more than half a foot off the laser. Its limits were set by eye on about thirty houses. A pass does not replace looking at `compare.png`: it does not yet notice a dormer that a reading removed.

Known weak spots: recessed entries, angled footprints, facades behind trees, and roofs changed since the 2021 laser scan.

## Share the result

`save` writes `specs/<row>.json`: the spec, source links, solved cameras, scores and how it was made. `model.py rebuild building-models/specs/<row>.json` lets a reviewer reproduce it from the original sources.

Buildings and scripts change separately. Buildings can be submitted singly or in small batches. Leave script and instruction changes to their own pull request.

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

- On the City property site, fetching individual property pages and their images is okay. Running search queries is not. `gather.py` refuses any other address there and waits a second between requests. Please keep to this in your own scripts too.
- Owner names and mailing addresses are never requested from the open data table or saved from the page.
- Every part of a model says where it came from: `laser`, `photo`, `record`, `reported` or `guess`. Walls nobody has seen are guesses, and the viewer's **Show sources** button colors them.

Run the offline tests with `.venv/bin/python building-models/test_kit.py`.
