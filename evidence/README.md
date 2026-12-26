# Evidence and photos

Found a detail someone else could check? [Open an issue](https://github.com/burhanazeem/open-cambridge/issues/new?template=evidence.md) with the place, date, observation and a link. A page number, map feature or detail in a photo helps someone find it again. You can stop there.

## Follow a finding

[Open findings](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+label%3Aevidence) are leads. Anyone can check one and reply with what they found. Link the issue in the pull request that adds the record, then link the merged file from the issue and any map change. Keep that trail if a new source changes the interpretation.

[Browse records](./) · [Existing data sources](../data/source-dates.csv) · [Building observations](../verify/README.md)

The library page reads [manifest.json](manifest.json), a catalog of every record that currently passes `python3 evidence/check.py`. After you add or edit a record, rebuild the catalog from the project root:

```sh
python3 evidence/build_manifest.py
python3 evidence/build_manifest.py --check
```

`--check` exits with an error if `manifest.json` is stale.

## Add a record

Copy [the Central Square example](records/central-square-theater-names.json) into a new file in [records](records/). Use a short lowercase name with hyphens. Keep one claim and one source per file. A second source can have its own record, even if it disagrees.

- **Place and period.** Identify the corner, facade or route and the time the claim describes. A footprint needs both the snapshot and row in `place`. Approximate dates and ranges are fine.
- **Source.** Give the public HTTPS link, credit, source date and exact locator. Use “unknown” for an undated source. Record the day you checked it in `checked` as YYYY-MM-DD.
- **Limits.** Say what remains uncertain. A photo may show a shop sign without establishing when the shop opened. Keep invented and AI-generated details out of the evidence.

## Contribute a photo you took

A public link is enough. Existing works keep their own terms. Only include a photo file if you took it, have the rights to share it and want people to reuse it.

1. Choose a view from a public place. Crop or obscure faces, plates and private details. Remove location and camera metadata **before** uploading anywhere, including an issue or fork. State any edits and the viewing direction in `locator`.
2. Save a JPEG up to 2 MiB in `evidence/photos/` using the same base name as the record. Create the folder if needed. For `records/storefront-east.json`, set `source` to `photos/storefront-east.jpg`. Give the capture date in `source_date` and your chosen public name or handle in `credit`.
3. For this photo alone, add `"license": "CC-BY-4.0"` for [attribution](https://creativecommons.org/licenses/by/4.0/) or `"license": "CC0-1.0"` for [public domain dedication](https://creativecommons.org/publicdomain/zero/1.0/). Confirm your choice in the pull request. If unsure, leave the file out and share a link.

Run `python3 evidence/check.py` from the project root, then rebuild the library catalog with `python3 evidence/build_manifest.py`. Anyone can check the source and comment on the pull request. The check reads local files only. People still need to verify the claim, privacy and rights. Adding a record leaves the map unchanged. Link the record from any later change that uses it.
