# Photos and sketches

The City of Cambridge keeps an assessment record for each property: a house, a whole apartment building or campus, or a single condo unit. This guide calls each record an **account**. The City attaches two kinds of pictures to them:

- **Photos** of the property, mostly taken from the street. Many accounts have one, and large sites can have dozens.
- **Sketches**, a measured plan of each building on the property, with its floors, porches and decks.

These records have been copied to [mirrors](#mirrors) on housing.crschmidt.net. Anyone working on Open Cambridge can get the pictures there easily, without putting load on the City's website.

You don't need to look anything up yourself. `find.py` says what a building has. `prepare.py` downloads every different photo and every sketch from the lots under the building, from the mirrors only.

## Photos

**Model from every photo that shows something different about your building.** Leave out the ones that show only other buildings: a 2026 record can have photos of a whole site. The photos come from three years: 2026, 2021 and 2019. The older ones were often taken from another spot, so they can show a side, the rear, or a part hidden in the 2026 photo. In `reading.json`, the main photo goes under `photo` and each other one that adds something under [`more`](reading.md). The kit puts them all under `photos` in `spec.json`. Say in `notes` what you took from an older photo, and why you left out any photo of your building.

**The 2026 photo is the main one** if it shows the building well, and it decides the colors, since it is the most recent. Where photos disagree about anything else, such as doors, windows or a porch, go with the newest one that shows it. Take a color from an older photo only for a part no newer photo shows.

- **A lot can have many photos, and nothing says which building each one shows.** When there are several, look at `photos.jpg` in the work folder first. It shows up to nine with their names and years, and the rest are in `photos-2.jpg` and so on. Pick out the ones of your building, then open their `read-photo-` sheets.
- **The photo's address in `facts.json` says which mirror it came from**, and so does the last line `prepare.py` prints.
- **A photo from the 2026 mirror may be older than 2026.** One lot has photos dated 2017, 2021 and 2025. If there are several of your building, use the latest. Compare the date printed on the photo, or `taken` in `facts.json`, with [the number of its folder](#when-was-a-photo-taken), since some camera dates are wrong.
- **A photo or sketch can come from the lot next door**, since a building's outline can overlap two lots. The last line `prepare.py` prints names those pictures, and `photos.jpg` and `sketches.png` show their lot. In `facts.json` they have `from_lot`. They may show a neighbor, so match them with extra care.
- **The same picture often appears twice**, in two years or on two condo units. `prepare.py` keeps it once, from the newest year.

To use only some years, name them in order:

```bash
.venv/bin/python building-models/assessor-photos/tools/prepare.py 8004 --years 2026,2021
```

### When was a photo taken?

`taken` in `facts.json` is the date the camera saved in the file. **It can be wrong by years**, and so can a date printed on the photo, since both come from the camera's clock. Many photos have no date at all.

- One City camera, the Canon ELPH 360, was often set four years early. A photo it dated July 2019 was filed among ones from mid-2023, and one it dated March 2022 among ones from early 2026. At other times its dates were right.
- A date in 1980 means the clock was never set.

To check a date from the 2026 mirror, look at the folder in the photo's address. The City numbered these folders in order, so `photos/0147/` was filled in mid-2023:

| Folder | Filled in about |
| --- | --- |
| `0132` to `0135` | 2019 |
| `0136` to `0137` | 2020 |
| `0138` to `0140` | 2021 |
| `0141` to `0144` | 2022 |
| `0145` to `0148` | 2023 |
| `0149` to `0153` | 2024 |
| `0154` to `0158` | 2025 |
| `0159` to `0163` | 2026 |

The years come from the camera dates of about 150 photos, and the first or last folder of a year can hold a few from the year beside it. The folder says when a photo was filed, so an old photo could still be in a new folder. If the two disagree by years, call the date uncertain in `notes` and give both. Folders such as `photos/00/06/` don't follow this order, and the year of `0131` is unknown, since its photos have no camera dates.

## Sketches

`sketch-0.png` in the work folder is an assessor's plan of a building, with each side's length in feet. If it has `from_lot` in `facts.json`, it may be the plan of the building next door. **If there is more than one, find yours in `sketches.png` first.** It is a good check on what the photo can't show: rear porches, decks, bays, and how many floors each part has.

A lot with several buildings has a sketch for nearly every one, and `sketches.png` shows up to nine, with your building's own addresses and size at the top. The rest are in `sketches-2.png` and so on. To find yours, look for:

1. **The address or building name** typed on the sketch. It may be cut off, such as `1-3 HA` for Harvard Street, or use a street the lot faces on another side.
2. **The lengths and shape.** Compare them with the size at the top and with the plan in `read.png`. Porches and steps in the walls help when several buildings are the same size.

If two would fit equally well, use neither and say so in `unresolved`. The facts in `facts.json`, such as stories and wall type, come from only one building of such a lot, so don't rely on them there.

Each area lists its floors as codes, one above the other. `(x2)` after a code means two floors of it:

| Code | Meaning |
| --- | --- |
| `BAS` | First floor |
| `FUS`, `F_3` to `F11` | Finished upper story, or that many of them |
| `FQS`, `FHS`, `TQS` | Finished quarter, half and three-quarter story |
| `UHS`, `UQS` | Unfinished half and three-quarter story |
| `FHI`, `TQI` | Half and three-quarter story with inferior finish |
| `FAT`, `UAT` | Finished and unfinished attic |
| `UBM`, `FBM` | Basement, finished basement |
| `SBM`, `SBU` | Semi-basement, finished and unfinished |
| `BGR` | Basement garage |
| `CRL`, `SLB` | Crawl space, slab |
| `FOP`, `FEP`, `FSP` | Porch: open, enclosed, screened |
| `P_2` to `P10` | Balconies on that many stories |
| `DKW`, `WDK`, `DKM`, `DKR` | Deck: wood (two codes), masonry, roof |
| `PTO`, `CAN`, `GRN` | Patio, canopy, greenhouse |
| `OVH`, `CTH`, `OPN` | Overhang, cathedral ceiling, open area |
| `FGR`, `GA1`, `FCP` | Garage (two codes), carport |
| `UST`, `UFA`, `OTH` | Unfinished utility or storage, unfinished area, other |

These are all the codes in 5,135 saved models, with the names the City's property pages give them. Two more, `DCK` and `STG`, have no name there. We know of no complete list from the City, so a rare code may be missing. Don't guess what one means: write it in `unresolved`.

- **It has no scale, compass or street.** The front is usually at the bottom, but not always. Match its shape and lengths to the plan first, since it can also be mirrored or turned.
- **It doesn't replace the outline or the laser.** Lengths are rounded, and the drawing may be out of date. Never move a wall that the laser measured to fit it.
- **A condo unit's sketch may show a whole building, one townhouse in a row, or only part of a floor.** Units' sketches are included, after those of whole buildings. One building can need several: 41 Cushing Street is four townhouses side by side, each with its own sketch 14 ft wide. Compare the lengths with the outline before you use one.
- **It gives no heights.** A porch or deck known only from the sketch is `record`, with its height a `guess`. Say so in `unresolved`.

## Mirrors

| Saved in | Address | What it has |
| --- | --- | --- |
| December 2026 | `https://housing.crschmidt.net/cambma-images-dec2026/` | **The main source.** All the photos and sketches of each account |
| 2021 | `https://housing.crschmidt.net/cambma-images-2021/` | One photo for each account, no sketches |
| 2019 | `https://housing.crschmidt.net/prop-images/` | One photo for each account, no sketches |

**The 2026 mirror** has an `llms.txt` that describes its files.

- **Files keep the City's names**, such as `photos/0157/hotel_157424.JPG`. They can't be guessed from the account number. [photo-index.csv](photo-index.csv) lists them.
- **Large photos were reduced** to fit 2000 by 2000 pixels. The kit works at 1600, so nothing is lost for modeling.
- **Don't download `index.sqlite`.** It includes owner names and addresses, which don't belong in this work. Nothing here needs it, except the script maintainers use to renew the photo index.

**In the 2021 and 2019 mirrors**, each file is named for its account, such as `prop-images/7316.jpg`. Not every account has one.

## Use a photo a person saved

When every photo shows another building or hides the parts you need, use one a person has saved and is authorized to share for this work. Skip the row if the match remains uncertain.

The 2026 mirror already has what the City showed in December 2026, so this helps only with newer photos. A person can look in the [Property Database](https://www.cambridgema.gov/propertydatabase). `find.py` prints a link when it knows the account. Save just the photo and keep its original URL. Then give its file, the photo's address and the account number, which is the number at the end of the page address.

```bash
.venv/bin/python building-models/assessor-photos/tools/prepare.py 8004 --account 12345 --city-photo ~/Downloads/house.jpg "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/0123/house.jpg"
```

This contacts nobody at the City. The address may also start with `https://www.cambridgema.gov/PropertyDatabase/Photos/`. Keep it as you found it. Repeat `--city-photo` to add another, up to three. If the row is already prepared, first move its folder out of `building-models/work/`.

**If you keep many photos**, put them in one folder with an `index.csv` that has the columns `file`, `map_rows`, `city_account` and `city_url`. Set `OPEN_CAMBRIDGE_PHOTOS` to that folder, and `find.py` also lists your copies for a row, including ones filed under another building on the same account. It says when two photos are the same file. Nothing is uploaded.

## Don't fetch City pages

The City's [robots.txt](https://www.cambridgema.gov/robots.txt) disallows automated access to `/propertydatabase/`. A contributor's approval of a row does not grant permission from the City. Assistants and batch jobs must not open the property pages, by any tool, or collect account details. Nothing in this folder does, and with the mirrors there is no need to. If there is no usable photo, ask for one as above or skip the row.
