# Reading one house photo

You get one image, `read.png`: a photo on the left with a pixel grid, and a plan on the right. Write one JSON object
describing what the photo shows. Scripts do all geometry. Report only what you can see; leave out what you cannot.

**Pixels.** All coordinates are read.png pixels, `x` right and `y` down. Red lines are every 100 px and labeled; yellow
lines are halfway. Use the numbers printed on the grid, even if your tool resizes images or normally answers on a 0 to 1000 scale. Read every edge against the two nearest grid lines. Aim for 4 px (roughly ±10–15 px is usually enough for clear, front-facing corners and openings because `solve.py` refines against photo edges; zoom in for steep or occluded walls). Boxes are `[left, top, right, bottom]`.

**Plan.** Street at the bottom, so plan left is photo left. Wings are A, B, C. Each dot is a named roof corner with its
height in feet: `A.fl` is wing A front left, `fr` front right, `bl`/`br` back, `r0`/`r1` the ridge ends (`r0` is nearest
the street, or the left/right end if the ridge runs along the street: check the dot's place on the plan). `d1.` is a dormer, `c1.` a chimney.
Orange `bay N` areas are parts of the footprint in front of a wing: a bay window, a vestibule, or an open porch.

## Keys

- `marks`: `[[x, y, "A.r0"], ...]` where that roof corner is in the photo: the tip of the roof edge, at the eave, not
  the wall below it. Give 4 or 5 if you can see them, spread out, including one on a side or
  back corner. They fix the camera, so a wrong name ruins the model. Skip hidden corners. If a corner is cut off by the photo's
  edge, use others and still list every window.
- `edges`: `[[x_top, y_top, x_bottom, y_bottom, "A.fl"], ...]` vertical corners of the house walls, top and bottom
  points on the corner board. Give 2 or 3. You need `2 x marks + edges >= 8`.
- `align`: `false` keeps the camera your marks give. Otherwise it is adjusted to edges in the photo. Fix wrong marks first, and use this only if the overlay is still better without the adjustment.
- `eye_ft`: only for a photo not taken from the street, such as from a drone or an upper window: `[lowest, highest]`, how far the camera was above the ground beneath it, in feet. Use what is known about the photo, never the height the solver printed. A wide range is fine.
- `openings`: a list, one entry per wall: `{"on": "front A", "px": [[...], ...], "door": [[...]]}`. `on` is
  `front|left|right` plus a wing or bay name. Boxes go around the outside of the window trim. One box per window.
  For windows joined in one frame, use a separate entry with `"panes": 2` or 3. Other options for an entry:
  `"shutters": true`, `"hood": true` (small roof over a door), `"glass": false` (solid doors, with no window in them), `"glass_from": 0.1` (how far up a door its glass starts, 0 to 1), `"glass_inset": 0.25` (feet of door around the glass), `"grid": [3, 2]` (small panes across, up).
  A `grid` in an entry with both `px` and `door` is only for the windows. Give a door with small panes its own entry.
  `"snap": false` keeps these boxes where you marked them, instead of moving them to nearby photo edges.
  A door box covers the door leaf only, down to its sill.
- `windows`: muntins and sash type, by window name, from `windows.png` after the first build. `"*"` covers all, and a later
  pattern wins: `{"*": {"grid": [2, 1], "both": true}, "front A window 3": {"grid": [0, 0]}}`. `grid` is panes across and up.
  Without `both` it divides the upper sash only. With `both` it divides the whole window, so six-over-six is `[3, 4]` and
  two-over-two is `[2, 1]`. Joined windows can take one pattern each: `[[2, 2], [3, 2], [2, 2]]`. `"style": "casement"` has no middle rail. Leave out what you cannot see.
- `bays`: `[{"on": "front A", "px": [...], "depth": 2.5, "floors": 1}]` a projecting bay window the plan does not show
  as `bay N`. The box covers the whole bay. Do not also list its windows.
- `porches`: `{"bay 1": {"top": 12, "levels": [3], "open": ["front"], "steps": "front"}}` when a `bay N` or wing is
  really an open porch. `top` is its roof height and `levels` its floor heights, in feet. `"gable": 4` for a pitched
  porch roof rising 4 ft, `"deck": true` for railings on top, `"rail": false` for no railings.
- `blank`: `["left A"]` a wall you can see that has no windows. Walls with nothing listed get guessed windows, copied from the
  nearest measured one on that floor. So for every wall in view, list its windows or list it here.
- Ground: when a wall corner's foot is in view, add it to `marks` as `[x, y, X, Y, Z]`, with `Z` the ground height there. Roof
  corners alone can fit well and still leave doors and steps feet too high or too low. The review prints the camera's height
  above the ground: expect about 4 to 7 ft. Far outside that, a mark is on the wrong corner, often one at the back.
- `more`: the same building in other photos, for each one that shows something the main photo does not:
  `[{"photo": "photo-1", "marks": [...], "edges": [...], "openings": [...]}]`. Pixels are from that photo's own sheet. Each
  photo needs enough marks for its own camera. List each window once, in the photo that shows it best. An entry can also
  have `bays`, `dormers`, `align` and `eye_ft`. Everything else stays in the main reading.
- `material`: `wood`, `brick`, `concrete` (also stucco) or `stone`.
- `colors`: hex for `wood` (or whichever material), `trim`, `frame` (the window sash), `door`, and `roof` if visible. Judge the sunlit color. For a single part or wildcard, `"MATERIAL on NAME"` (e.g. `"door on front A door 2"`) tints non-wall/non-roof/non-glass materials.
- `paint`: `[{"on": "bay 1", "z": [9, 11.2], "color": "#b89c7c"}]` a stretch of wall in another color, between two heights
  in feet: a foundation, a band between floors. Start a foundation at -5. Add `"wall": "front"` to color one side only.
  Usually set after the first build, from `paint.png`. The projected photo is a check, never a texture for the model.
- `notes`: anything important the keys cannot say. `skip`: a reason, if the photo is unusable or shows another building.

## Example

```json
{"material": "wood", "colors": {"wood": "#b9bd9f", "trim": "#dad8c8", "door": "#5a6445"},
 "marks": [[662, 98, "A.r0"], [272, 445, "A.fl"], [1100, 388, "A.fr"]],
 "edges": [[285, 445, 275, 715, "A.fl"], [1085, 395, 1115, 715, "A.fr"]],
 "porches": {"bay 1": {"top": 9.3, "levels": [2], "rail": false, "gable": 4, "steps": "front"}},
 "openings": [{"on": "front A", "px": [[440, 312, 515, 462], [832, 310, 918, 447]], "door": [[605, 530, 752, 735]]}]}
```

## Before you finish

Count the windows on each visible wall and check that you listed them all. Check that windows on one floor line up, and
that each mark's name matches its place on the plan. Cars, trees and neighboring houses are not part of the building.
