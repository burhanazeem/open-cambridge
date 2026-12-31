# Measured fronts

Each JSON file here describes one real wall in Central Square: its doors, glass, trim, awnings and signs, in feet. The measurements come from Cyvl's October and November 2026 street photos, after the laser scan put them square to the wall. The photos themselves aren't in the project. `build.py` checks the files and joins them into `viewer/measured-fronts.json`, which `viewer/measured-fronts.mjs` draws on top of the building's existing shape.

```json
{ "row": 17033, "id": "608-5", "wall": "w17033-0-0", "name": "Barron Building",
  "left": [2368.0, -4717.5], "right": [2330.3, -4687.3], "base": 18.6,
  "parts": [], "upper": [], "uncertain": ["what was hidden or hard to read"], "signs": ["https://page used for lettering"] }
```

`left` and `right` are the ends of the wall as seen from the street, in Walk's feet. `base` is the height where the street storey ends. If `upper` is there, it replaces everything above `base`. If it's missing, Walk keeps its own upper floors. `"add": true` leaves the whole wall as it was and only adds the parts, for buildings that already have a good model.

`brick` and `stone` list the colors in this front that are brick or rough stone. Walk draws bricks or an uneven stone face on every part with one of those colors. Without them, dark reds get bricks and everything else is smooth.

## Parts

`at` is `[x0, x1, y0, y1]`: feet from the left end, then feet above the sidewalk. Colors are `"#rrggbb"`. `z` is how far a surface stands out from the wall, in feet. `"repeat": [0, 12.5]` draws a part again, moved right by each amount.

| type | fields |
| --- | --- |
| `wall` | `c`, `z` .3, `v` and `h` (joints between panels or boards), `joint` .05, `line` (joint color), `over` (true to cross in front of a recess) |
| `blocks` | stone courses: `c`, `z` .5, `course` 1.7, `length` 2.6 |
| `panel` | a frame of moulding: `c`, `z` .4 (the surface it sits on), `b` .14 |
| `window` | `c` frame color, `b` .22 frame width, `z` .34, `v` and `h` (bars), `bar` .16, `grid` [low, high, across, up] for small panes, `sill` color, `room` 2 |
| `door` | `leaves` 1, `c`, `b` .36, `kick` .7, `rail` (height of a middle rail), `z` .36, `room` 3 |
| `arch` | fills between a curve and a straight line above it: `rise`, `c`, `trim` (moulding color), `b` .45. The curve springs from y0. |
| `recess` | a doorway or bay that goes into the building: `deep` 3, `c` (back wall), `side`, `floor`, `ceiling`. It cuts through the building's wall and through any `wall` or `blocks` in front of it. Put the doors and glass inside it with a negative `z`, for example `deep` 3 and a door at `z` -2.8. |
| `awning` | sloping cloth: `out` 3, `c`, `hem` .6, `edge` (hem color) |
| `cornice` | `c`, `out` .9, `teeth` (spacing of brackets under it), `tooth` .45 |
| `swag` | a garland: `c`, `z` .5 |
| `lamps` | gooseneck lights: `xs`, `y`, `out` 1.5 |
| `post` | a round column: `x`, `y0`, `y1`, `d` .8, `z` .8, `c` |
| `sign` | `art`, `z` .5, `box` (color of a cabinet behind it), `deep` .3, `raise` (thickness of raised letters, usually .15 to .4) |
| `blade` | a sign that sticks out and reads from both sides: `x`, `y` [low, high], `out` [from, to], `art`, `c` |

`room` is what shows behind the glass: 1 office or upstairs room, 2 shop, 3 shop door, 6 and 7 other shop interiors, 8 and 9 public rooms.

Pieces that share a surface flicker, so give anything drawn on top a larger `z` than what it covers. Glass sits at `z` and its frame stands .16 farther out. A `sign` over a `wall` with `z` .5 needs `z` .55 or more, and lettering on window glass needs `z` .36 or more.

## Lettering

`art` is a list of steps, in feet from the sign's lower left corner, with y up.

- `["text", words, x, y, height, color, font, width, spacing]`. `x` and `y` are the middle of the word, `height` is the height of the capitals and `width` stretches the word to a measured length. Fonts: `sans`, `heavy`, `light`, `serif`, `book`, `slab`, `round`, `script`, `narrow`, `italic`.
- `["rect", x, y, w, h, color, corner]` and `["line", x, y, w, h, color, thickness, corner]`
- `["disc", x, y, radius, color, ring]`. `ring` is a line thickness and makes a circle.
- `["path", svg, x, y, scale, color, stroke]`. The outline has y up. `stroke` is a line thickness and draws the line instead of filling.

Logos are redrawn from these shapes. Don't paste in image files.

## Sources

The scan and photos are OpenStreet3D, built by Cyvl and contributors, CC BY-NC 4.0. These drawings are measured from them, so they carry the same credit and terms, apart from the project's MIT code. `sources.json` lists the photo files behind each front.
