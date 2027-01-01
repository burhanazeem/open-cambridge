# Draw your block

[Find a building](https://burhanazeem.github.io/open-cambridge/buildings/) by address, parcel, building ID or footprint row. Check the outline and ID before describing a building on a shared lot. **This street** limits the list to the same street. Odd and even refer to the first number on the primary parcel.

Use **Plan a check** or select up to five rows. A list link includes the snapshot, row numbers and part. It leaves out your draft. You can review the note on GitHub before posting it. **Check GitHub mentions** reads up to 100 open issues and pull requests and 100 comments on [the work board](https://github.com/burhanazeem/open-cambridge/issues/173). It sends neither the search nor the draft. A mention can be a suggestion. Check the discussion for recent work or a handoff.

## Share work in progress

Before drawing, select **Check GitHub mentions** and read the linked work notes for that footprint. For whole-building models, also check the [revised list on #243](https://github.com/burhanazeem/open-cambridge/issues/243#issuecomment-8151688592) and the replies below it. A missing mention can mean the work is listed only in a comment or by a range of rows.

When you open a draft PR, paste the list link from **Plan a check** into the description. For a longer list, include the snapshot once and write `row` before **each** number. Give the building ID, map-lot and part you’re drawing for each one. This keeps buildings at one address distinct. The finder reads open PR descriptions, so keep the list there as the scope changes. If the work moves to another PR, link to it and move the active rows there.

Use one line per building, for example

> `<snapshot>` · row `<number>` · building `<ID>` · lot `<map-lot>` · checking the porch steps on the north wall

## Rebuild and test

From the repository root, with Python and Node available, run

```sh
python3 buildings/build.py
python3 buildings/build.py --check
node --test buildings/*.test.mjs
python3 check_project.py --viewer
```

Refresh the [record checker](../verify/README.md), [study ledger](../docs/audit/landmarks.md) and [Illustrated model index](../building-models/README.md) first if their inputs changed. Regenerate and commit `buildings/coverage.json` when its sources or drawing line numbers change. The build verifies IDs, lot links, saved and packed models, study rows and source references. It keeps the ledger separate from detached drawings and measured roof corrections.

For a browser check, run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root and open [the local page](http://127.0.0.1:8000/buildings/). Try a shared address, follow a drawing source, compare Illustrated and Geometry and reopen a group from a copied link. A link from another footprint snapshot should prompt a fresh search.

The page reads the existing Walk footprints and addresses. The small comparison images in `views/` show the same daylight camera before and after the [illustration release](https://github.com/burhanazeem/open-cambridge/pull/180). These are illustrations. Use the linked records for evidence.
