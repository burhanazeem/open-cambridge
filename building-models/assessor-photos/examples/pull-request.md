# Pull request template

Copy the part below, and replace everything in capitals.

---

Add COUNT building models on STREET

Rows: ROW (ADDRESS), ROW (ADDRESS)

**Sources.** Assessor photos and sketches from the December 2026 mirror on housing.crschmidt.net, the USGS laser scan of March and April 2021, and the City's building outlines.

**How they were made.** Photos read by MODEL OR PERSON, following `building-models/assessor-photos`. Reviewed by WHO, who compared every model with its photo.

| Row | Photo matched by | Gate | Roof error | Guessed |
| --- | --- | --- | --- | --- |
| ROW | Front bay, two stories, house number | pass | 0.08 ft | Back and right side |

**Skipped.** ROW: REASON

**Please check.** WHAT YOU ARE LEAST SURE OF

**Checks run.** `test_records.py`: RESULT. `buildings/coverage.json` updated: YES OR NO
