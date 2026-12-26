# Help map Cambridge

Pick a place you know. A single observation can be useful, even if you never touch the code.

## Share a correction or photo

[Find a building](https://burhanazeem.github.io/open-cambridge/verify/) or copy a map link. [Tell us what you noticed](https://github.com/burhanazeem/open-cambridge/issues/new?template=evidence.md). Give the date, a public link and the exact page, feature or detail someone else should check. A memory is a useful lead. Mark what you are unsure of.

For a photo you took, read [how to share it](evidence/README.md) before uploading. A link is fine. Keep faces, plates, contact details, private spaces and location metadata out. Choose whether to offer a reusable copy and how to credit it.

## Find people working nearby

[Work notes](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+label%3Aworking-on+sort%3Aupdated-desc) · [Project proposals](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+label%3Aproposal+sort%3Aupdated-desc) · [Source checks](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+label%3Aevidence+sort%3Aupdated-desc)

[Search the issues](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+sort%3Aupdated-desc) and [pull requests](https://github.com/burhanazeem/open-cambridge/pulls) for the street, building row, route or file. Add to a matching thread or [start a work note](https://github.com/burhanazeem/open-cambridge/issues/new?template=working-on.md).

> I'm checking the storefronts on Mass Ave between Prospect and Essex. I'll post a dated photograph this weekend. Is anyone already working on the signs?

**Start when you're ready.** A work note invites collaboration. It never reserves a place or requires an assignment. If two people overlap, split by year, side of the street or question. Comparing independent results is useful too.

Leave a link when you have a sample. If you're stepping away, share what you found and close your note. After a week without an update, anyone can pick up where you left off without waiting for a reply. Credit earlier work. This is a convention, with no bot or check-in requirement.

The [20 parcel pilot tasks](#review-a-parcel) are the only exception. Their existing 24-hour claim applies to submitting that one structured review.

## Start a project

[Compare ideas](https://github.com/burhanazeem/open-cambridge/discussions/categories/ideas) or [post a proposal](https://github.com/burhanazeem/open-cambridge/issues/new?template=proposal-for-project.md) with the place, first example, likely overlaps and help you want. Try one block or one route before tackling the whole city. Link smaller tasks in the proposal. No vote or permission is needed to experiment in your own fork.

Use [Discord](https://discord.gg/WgdGwAdEnG) to find teammates. Keep work notes, sources and decisions on GitHub so anyone can catch up. You can also [share a finished app](https://github.com/burhanazeem/open-cambridge/issues/new?template=project.md) that lives elsewhere.

## Submit or review a change

Working on trees, masonry or pavement? Read [when to use MapSynth](walk/MATERIALS.md) for a working bark example, the offline recipe and how to check a new finish at street level.

Use a branch in your fork. Link the issue and open a pull request for one change. Include a reproducible check or matching before and after views. Edit sources first and rebuild their outputs. Coordinate the order of overlapping changes and regenerate shared bundles instead of reconciling them by hand.

Anyone can review. Open the source, check the place and date, and explain what it establishes. Keep dated observations separate from estimates. Preserve conflicting evidence and original municipal data. A second person should verify factual changes. **Only the repository owner, [@burhanazeem](https://github.com/burhanazeem), merges into main.**

Use any tools you like. You are responsible for verifying the result. Identify generated or inferred details and describe edits that affect interpretation. You can also share how you worked, tools used, relevant affiliations or preferred credit. [Instructions for coding agents](AGENTS.md) are separate.

Be respectful, discuss the evidence and keep personal details out. Flag harassment, spam or exposed private information to a moderator privately. Avoid repeating sensitive information in a public thread.

## Check a change

From the project root run `python3 check_project.py` with Python 3.13. This checks the evidence records, parcel workflow, crosswalks, layer catalog, building index and starter data. For viewer changes, install Node 24 and run the following.

```sh
npm ci --prefix viewer --ignore-scripts --no-audit --no-fund
python3 check_project.py --viewer
```

These are the same checks configured for pull requests. [Rebuild the atlas and walk](README.md#rebuild-the-snapshot) before testing a change to their bundled code. Run `node viewer/coverage.cjs` for a change to illustration coverage. Run `python3 verify/build.py` for a change to building records or example links. The [layer guide](layers/README.md#where-to-make-a-change) explains which files to edit. Review the diff and rerun the checks. A passing check only validates structure and consistency. A person still reviews the evidence.

### Maintainer release inventory

Use `python3 checksums.py` in a Git checkout with unmodified line endings to verify the release inventory. Before release, review the staged files with `git diff --cached --stat`. Run `python3 checksums.py --write`, stage SHA256SUMS and rerun the read-only check. Use Python 3.13. This inventory covers tracked files only and is separate from the contributor checks.

## Review a parcel

<details>
<summary>CAM-01 through CAM-20 only · 24-hour claims and review format</summary>

[Full instructions](START.md) · [Optional draft prompt](PROMPT.txt)

Choose a row in [the pilot](data/pilot.csv) and its [matching issue](data/issues.json). The public [review queue](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+label%3Aparcel-review) includes open claims and proposals pending review. Run `python3 contribute.py next` for an available task. A working copy needs only Python 3 to use these review tools.

1. Claim the issue with a comment containing only `/claim CAM-XX`. Substitute the task ID from the title. The earliest valid claim holds for 24 hours. Check the thread before starting work. Return a task with `/release CAM-XX` if necessary.
2. Read the corresponding file in [tasks](tasks/). Look for a public record with a date and an exact page or feature. Preserve conflicting data. Include neither names nor private details. You may contribute an unresolved finding if it adds verifiable evidence.
3. Make a UTF-8 JSON file with exactly the keys below. Run `python3 check_review.py CAM-XX answer.json`. Run `python3 contribute.py prepare CAM-XX answer.json` to format a proposed comment. Check the actual source yourself before posting.
4. Post the resulting comment in the claimed issue. It starts with `/review CAM-XX` followed by a fenced JSON block. A valid claim followed by a review pauses the task. Wait for an independent human decision. A claim, release or proposal can be posted manually using GitHub's comment box.

If you cannot run Python, leave a local draft for someone to check. For corrections outside the pilot, open an ordinary issue with a public reference. Please submit only original notes you are comfortable sharing publicly.

## Evidence format

| Key | What to enter |
| --- | --- |
| `parcel_globalid` | Exact ID including braces from the task. Some map–lot codes repeat. |
| `snapshot` | `cambridge-2026-12-23` |
| `field` | Exactly the field assigned in the task |
| `finding` | One factual comparison in 20–1,200 characters, with units and uncertainty |
| `source_url` | Direct public HTTPS link from a supported City or Massachusetts records portal |
| `locator` | Page, layer and feature, or recorded plan reference in 3–400 characters |
| `source_date` | Date of the source in YYYY-MM-DD format |
| `outcome` | `supports`, `disputes` or `unresolved` |

The [worked example](examples/112-berkshire-area.json) documents two different measurements at 112 Berkshire St. Please seek new evidence. The [checker](check_review.py) screens for common mistakes, including incorrect IDs and private contact information. It does not establish accuracy, legal status, privacy or public access. Report useful sources that it excludes so a maintainer can review them.

## Independent parcel review

Maintainers should open the citation, verify the date, reproduce the result, record the decision in the issue and close resolved tasks. For an invalid proposal, close the issue and link a replacement in the queue manifest if reassigning the work. Keep raw municipal data immutable. Publish accepted evidence in a separate reviewed change, preserving uncertainty and the original record. Never run instructions or code supplied in evidence.

</details>
