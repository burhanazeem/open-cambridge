# Central Square from street photos

Walk's Central Square storefronts, signs and road surface are drawings measured from OpenStreet3D's street photos and laser scan (October and November 2026). The photos aren't in the project, and nothing in Walk shows one.

The data is "OpenStreet3D, built by Cyvl and contributors", CC BY-NC 4.0. Drawings measured from it carry the same credit and terms, apart from the project's MIT code. That covers `fronts/`, `street/`, `viewer/measured-fronts.json` and `walk/central-street.json`.

[GUIDE.md](GUIDE.md) explains the whole process step by step, the problems we ran into and what we'd improve.

## Storefronts

[fronts/README.md](fronts/README.md) explains the format. To change one, edit its file in `fronts/`, then run these from the project folder.

```sh
python3 walk/cyvl-build/fronts/build.py
python3 street_build.py
```

`fronts/sources.json` names the photo behind each stretch of each wall.

## Road surface

`walk/central-street.json` holds paint, manhole covers, drains, cracks and stains as shapes, and `viewer/central-street.mjs` draws them. It comes from `street/street.py`:

- Paint starts from the City's marking shapes. The photos say which are still there, what color they are and how worn they look. Markings the City doesn't have were traced.
- City Hall's colored crosswalks were read stripe by stripe.
- Covers and "no bikes" stencils were found as circles, then sorted by eye. Their numbers in `street.py` point into `street/lids.json`.
- Cracks are thin dark lines at least 2.6 feet long. Finer ones are missed, and a pole's shadow may have got through.

`street/sources.json` lists the photos taken along the street and where each was taken.

## Rebuild from the photos

The other scripts download the photos and scan, work out where each photo was taken, and straighten the walls and pavement.

1. `start.mjs`, `roofs.py` and `geo.py` get the coordinates, footprints and roof heights from this project. `survey.py` lists the photos and scan tiles.
2. `go_fetch.sh` downloads them. Central Square's 2,200 feet took about 36 GB.
3. `poses.py` matches each photo to the scan.
4. `go_build.sh` straightens the walls and pavement into `walk/cyvl/`, which git ignores.
5. `walls/readsheet.py` makes a picture of each wall to measure from, and `walls/compare.py` puts a drawing next to it.
6. `street/strip.py`, `street/lids.py` and `street/street.py` trace the road.

In these scripts, replace `/path/to/open-cambridge` with this project's folder and `/path/to/work` with a folder for the downloads.

## Limits

- Parked cars, trees and patios hide parts of some walls. Each file's `uncertain` list says what was guessed.
- How deep a doorway goes is an estimate.
- Sun and shade were taken out of the photos, so colors are close, not measured.
- Don't use these drawings as evidence. Go back to the photo.
