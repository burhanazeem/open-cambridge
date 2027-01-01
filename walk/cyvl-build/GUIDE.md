# Guide: a street drawn from street photos

This is how we rebuilt Central Square's storefronts and pavement in Walk, and how you can do the same for another street. We measured 78 walls on 46 buildings and about 2,200 feet of Mass Ave from OpenStreet3D's photos and laser scan. Everything you see in Walk is a drawn shape. The photos are only for measuring.

[README.md](README.md) says which files to edit for a small fix. [fronts/README.md](fronts/README.md) has the storefront format. Read this guide if you want to start a new street, or if you want to improve the method.

## Method

1. We download the 360° photos and the laser scan for one stretch of street.
2. We work out where each photo was taken by matching it to the scan.
3. We use the scan's shape to straighten the photos into flat pictures. Each wall gets one, seen square on, and the road gets one, seen from above. In these pictures a foot is the same length everywhere.
4. We measure from those pictures. A storefront becomes a short JSON file of doors, windows, trim and signs in feet. The road becomes outlines of paint, covers and cracks.
5. Walk draws those files as 3D shapes on the City's building footprints.
6. We put each drawing next to its photo at the same scale, fix what's different, and repeat.

## Before you start

- **Software:** Python 3.13, Node 24 and Google Chrome. The Python packages are `numpy scipy opencv-python-headless pillow requests brotli torch kornia`.
- **Computer:** we used a Mac. `match.py` asks for Apple's graphics processor (`mps`), and `walls/compare.py` has the Mac path to Chrome, so change those two lines on another system.
- **Space:** the scan took 21 GB and the photos took 15 GB for 2,200 feet.
- **Time:** finding the camera positions was the slowest part. The first 843 photos took about an hour and a half with two copies of the script running. Straightening everything took about 8 minutes after that. Reading and drawing the walls took the most attention.
- **License:** the data is "OpenStreet3D, built by Cyvl and contributors", CC BY-NC 4.0. Drawings measured from it need the same credit and carry the same noncommercial terms, apart from the project's MIT code.

Search the issues and pull requests for your street first, and start with one block.

## Steps

### 1. Folders

Make a work folder outside the project, with this layout. Replace `/path/to/work` and `/path/to/open-cambridge` in the scripts with your own folders.

| Folder | Contents |
| --- | --- |
| `work/cyvl` | the `.py` and `.sh` files from this folder, and a Python environment called `env` |
| `work/cyvl/area`, `pics`, `depth` | downloads, which start empty |
| `work/pave` | the files from `street/` |

### 2. Street

First write an `area.json` that says which street you want. `line` is the middle of the street, as `[east, north]` points in Walk's feet. This is Central Square's.

```json
{"name": "central", "title": "Central Square", "line": [[3312.6, -5370.9], [2558.7, -4809.5], [1536.0, -3994.3]]}
```

For another street, `line.py` shows how we took the line from Walk's own streets. You'll also need to move the grid in `start.mjs` and check `LIFT` in `geo.py`, which is the height difference between the scan and Walk. We measured 94.8 feet in Central. `street/strip.py` has the Central folder and starting point written into it.

Then run these in `work/cyvl`. The first two get Walk's coordinates, building footprints and roof heights.

```sh
node start.mjs /path/to/open-cambridge
python3 roofs.py /path/to/open-cambridge
env/bin/python geo.py
env/bin/python survey.py
```

`geo.py` prints how well the coordinates fit and how many walls it found. `survey.py` prints how many photos and scan points there are. Look at both before you download anything.

### 3. Downloads and camera positions

```sh
./go_fetch.sh
env/bin/python poses.py
```

`poses.py` can start while the downloads are still running. It prints an error for each photo in thousandths of a radian. If one drive is much worse than the others, look at its clock first (see Problems).

If some walls have too few photos, `more.py` fetches the ones that were skipped. Then run `PHOTOS=central360_more.json TAG=_more env/bin/python poses.py`.

### 4. Straightened pictures

```sh
./go_build.sh
PYTHONPATH=. env/bin/python /path/to/open-cambridge/walk/cyvl-build/walls/readsheet.py read
```

You'll get a clean picture of each wall at 15 pixels per foot in `read/`, and a second copy with a grid in feet. The pavement pictures go to `walk/cyvl/`, which git ignores.

### 5. Storefronts

Write one file per wall in `fronts/`. Start from one that's already close to its photo, such as `17033.json`.

1. Check whether the building already has a good model. If it does, use `"add": true` and draw only the signs and missing pieces.
2. Draw the whole street storey, from one end of the wall to the other. Most fronts need 25 to 70 parts.
3. Add the upper floors if you can count the windows. If you can't, leave `upper` out and Walk keeps its own.
4. Use real depth. Put doors in a `recess`, and give raised letters a `raise`.
5. Take the words on a sign from the photo, because the lists of shops can be old. If you can't read a sign, draw the board and leave it blank.
6. Redraw logos from shapes. You can check the shop's own website for the spelling and colors.
7. Draw murals as broad areas of color. Leave out faces, phone numbers and license plates.
8. Write down anything hidden or guessed in `uncertain`.

Then compare it with the photo. This puts the photo above the drawing at the same scale. Most walls needed two or three rounds.

```sh
env/bin/python /path/to/open-cambridge/walk/cyvl-build/walls/compare.py 17033 40
```

Several people or coding assistants can work at once if each takes different walls. We had seven assistants drawing at the same time, each with the same written instructions and two finished examples. Only one person should run `fronts/build.py`, at the end.

### 6. Pavement

Run these in `work/pave`.

```sh
node walks.mjs /path/to/open-cambridge walks.json
../cyvl/env/bin/python strip.py
../cyvl/env/bin/python lids.py
../cyvl/env/bin/python street.py
```

`strip.py` makes one long straight picture of the road. `lids.py` finds circles that might be manhole covers. `street.py` checks the City's painted markings against the picture, traces what the City doesn't have, and writes `walk/central-street.json`.

Parts of `street.py` only apply to Central Square: the list of real covers, the colors of the City Hall crosswalks, and the white hatching beside the bike lane. We read those by eye. You'll need to replace them for another street.

### 7. Walk

From the project folder:

```sh
python3 walk/cyvl-build/fronts/build.py
python3 street_build.py
python3 check_project.py --viewer
```

Look at every wall in Walk next to its photo, from the front and from an angle. Look at the road from above, and check a phone, night and the Rooftops view as well.

## Problems

### Position and shape

| Problem | Cause | Fix |
| --- | --- | --- |
| The scan sat about 4 feet off our map. | The scan uses a global coordinate system and the City's maps use one that moves with North America. | `start.mjs` converts between them. That brought it to within about half a foot of our curbs. |
| Photos didn't line up with the scan. | The camera's clock ran 0.316 seconds behind the scanner's, and one drive was about 0.6 seconds off. | `poses.py` adds the 0.316 seconds. The quality filter fits the rest for each drive. |
| Good photos were thrown out. | One drive had two runs hours apart, and we'd treated them as one. | We split drives wherever there's a long gap. |
| Pavement from different drives didn't meet. | Their GPS disagreed by up to about a meter. | `register.py` compares the drives every 10 meters, and `fixes.py` shifts them to agree. |
| We lit walls that should have been in shade, and the reverse. | We'd used the zoning height limit as the building's height, and stray scan points looked like rooflines. | `roofs.py` takes real roof heights from the City, and we cap each building at its recorded peak. |

### Downloads

| Problem | Cause | Fix |
| --- | --- | --- |
| Only about 410 of 1,872 extra photos could be used. | For many of them the car was standing still, so they repeated views we already had. | Check for distinct positions before downloading. |
| Scan tiles arrived incomplete. | Some downloads were cut short. | `potree.py` tries again when a piece comes back short. |

### Drawing

| Problem | Cause | Fix |
| --- | --- | --- |
| Brick and stone looked the wrong color. | Walk's lighting makes wall colors warmer and stronger than the color you type in. | Compare the finished view with the photo and adjust. Our first try turned the walls pink. |
| Caffè Nero had smooth walls, and Life Alive's red stone had bricks on it. | Walk guessed brick from the color alone. | A front can now list its `brick` and `stone` colors. |
| The hatching beside the City Hall bike lane was missing. | The paint was too faint to trace, and nothing told us it was missing. | We found it by eye and measured it from the picture. |
| We drew cracks that aren't there. | Walk lays a stock asphalt picture under every road, and it has its own cracks. | We turned that off on this stretch. |
| Paint vanished in the Rooftops view. | It was grouped with details that Walk hides from above. | It's now attached to the ground. |
| The ground had too many separate pieces for the project's speed limit. | Paint and covers were two pieces. | They share one now. |
| The new road data pushed Walk's first download 7 KB over its limit. | The outlines were stored as full positions. | `street.py` stores each point as a step from the one before, which is smaller and loses nothing. |
| Surfaces flickered. | Two pieces sat at the same depth. | Keep them at least 0.03 feet apart. |

### Approach

We tried two other ideas first. Showing the scan as dots looked like a layer on top of the city, not part of it. Putting the photos on the walls and road looked real from the right spot, but it brought in smears, parked cars, shadows and 43 MB of pictures, and nobody could fix a single window. Drawing shapes took more reading, but anyone can edit them, they work in every light, and the finished file for all 78 fronts is 759 KB.

## Accuracy

- We compared the drawings with the straightened photos, and the ones we checked closely were within a few inches. We haven't checked any of them with a tape measure on the street.
- The straightened photos bend and double at the seams, most of all on upper floors.
- Trees, parked cars and patios hide parts of some walls. We repeated the bays we could see.
- We estimated how deep doorways are.
- Colors are close, not measured.
- The cracks are a sample. Fine ones are missed, and a pole's shadow may have been traced as one.
- We didn't measure the sidewalks.
- The photos are from October and November 2026. Shops change.
- We ran these scripts in stages while we were writing them. Nobody has yet run the whole set from an empty folder.

## Improvements

These are in the order we'd do them.

1. **Clean run:** run every step from an empty folder on one new block, and fix whatever breaks.
2. **Settings:** put the folder paths, the street and the height difference in one file. Now they're spread over several scripts.
3. **Street markings:** move the Central-only lists out of `street.py` into a data file, so another street doesn't need a changed script.
4. **Missing paint:** compare the finished road with the photo automatically and point out bright shapes we didn't draw. That would have caught the hatching.
5. **Color:** render each wall, compare it with the photo, and suggest a corrected color. We did this by hand for a few walls.
6. **Field check:** measure five or six storefronts and crosswalks in person, so we can say how accurate this really is.
7. **Second reader:** have someone who didn't draw a wall check its signs and window count.
8. **Photo choice:** skip photos taken while the car was standing still before downloading them.
9. **First draft:** find windows and doors automatically and write a rough file for a person to correct.
10. **Sidewalks:** measure curbs, ramps, brick and tree pits the same way.
11. **Changes over time:** when newer photos come out, compare them with the drawings and list the shops that changed.
12. **Smaller pull requests:** send one block at a time. The rebuilt Walk files change in every pull request, so long-lived branches fall behind quickly.
