# Make your first model

Start with the practice building, where the reading is already written. Then do one of your own.

## Part 1: practice on row 18127

This is a white two-story house with black shutters. It already has a saved model, so **don't save this one.** You are only learning what the pieces look like.

**1. Prepare it.** This takes about 10 seconds. The practice reading was made from the older photos, so ask for only those years. For your own buildings, leave `--years` out.

```bash
.venv/bin/python building-models/assessor-photos/tools/prepare.py 18127 --years 2019,2021
```

It should say `18127: READY 2 photo(s) from 2019, 2021, 1 sketch(es), account 20625` and tell you to look at `photos.jpg` first. Everything is now in `building-models/work/18127/`.

**2. Look at `read-photo-0.png` and `read-photo-1.png`** in that folder. There is one sheet for each photo. On the left is the photo with a pixel grid. On the right is a plan with the street at the bottom. The plan names the roof corners: `A.fl` is the front left corner of wing A.

In the first photo a truck hides part of the house. The second is clearer and shows the same walls, so the practice reading uses only the second.

**3. Copy in the practice reading**, and open it next to `read-photo-1.png`:

```bash
cp building-models/assessor-photos/examples/practice-18127.json building-models/work/18127/reading.json
```

Find these in the picture:

- `"photo": "photo-1"` says which photo was read
- `marks` are three roof corners. `[414, 134, "A.fl"]` means the front left corner is 414 pixels across and 134 down
- `edges` are vertical corners of the walls, top and bottom
- `openings` are boxes around the windows and the door, wall by wall

**4. Build it.** `--by-hand` means a person wrote the reading. An AI model uses `--model` and `--thinking` instead.

```bash
.venv/bin/python building-models/assessor-photos/tools/apply_row.py 18127 --by-hand
```

You should see close to this:

```text
roof labeled building: 0.12 ft off at the median, ... 100% covered
photo-1: corners 10.3 px off, ... 6.8 ft above the ground there
gate: pass, outline 0.64, boxes 0.67, door ft 8.1, sill ft 3.0
off the wall: left bay 3 window 3
```

**5. Review it.** Open `review.png`. The gate passed, so is the model right? Compare it with the photo before you read on.

<details>
<summary>What's wrong with it</summary>

- **The chimneys are missing.** The photo shows three. The laser scan of 2021 has no points above the roof there, so the kit drafted none. They may have been taken down after the photo of January 2020, or the scan may have missed them. A careful model would say so in `unresolved`. It should not leave them out silently.
- **One window is missing.** The lower window on the left side missed its wall, so the kit left it out. It is the red box in the second picture and the `off the wall` line in the output.
- **The back and the right side are guesses.** No photo shows them.

A pass means nothing looked wrong to the script. It doesn't mean the model is right.

</details>

## Part 2: a building of your own

**1. Choose one.** List buildings on a street you know that have a photo and no model:

```bash
.venv/bin/python building-models/assessor-photos/tools/find.py --open --street "Aberdeen Ave"
```

You can also look up an address, such as `find.py "16 Aberdeen Ave"`. For a first try, choose a detached house with **no other building on its lot**. Then search the project's open issues and pull requests on GitHub for the row number, to see if someone else is working on it.

The commands below use row 8004. Put your own number in its place.

**2. Prepare it** and open `photos.jpg` in `building-models/work/8004/` if it's there, to compare the photos. With only one photo, open `read.png`. The last line lists the year of each, starting with `photo-0`. Look at `sketch-0.png` too, the assessor's plan with lengths in feet, or find your building in `sketches.png` if there are several. [How to read it](city-photos.md#sketches).

```bash
.venv/bin/python building-models/assessor-photos/tools/prepare.py 8004
```

**3. Check that it's the right building.** Compare the photo with the plan:

- Does the front have the same shape, with bays and porches in the same places?
- Do the stories fit the heights? A story is 9 to 12 ft, and the plan gives roof heights in feet.
- Is the roof the same kind, such as a gable facing the street or a flat top?
- Is there a house number? Does it match the address?
- Does the sketch have the same shape as the plan?
- Has the building changed since the laser scan in spring 2021? A photo from the 2026 mirror can be newer than the scan. If the front or the roof is different, skip it

If the photo shows another building, is mostly hidden by trees, or clearly shows a building that has changed, **stop.** See if [an older photo or one a person saved](city-photos.md) is better, or choose another building. Write down why.

**4. Write the reading.** Save it as `building-models/work/8004/reading.json`. [reading.md](reading.md) explains every key. Spend most of your care on the corner names. One wrong name spoils the whole model. For steps, railings, chimneys or a back door, copy from the examples in [parts.md](parts.md#examples).

**5. Build it.** An AI model gives its exact name and its thinking or effort level. Write `unknown` if you can't tell.

```bash
.venv/bin/python building-models/assessor-photos/tools/apply_row.py 8004 --model MODEL-ID --thinking LEVEL
```

**6. Review and fix.** Follow [review.md](review.md). Change `reading.json` and run `apply_row.py` again. Two rounds are normal. If the overlay still doesn't fit after four, skip the building.

**7. Get a fresh review.** Have someone who didn't make the model check it. That can be another person, or an AI assistant in a new session told to "review the model of row 8004". It follows [agents/reviewer.md](agents/reviewer.md). Don't say what you think of the model first. Check what it finds, then fix what is right. You can skip this for a quick draft, but not before you share.

**8. Save it** when it's right, following [sharing.md](sharing.md). [Clean up](sharing.md#clean-up) when you need no more changes.
