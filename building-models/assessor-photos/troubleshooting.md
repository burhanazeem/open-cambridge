# When something goes wrong

## Preparing

| Message | What to do |
| --- | --- |
| `not a building row` | Look the building up with `find.py` |
| `no photo for this building` | Ask for an [authorized local photo](city-photos.md#use-a-photo-a-person-saved) or choose another building |
| `may show a neighbor` | Those pictures come from the lot next door. Use one only if it clearly matches this building's outline |
| `missing from the mirrors` | A listed file isn't on the mirror. The other photos are used. If there are none, ask for an [authorized local photo](city-photos.md#use-a-photo-a-person-saved) |
| `no photo from those years` | Leave out `--years`, or name others |
| `the photo's address should start with` | Copy the address of the photo itself, not the page |
| `is not a picture` | You may have saved the page. Open the photo by itself and save that |
| `account ... is on lot ...` | The City page is for another lot. Check the address you searched for |
| `account ... is not on this building's lot` | Run `find.py` with the row to see its accounts |
| `building-models/work/... exists` | It's already prepared. Work there, or move the folder away to start again |
| `could not place this building` | It has no street nearby. Skip it |
| `would have contacted a City website` | Stop and check the [source options](city-photos.md). Keep automated runs on saved inputs. |
| A download error | The photo site or laser archive may be down. Run `check_setup.py`, then try again later |

## Before building

| Message | What to do |
| --- | --- |
| `Only 0 roof returns` | The laser scan of spring 2021 has no building here. Skip the row. `scan.py` finds these before you prepare them |

## Building

| Message | What to do |
| --- | --- |
| `reading.json is not valid JSON` | Look for a missing comma or bracket near the line it names |
| `needs 4, or 3 and two wall edges` | Add marks or edges until twice the marks plus the edges is at least 8 |
| `has local edits` | Someone changed `spec.json` directly. Put the change in `reading.json` instead: `set`, `drop` and `parts` cover it |
| `is too small for a door` | Fix the door's box, or draw it as a plain block |
| `off the wall, left out` | The box missed its wall, or is under 1 ft tall or 0.6 ft wide, which the kit drops. Check the wall's name, then the camera. For a real window that is too small, see "Small lights" in [parts.md](parts.md#lessons-from-later-models) |
| `more: ... is not another photo` | Name a photo from the work folder, and use each one once |
| `are the same place, seen in two photos` | You listed one window in both photos. Remove it from one |
| `has no solved camera` | That photo needs more marks or edges |
| `loose pieces` or `Not watertight` | A part doesn't touch the building. The message gives its place. Move or drop it |
| `corners renamed to fit` | The kit changed a corner name for you. Check that it was right |
| `LOOK: the glass of ... overlaps` | Two windows are drawn over each other. Usually one is an automatic guess: put its wall in `blank`. If both are real, correct their edges |
| `LOOK: drop: no drafted part is called`, or `set:` | The name must match exactly, and `*` doesn't work. `part.py DIR list` prints the names |
| `LOOK: openings, ...: glass_from is only for doors` | Move it to the entry that lists the door |
| `LOOK: no camera was solved` | Add marks |
| `was changed after the last build` | `reading.json` is newer than the model. Run `apply_row.py`, look at the pictures again, then save |
| `doesn't rebuild the same`, `no longer builds as saved` | Look for `steps` marked `guess`. The kit chooses their number from the height above the ground, and a tiny rounding can add or remove one. Give them `to`, the height of the ground at their foot in feet. Then build and save again |

## It builds, but looks wrong

| You see | Usual cause |
| --- | --- |
| Everything is shifted or tilted | A wrong corner name |
| The camera is 20 ft up, or underground | One or two marks at the back are on the wrong corner |
| Doors and steps are too high | There is no mark at ground level |
| An outside stair is a solid block under a high deck | `steps` are solid unless you add `"open": true`. [parts.md](parts.md#examples) shows a stair with two flights |
| A wall you can see has windows that aren't there | You listed nothing for it, so the kit guessed. List its windows, or put it in `blank` |
| A porch is a solid box | Add it to `porches` |
| A window is marked `BURIED` | It's behind another wall. Check which wall it's on |
| The roof of a porch, shed or garage is missing | The laser filed it as plants. Run `low_roofs.py`, and add the roof from the plane it prints |
| Most of the main roof is missing | Trees cover it, or it's filed as plants. Skip the building |
| The overlay is good but the model lacks a dormer or chimney | The gate can't notice this. Compare the photo and laser, then add it or explain it |
| Attached houses show a shared chimney twice, or in two colors | Run `neighbors.py` on both rows. See [Compare attached houses](review.md#compare-attached-houses) |
| `Rebuild with python3 buildings/build.py` | The index of modeled buildings is out of date. See [Update the index](sharing.md#update-the-index) |

## Known gaps

- For a solid door, put `"glass": false` in its `openings` entry. To set where the glass starts, use `glass_from`, and for how close it comes to the edges, `glass_inset`.
- If you list no window on the slanted side of a bay, the kit copies the front ones and labels them as seen in the photo. Say so in `unresolved`.
- Recessed entries, angled buildings and fronts behind trees often need a stronger AI model or a person.
- A building that already has a model may also be packed for Walk. If you replace its spec, `test_records.py` fails until a maintainer packs it again.

## Start a building over

Move its folder out of `building-models/work/`, and run `prepare.py` again. Photos you already have aren't downloaded twice. To go on from your old reading, copy `reading.json` from the folder you moved into the new one, then run `apply_row.py`. This is also how to change a model whose folder was [cleaned up](sharing.md#clean-up).
