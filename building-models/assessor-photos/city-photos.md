# Photos and sketches

## The December 2026 archive

`https://housing.crschmidt.net/cambma-images-dec2026/` holds copies of the photos and building sketches on the City's property pages in December 2026. It is the main source for new models. Its `llms.txt` describes the files.

You don't need to look anything up in it. `find.py` says what a building has, and `prepare.py` downloads up to three photos and two sketches.

- **Files keep the City's names**, such as `photos/0157/hotel_157424.JPG`. They can't be guessed from the account number. [photo-index.csv](photo-index.csv) lists them.
- **Some listed photos may not have been copied yet.** `prepare.py` then says `of 2026 not copied yet`, and uses the copy from 2021 or 2019 instead. The last line says `from 2019 or 2021`. Try again later if the older photo isn't good enough.
- **Condo units repeat the photo of their building.** `prepare.py` leaves out repeats.
- **Large photos were reduced** to fit 2000 by 2000 pixels. The kit works at 1600, so nothing is lost for modeling.
- **Don't download `index.sqlite`.** It includes owner names and addresses, which don't belong in this work. Nothing here needs it, except the script maintainers use to renew the photo index.

**To choose the years yourself**, name them in order. Do this when an older photo shows a wall that the 2026 one hides:

```bash
.venv/bin/python building-models/assessor-photos/tools/prepare.py 8004 --years 2026,2021
```

The older photo may show the building before changes. Take colors, doors and windows from the newest one.

## Sketches

`sketch-0.png` in the work folder is the assessor's plan of the building, with each side's length in feet. It is a good check on what the photo can't show: rear porches, decks, bays, and how many floors each part has.

Each area lists its floors as codes, one above the other. `(x2)` after a code means two floors of it:

| Code | Meaning |
| --- | --- |
| `BAS` | First floor |
| `FUS` | Finished upper story. `F_3` and up cover several floors |
| `TQS`, `FHS` | Three-quarter story, half story |
| `FAT`, `UAT` | Finished or unfinished attic |
| `FBM`, `UBM`, `SBM`, `CRL` | Basement, finished or unfinished, semi-basement, crawl space |
| `FOP`, `FEP`, `FSP` | Porch: open, enclosed, screened |
| `DKW`, `DKM`, `PTO` | Wood deck, masonry deck, patio |
| `P_2`, `P_3` | Balconies on 2 or 3 stories |
| `OVH` | Overhang |
| `FGR`, `FCP` | Garage, carport |

- **It has no scale, compass or street.** The front is usually at the bottom, but not always. Match its shape and lengths to the plan first, since it can also be mirrored or turned.
- **It doesn't replace the outline or the laser.** Lengths are rounded, and the drawing may be out of date. Never move a wall that the laser measured to fit it.
- **On a condo unit's account it may show only that unit.** On a lot with several buildings, check which one it shows.
- **It gives no heights.** A porch or deck known only from the sketch is `record`, with its height a `guess`. Say so in `unresolved`.

## Use a photo a person saved

When every photo shows another building or hides the parts you need, use one a person has saved and is authorized to share for this work. Skip the row if the match remains uncertain.

The archive already has what the City showed in December 2026, so this helps only with newer photos, or ones not copied yet. A person can look in the [Property Database](https://www.cambridgema.gov/propertydatabase). `find.py` prints a link when it knows the account. Save just the photo and keep its original URL. Then give its file, the photo's address and the account number, which is the number at the end of the page address.

```bash
.venv/bin/python building-models/assessor-photos/tools/prepare.py 8004 --account 12345 --city-photo ~/Downloads/house.jpg "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/0123/house.jpg"
```

This contacts nobody at the City. The address may also start with `https://www.cambridgema.gov/PropertyDatabase/Photos/`. Keep it as you found it. Repeat `--city-photo` to add another, up to three. If the row is already prepared, first move its folder out of `building-models/work/`.

**If you keep many photos**, put them in one folder with an `index.csv` that has the columns `file`, `map_rows`, `city_account` and `city_url`. Set `OPEN_CAMBRIDGE_PHOTOS` to that folder, and `find.py` also lists your copies for a row, including ones filed under another building on the same account. It says when two photos are the same file. Nothing is uploaded.

## Don't fetch City pages

The City's [robots.txt](https://www.cambridgema.gov/robots.txt) disallows automated access to `/propertydatabase/`. A contributor's approval of a row does not grant permission from the City. Assistants and batch jobs must not open the property pages, by any tool, or collect account details. Nothing in this folder does, and with the archive there is no need to. If there is no usable photo, ask for one as above or skip the row.
