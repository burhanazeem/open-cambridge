# Model many buildings

This page assumes that whoever runs the batch has already settled which buildings to model. An assistant should take the rows or area it was given and start.

Do two or three buildings yourself first. You need to know what a good one looks like before you can judge twenty.

## The workflow

| Step | Who | Done when |
| --- | --- | --- |
| 1. Choose rows | You | You have a list of rows |
| 2. Check the laser, then prepare | Script | Rows with `NO ROOF` are skipped. The others say `READY` |
| 3. Match photos | You or a matcher | Each row is `match`, `doubt` or `wrong`, with a reason |
| | You | You have [checked the other photos](city-photos.md) or skipped rows with no usable photo |
| 4. Pilot | One modeler | Five varied buildings are finished and you like them |
| 5. Model | Modelers, about five rows each | Each row is saved or skipped, with a reason |
| 6. Review | A reviewer who didn't model it | Each row is `accept`, `fix` or `reject` |
| 7. Compare attached houses | You | `neighbors.py` has no unexplained `LOOK` lines |
| 8. Final look | A person | You have looked at every overlay |
| 9. Clean up | You | The work folders of finished rows are cleared |
| 10. Share | You | One pull request with only the spec files and [the updated index](sharing.md#update-the-index) |

**Don't skip the pilot.** A misunderstanding in five buildings takes minutes to fix. In fifty it costs the whole batch.

## Commands

Choose rows. Without `--street` it lists the whole city, in no useful order.

```bash
.venv/bin/python building-models/assessor-photos/tools/find.py --open --street "Aberdeen Ave"
```

Check that the 2021 laser scan has a roof at each one. It needs no photo and takes a minute or two for 50 rows. **Do this before anything else**, and leave out rows that say `NO ROOF`:

```bash
.venv/bin/python building-models/assessor-photos/tools/scan.py 8004 8067 8124 --map
```

- `PARTLY` means much of today's outline had no roof in 2021. The building may be new, enlarged or a replacement, and both the photo and the laser may show an older one. What counts is the `open ground`, where the laser went down to the ground and so nothing stood. Little open ground means trees or wrong labels, and the row is worth modeling. If the photo matches and the main house was scanned, but a small rear part was added later, model it: take the main roof from the laser, draw the addition as a `guess`, and say so in `unresolved`. Skip it if the street front or about half the building is new.
- `SLIVER` and `NO LOT` aren't worth preparing. The first is a leftover of the drawing, the second usually a building across the city line.
- `CHANGED?` means the roof fits, but it also runs past the outline, or City records list a later year built or a permit. A demolished rear wing is harmless. A house built after the photo isn't.
- **`year built` later than the photo means stop.** The photo, the scan and even today's outline can agree and all be out of date. One pilot model fitted all three closely, and then a newer City photo showed that the house had been torn down and replaced. Check the photo's date in `facts.json`, and that it came from the 2026 mirror and not an older copy ([city-photos.md](city-photos.md)). Treat a permit later than the photo the same way. In the same pilot, newer City photos showed that both houses with recent permits had changed: one had gained a story, the other a large dormer. Set the row aside until a newer photo is available.

`--map` draws `building-models/work/maps/<row>.png`: the laser roof under today's outlines, with row numbers. Streets and lot lines are in purple. Matchers use it, and it settles most doubts at a glance. `--low` draws `<row>-low.png`, the returns 1.5 to 14 ft up. Use it for row houses, where porches, steps and bays show which door belongs to which row. `--out` puts the maps in another folder. For a complex with several large buildings, add `--wide`.

High row numbers, from about 17900, are mostly recent changes to the City map: in one list of 58 such rows, 18 had no roof and 26 were `PARTLY`. A row with no address and no lot is usually the sliver of a larger building that crosses the city line. Skip it.

`find.py` with a single row prints that building's own addresses and the housing permits on its lot. They tell apart several buildings on one lot, and a demolition from an alteration.

Prepare the rest, four at a time. Each gets its photos from 2026, 2021 and 2019, without repeats. A line that says `no 2026 photo` has only older ones, so check those rows with extra care for changes. If it says to look at `photos.jpg`, there are several, and the matcher picks out the ones of this building:

```bash
.venv/bin/python building-models/assessor-photos/tools/prepare.py 8004 8067 8124
```

Make contact sheets, 12 photos to a page:

```bash
.venv/bin/python building-models/assessor-photos/tools/contact.py 8004 8067 8124
```

After modeling, check that attached houses agree about shared chimneys and wall colors. [What to do with the answer](review.md#compare-attached-houses).

```bash
.venv/bin/python building-models/assessor-photos/tools/neighbors.py 8004 8067 8124
```

Then draw all the finished models on one sheet, `building-models/work/review.png`. Use about 12 rows at a time so that you can still see them:

```bash
.venv/bin/python building-models/batch.py review 8004 8067 8124
```

Once rows are saved, reviewed and through the final look, clear their work folders. Run it without `--reviewed` first to see what goes. Do this last, because the sheet above needs pictures that it deletes. [More about it](sharing.md#clean-up).

```bash
.venv/bin/python building-models/assessor-photos/tools/clean.py 8004 8067 8124 --reviewed
```

List every saved model, worst roof first:

```bash
.venv/bin/python building-models/made.py
```

## Working with agents

You don't need agents. One assistant working through a list is simpler, and it's the right choice for up to about ten buildings.

If you use them:

- **Use the number you were asked for.** If nobody gave one, start with two.
- **Give each modeler about five rows**, mixing easy and hard, with [agents/modeler.md](agents/modeler.md). Fill in the blanks at the top.
- **Never give two agents the same row.** They share one checkout, and each writes only its own rows.
- **One build at a time per agent, and at most eight at once on the computer.**
- **Run `laser.py DIR summary` before writing ad-hoc Python scripts.** It reports footprint bounds, raised class-3 courtyards, and flat roof protrusions (including class 5) in one call.
- **Keep review rounds proportional to cost.** Set `maxRounds: 1` when quota is tight, and set `shape_changed: true` only when the camera, roof, or a main wall or wing changed. Minor trim, color, railing, and step fixes only need the short `recheck`.
- **Prepare every row first.** Modelers then need no network.
- **Use a fresh reviewer**, with [agents/reviewer.md](agents/reviewer.md). Don't tell it what the modeler thought. An agent that is told a model is good tends to agree.
- **Only the person or lead assistant** uses Git, runs `batch.py review` and `clean.py`, and talks to anyone outside.
- **Every agent deletes its own scratch files** before it reports. The briefs say so.
- **Agents' reports can be wrong.** Check the pictures and files before you repeat a claim.

## Run it as a queue

In Claude Code, [workflows/model-queue.js](workflows/model-queue.js) runs all of this without batches of five. Eight buildings are in progress at once. Each goes from a modeler to a fresh reviewer, and to a fixer if one is needed, before the next building starts. After a small fix, a reviewer checks only the places that were fixed. After a change to the camera or main shape, there is a full second review. Ask for it in words, such as "run the model queue workflow on these rows", because Claude Code starts workflows only when a person asks.

1. Run `scan.py`, then `prepare.py`, as above. The queue doesn't use the network.
2. Run it with `do: "match"`. Give `groups` of about five rows, with rows on one lot together, and everything `scan.py` printed.
3. Read the verdicts. For rows with no usable photo, look for an [authorized local one](city-photos.md), or skip them. Approval of the batch doesn't allow fetching City pages.
4. Run it with `do: "model"` and five varied rows. Show the person, and wait. Then run it with the rest.
5. Run `neighbors.py` on all the rows. No agent in the queue sees two houses together, so this is your job. Fix what it finds.
6. For each row that comes back `ready`, look at the overlay and save it. Nothing in the queue saves, so a rejected model can't slip through. Look into `needs lead` rows yourself.
7. Clean up saved rows with `clean.py`.

The comments at the top of the file list what to pass. Every agent can also return a `lesson`: something in the guide or a tool that cost it time. Read those at the end, and fix the guide.

If the queue stops, its progress lines name the rows that finished. Start it again with only the others. An agent that has already built a row leaves its files in the work folder, so a new one can go on from there.

## Which AI model

- Any model that can give accurate pixel positions in an image will do. So far this project has only used Claude models.
- A small, fast model can read plain houses. Use the strongest you have for turrets, several roofs, set-back porches, rear buildings, or anything the gate stops twice.
- Use a strong model for matching and review. Mistakes there cost the most.
- To save money, look at each picture once, at the size the scripts make. Don't print `facts.json`, `solved.json` or the laser points into the conversation.

## When to skip a building

Skip it, and write one to three sentences in `building-models/work/skipped/<row>.txt`, when:

- the photo shows another building, or you can't tell, and there is no authorized [better one](city-photos.md)
- fewer than four roof corners or wall edges can be seen
- the laser scan has no roof there
- the building changed between the photo and the 2021 laser scan
- trees cover the roof, so the laser never measured it
- the camera still doesn't fit after four rounds

**Rear buildings are the hard ones.** `find.py` warns when a lot has several. The photo usually shows the one in front, and the stories and year built describe that one too. Look at the full-size photo before you skip, because a rear building sometimes shows down a driveway.

Matching by eye alone has been wrong before. Use the shape, the heights, the neighbors and the house number.

## Report

End with one line per row: saved or skipped, how the photo was matched, the gate result, the roof error, and what is guessed. Put failures and doubts first.
