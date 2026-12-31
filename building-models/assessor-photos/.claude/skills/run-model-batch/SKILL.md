---
name: run-model-batch
description: Plan and run the modeling of several Cambridge buildings from saved assessor photos, alone or with agents. Use when someone names a street, a list of rows or a number of buildings to model.
---

# Run a batch of building models

Read `building-models/assessor-photos/batches.md` and follow its steps in order, from the repository root.

1. Make sure you have modeled at least one building this way. If not, do the practice building in `building-models/assessor-photos/first-model.md`.
2. Use the rows or area you were given. Assume they are already settled, so don't ask or check whether someone else has them. Work alone for up to about ten buildings. For more, use the number of agents you were asked for, or start with two.
3. Run `scan.py` on the rows and skip those with `NO ROOF`. Prepare the rest, then match every photo before modeling any. List the rows that `prepare.py` says have `no 2026 photo`. If some rows have no usable photo, list them and ask for authorized local files as described in `city-photos.md`. Continue with the other rows. Do not fetch City property pages.
4. Do a pilot of up to five varied buildings. **Show the person and wait for their answer.**
5. Model the rest. If the person asked for a queue, a workflow or several agents, use `building-models/assessor-photos/workflows/model-queue.js` as `batches.md` explains. Otherwise, give agents `building-models/assessor-photos/agents/modeler.md` with the blanks filled in and about five rows each.
6. Have each model reviewed by someone who didn't make it, with `agents/reviewer.md`. Don't pass on the modeler's opinion.
7. Look at every overlay yourself. Once all rows are saved, run `buildings/build.py` once, then `test_records.py`. Report failures and doubts first.
8. After the person's final look, clean up the rows that are saved and reviewed: `.venv/bin/python building-models/assessor-photos/tools/clean.py <rows>` to see the list, then again with `--reviewed`. Leave rows with open questions, and any the person wants kept. Delete your own scratch files, by name.

Commit, push or post only when asked.
