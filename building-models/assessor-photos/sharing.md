# Save and share

## Before you save

- [ ] The photo shows this building, and you can say how you know
- [ ] You looked at the pictures in [review.md](review.md), not only the gate
- [ ] Someone who didn't make the model reviewed it, and you dealt with what they found
- [ ] The roof misses by 0.5 ft or less, and is at least 90% covered
- [ ] `notes` says how you matched the photo, its date if known, and what you read. It says what came from older photos, and why you left out any photo of this building
- [ ] `unresolved` lists every guess, every wall no photo shows, and every warning you accepted
- [ ] There is nothing about owners, residents, people or license plates

Both are lists of sentences:

```json
"notes": ["The house number and three-sided front bay match the plan.", "The photo is dated January 29, 2020. Its windows, door and porch were read."],
"unresolved": ["No photo shows the back or right side. Their windows are guesses."]
```

The date must be printed on the photo or listed as `taken` in `facts.json`. Otherwise write that it's unknown. December 2026 is when the mirror was made, not when a photo was taken. Camera dates can be years off, so [check it against the folder](city-photos.md#when-was-a-photo-taken) first.

## Save

```bash
.venv/bin/python building-models/model.py save building-models/work/8004 --with-build
```

This writes `building-models/specs/8004.json`. It holds the measurements, the photo's web address and checksum, and who read it. It holds no photo. `--with-build` lets others rebuild the model without the photo.

Never change a photo's address or checksum in this file.

## Update the index

The project keeps an index of modeled buildings. Update it after you save, or the project's check will fail. This needs Node:

```bash
.venv/bin/python buildings/build.py
```

It rewrites `buildings/coverage.json`. Never edit that file by hand. If it has a merge conflict, take the version from `main` and run this again.

## Check

```bash
.venv/bin/python building-models/test_records.py
```

It should end with `OK`. Then look at what Git sees:

```bash
git status --short
```

**Only files in `building-models/specs/` and `buildings/coverage.json` should be listed.** If a photo or anything else shows up, find out why before going on.

## Open a pull request

An assistant does this only when the person asks.

1. Commit the spec files and `buildings/coverage.json` on your branch and push to your fork.
2. Open a pull request against `main`. [examples/pull-request.md](examples/pull-request.md) is a template.
3. Keep it to buildings. Changes to scripts or instructions go in a separate pull request.
4. Leave `SHA256SUMS` alone. The project owner updates it, and only the owner merges.

`review.png`, `compare.png`, `drape.png`, `windows.png`, `openings.png`, `paint.png` and `story.png` can all contain the photo, so don't attach them. `views.png` shows only the model and is safe to post.

## What happens next

Saving a model doesn't put it in Walk, the project's 3D street view. That's a separate step for maintainers, because it changes large shared files and has to respect buildings that were already drawn by hand. Don't run `walk.py` or `walk_details.py` as part of this work.

## Clean up

A work folder takes 20 to 50 MB. Clear it once the model is saved and reviewed, a person has looked at it, and you expect no more changes. This lists what would go and deletes nothing:

```bash
.venv/bin/python building-models/assessor-photos/tools/clean.py 8004
```

Read the list. If there is something you want, move it out first. Then delete for good:

```bash
.venv/bin/python building-models/assessor-photos/tools/clean.py 8004 --reviewed
```

It keeps `review.png`, `views.png` and the small JSON files, including `reading.json`. It leaves the folder alone if the model isn't saved with `--with-build`, if the folder has changes you didn't save, or if the saved model doesn't rebuild the same. `--reviewed` is your word that someone who didn't make the model checked it. The script can't tell.

`review.png` contains the photo, so it still stays on your computer. Downloaded photos stay in `building-models/work/photos/`.

**Delete your own scratch files too**: crops, test scripts and copies you made anywhere else. Delete only files you made, by name. If you aren't sure who made one, leave it and say so.

To change a model after this, follow [Start a building over](troubleshooting.md#start-a-building-over).
