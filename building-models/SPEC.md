# spec.json

A building described as a list of parts. `solve.py` and `build.py` do the rest.

## Coordinates

Feet, in the building's own frame. `x` runs away from the street, `y` is left as seen from the street, `z` is up. Zero is the middle of the footprint at typical ground level. Walls are named as seen from the street:

| wall | faces | `at` is | runs along |
| --- | --- | --- | --- |
| `front` | -x, the street | x | y |
| `back` | +x | x | y |
| `left` | +y | y | x |
| `right` | -y | y | x |

## Top level

```json
{
 "title": "55 Fayerweather St",
 "notes": ["Disagreements between sources"],
 "unresolved": ["What is not known, and what would settle it"],
 "colors": {"brick": "#87604f"},
 "photos": {"photo-0": {"ground": 4.5,
   "marks": [[1163, 211, -34.3, 5.8, 43.9]],
   "edges": [[1070, 440, 1062, 855, -36.2, 19.0]]}},
 "parts": []
}
```

- `marks`: `[u, v, x, y, z]`, a pixel in `photo-N.png` and the same corner in feet. Five or more, spread over the picture and over depth. Chimney tops, roof ends, eave ends and parapets are best, since the laser measures them.
- `edges`: `[u1, v1, u2, v2, x, y]`, a vertical wall corner. Optional, very helpful.
- `ground`: ground height where the photographer stood. Optional.
- Optional: `margin` (ground shown around the building, 7), `slice` (height for the floor area check, 11).

Every part needs `type`, a unique `name`, and `from`: `laser`, `photo`, `record`, `reported` (a person told us) or `guess`. A part without `from` counts as a guess.

`material` is a color name: `brick stone concrete wood trim slate asphalt metal panel glass frame door deck roof wall`.

`area` is `[x0, x1, y0, y1]` or a list of `[x, y]` corners.

`top` is a height, or one of these. Each may add `"cap": 41.3` to cut the ridge flat.

```json
{"gable": "x", "at": 1.5, "z": 41, "slope": 0.94}
{"hip": [-20, 20, -12, 12], "slope": 0.7, "eave": 22}
{"planes": [[0, -0.94, 44.8], [0, 0.95, 41.3]]}
```

For a gable, the word is the direction the ridge runs, `at` its position across that direction, and `slope` can be `[low side, high side]`. `planes` are `z = a x + b y + c`, exactly as `survey.py` prints them. The lowest one wins at each point.

## Body

| type | fields |
| --- | --- |
| `mass` | `area`, `top`, `material`. Optional `roof` material, `thick`, `overhang` (feet, or `[front, back, left, right]` when `area` is a box), `base` (starts above ground), `plinth` `{"to", "material", "out"}`, `lip` (height of the edge on a flat roof) |
| `block` | `area`, `z` `[from or "ground", to]`, `material`. Optional `top`, `cap` `{"h", "out", "material"}`. Chimneys, beams, cornices, porch floors |
| `coping` | `area`, `top`, `thick`, `material`. A sloped layer: parapet stone, skylight, roof edge |
| `dormer` | `wall`, `at` (its face), `center`, `width`, `depth`, `z0`, `eave`, `peak`, `head` `triangle/arc/shed/flat`. Optional `material`, `cheeks`, `roof`, `overhang` |

A mass goes down to the ground unless it has a `base`. Overlapping masses merge.

Top level `paint` colors a stretch of a mass between two heights: `[{"on": "A", "z": [-5, 3], "color": "#96979c"}]`. Optional `wall` limits it to one side.

## Openings

| type | fields |
| --- | --- |
| `window` | `wall`, `at`, and `px` `["photo-0", u0, v0, u1, v1]` (top left, bottom right) or `box` `[from, to, bottom, top]` in feet |
| `windows` | the same window repeated: `wall`, `at`, `centers`, `width`, `z` |
| `fill` | like `windows`, always marked as a guess. For walls no photo shows |
| `door` | `wall`, `at`, `px` or `box`. Optional `glass_from` (0 to 1), `trim` |

Window options: `panes` (a count, or relative widths such as `[1, 1.6, 1]`), `post` (width between panes), `style` (`hung` or `casement`), `grid` `[across, up]`, `both` (grid in both sashes), `trim` (`casing`, `sill`, `stone`, `keystone`, `none`), `lintel` (height, with `stone`).

Mark `px` around the opening, or around the outside of the trim for `casing`. It works only on a wall the camera faces, and `at` must be right.

## Porches and trim

| type | fields |
| --- | --- |
| `column` | `at` `[[x, y], ...]`, `d`, `z`. Optional `square`, `order` (base and capital) |
| `steps` | `wall`, `at` (edge of the floor), `z` (floor height), `span` `[from, to]`, `count` including the floor. Optional `run`, `wrap` `[low end, high end]` to turn the corners, `to`, `back` |
| `rail` | `line` `[[x, y, z], [x, y, z]]`, optional `h` |
| `lattice` | `line` `[[x, y], [x, y]]`, `z` |
| `brackets` | `wall`, `at`, `span`, `every`, `out`, `width`, `z` |
| `pergola` | `area`, `z`, `posts` `[along x, along y]` |

## Short forms

`draft.py` names roof corners in `corners`, so a mark can be `[u, v, "A.fl"]` and an edge `[u1, v1, u2, v2, "A.fl"]`. `shorthand.py` expands these top-level keys into ordinary parts. [READING.md](READING.md) explains the first three.

| key | meaning |
| --- | --- |
| `openings` | windows and doors by wall: `{"on": "front A", "px": [[...]], "door": [[...]]}` plus window options, `shutters`, `hood` |
| `windows` | window options by name pattern, such as `{"*": {"grid": [2, 1], "both": true}}` |
| `bays` | a projecting bay window: `on`, `px`, `depth`, `floors` |
| `porches` | turns a drafted part, or an `area`, into an open porch: `top`, `levels`, `open`, `rail`, `deck`, `gable`, `steps` |
| `dormers` | a dormer read from the photo: `on`, `px`, `head`, `inset`, `depth` |
| `fill` | `true` puts guessed windows on walls no reading covers |
| `blank` | walls seen to have no windows |
| `stoop` | `false` stops automatic steps under raised doors |

`openings` find their own wall position. A part with its own `at` keeps the position you gave it.

Shared files in `specs/` are full examples, under their `spec` key.
