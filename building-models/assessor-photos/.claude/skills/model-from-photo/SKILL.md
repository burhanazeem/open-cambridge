---
name: model-from-photo
description: Make or fix a measured 3D model of one Cambridge building from the December 2026 assessor photos on housing.crschmidt.net. Use when someone gives a Cambridge address or building row and wants it modeled, or wants to learn how, and has no assessor pages of their own.
---

# Model one building from a saved photo

All paths are from the repository root. Run commands there. If your shell is in `building-models/assessor-photos`, go up two folders first. `PY` is `.venv/bin/python`, `GUIDE` is `building-models/assessor-photos`.

1. **Set up.** Run `PY GUIDE/tools/check_setup.py`. If it fails, follow `GUIDE/setup.md`.
2. **Find.** Run `PY GUIDE/tools/find.py "<address>"` or with a row number. If several buildings match, ask which one. If it's already modeled, ask whether to go on. If there's no photo, go to **No usable photo** below.
3. **Prepare.** `PY GUIDE/tools/prepare.py <row>`. It fetches the photos from 2026, 2021 and 2019, and the sketch. If its last line says `no 2026 photo`, tell the person that the model will show an older photo.
4. **Match.** View `building-models/work/<row>/read.png` once, or `photos.jpg` if there are several, and then the `read-photo-*.png` of the ones that show this building. Prove that the photo shows this building, as `GUIDE/first-model.md` part 2 explains. If it doesn't, or if too little of the building shows, tell the person why and go to **No usable photo**.
5. **Read.** Read `GUIDE/reading.md` and `Photos` in `GUIDE/city-photos.md`, and write `building-models/work/<row>/reading.json`. Read from the newest photo that shows the building well, usually `photo-0`. Put every other one that shows something different about it under `more`.
6. **Build.** `PY GUIDE/tools/apply_row.py <row> --model <your exact model ID> --thinking <level>`. If you can't see your thinking level, ask or write `unknown`.
7. **Review.** Follow `GUIDE/review.md` in order, even if the gate passes. Fix the cause and build again. Two rounds are normal, four are the limit.
8. **Get a fresh review.** Do this by default, once your own review finds nothing more to fix. Skip it only if the person wants a quick draft or says no.
   - Start one agent that hasn't seen this conversation, with `GUIDE/agents/reviewer.md`. Fill in the folder and row. Don't tell it what you think of the model or where you had doubts.
   - If you can't start an agent, suggest that the person run the `review-model` skill in a new session, and go on.
   - Check each finding against the photo and laser before you act on it. Fix what holds up, and build again. Ask for a second review only if the camera or the main shape changed.
9. **Report.** Say what the reviewer found, what you fixed and what you didn't. If there was no fresh review, or you changed the model after it, say so. Say what was measured, what was read from the photo and what is guessed. Ask what the photo couldn't show, and mark their answers `reported`.
10. **Save** when the person is happy, following `GUIDE/sharing.md`.
11. **Clean up** after saving. Delete the scratch files you made, by name, and nothing you aren't sure is yours. If the model had its fresh review, run `PY GUIDE/tools/clean.py <row>`, check that the list holds nothing the person wants, then run it with `--reviewed`. If there was no review, or the person wants more changes or asked to keep the work, leave the folder and say so.

## No usable photo

See `GUIDE/city-photos.md`. `prepare.py` has already tried every year, so ask for an authorized local photo. Never fetch a City property page. If no suitable photo is available, stop and explain the gap.

Contact the City's sites in no other way. Never commit, push, comment or open a pull request unless asked. Never share a photo or a picture that contains one.
