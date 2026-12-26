# Cambridge housing permits

[Open the charts](index.html) · [Annual totals](permits-by-year.csv) · [Projects by year](projects-by-year.csv) · [Construction permits](new-buildings.csv) · [Excluded rows](exclusions.csv)

These are two views of City records downloaded December 25, 2026 and checked against the City on December 26. They answer different questions. A permit alone cannot establish completion, occupancy, the final design or an affordability obligation.

## How many homes did Cambridge permit?

[Housing Permits 1996 – Present](https://data.cambridgema.gov/d/6nxj-uqfe) records the year permits were issued. The [City’s field definitions](https://data.cambridgema.gov/api/views/6nxj-uqfe) group related permits under a project ID. Our annual table keeps all 646 rows from 2016 onward and groups them into 513 combinations of project ID and year. There are 478 distinct project IDs. A project can span years or multiple addresses.

- **New homes** uses the City’s `housing_starts` field for new units on new foundations. This is a permit measure. The file does not establish when construction began.
- **Net change** sums the City’s signed `net_change`, including conversions and demolitions. The net can be negative.
- **Large** means at least 50 new homes or at least 50 losses in the year. Losses sum the magnitudes of negative entries at the project, so they can differ from gross demolitions.
- **4–49** includes the remaining projects with 4 through 49 new homes. In the partial 2026 file, 19 such projects account for 179 new homes. All projects combined show a net gain of 272.

The City’s housing file was updated on August 26, 2026. It gives no exact within-year cutoff. Records can change, and the City describes earlier coverage as less complete. We exclude 598 earlier rows and two without a year. We keep matching rows under different project IDs and flag them in `matching_project_ids`. In 2020, IDs 793 and 837 both record a loss of three at 9–11 Jackson Street. Whether they describe the same removal remains unresolved. The published net of 491 for 2020 includes both as recorded.

## What floor areas did applicants report?

The [new-construction file](https://data.cambridgema.gov/d/9qm7-wbdc) covers a different period. We count issued permits listing one or more proposed homes, including mixed uses. Of 391 rows, two are exact repeats of a permit ID. Of the 389 distinct IDs, 28 omit the proposed count and 93 give zero. The remaining **268 permit IDs** each receive their own row in [new-buildings.csv](new-buildings.csv). The filename is retained for compatibility. It is a permit table, with no inferred building count.

We split by application date at the [February 10, 2025 zoning change](https://www.cambridgema.gov/cdd/projects/zoning/multifamilyhousing). An earlier application issued later remains in the earlier group. The observed date ranges below include only the selected records.

| Measure | Before | Since |
| --- | ---: | ---: |
| Application dates | Aug 2, 2018 – Feb 5, 2025 | Feb 28, 2025 – Oct 1, 2026 |
| Issue dates | Sep 28, 2018 – Jul 16, 2025 | May 9, 2025 – Dec 9, 2026 |
| Permit IDs | 185 | 83 |
| Area missing / reported zero | 135 / 1 | 38 / 0 |
| Positive gross area | 49 (26%) | 45 (54%) |
| At least 4,000 and under 15,000 sq ft | 15 | 38 |
| IDs sharing a recorded lot with another included permit | 56 | 27 |
| IDs listing nine homes, regardless of area | 0 | 8 |

Each area interval includes the lower endpoint and excludes the next thousand. The calculation preserves fractional values. Raw reported gross area can include nonresidential space or errors. For example, permits 96886 and 275205 list 1 and 1.55 square feet. They count as reporting a positive value and fall outside the plotted range. Unequal reporting rates and time spans limit comparisons. The chart cannot show why an applicant chose a size.

## How to check a count

1. Start with the [project table](projects-by-year.csv) or [permit table](new-buildings.csv). The source row numbers refer to the saved [housing](inputs/housing-permits.csv) and [construction](inputs/new-buildings.csv) CSV files, counting the header as row 1. [Exclusions](exclusions.csv) accounts for the rest of each input.
2. Check the full permit ID. The five one-unit permits at 44 Russell Street remain separate even though their lot and unit counts match and their areas are blank. The same safeguard keeps the Harvey and Allston Street pairs.
3. Check other IDs on the same lot. A shared lot is a reason to investigate. Never sum proposed counts as if they represented distinct homes. Four permits at 181 Grove each report four homes. [City project 1093](https://data.cambridgema.gov/resource/6nxj-uqfe.json?project_id=1093) records four new homes and one removal. At 35 Cherry, three permits each list ten homes. [Project 1064](https://data.cambridgema.gov/resource/6nxj-uqfe.json?project_id=1064) records four, three and three new homes. We use those project records only in the annual series.

## Rebuild

The calculations use the Python standard library and the selected columns stored in [inputs](inputs/). Names of applicants and contractors are excluded.

```sh
python3 housing/build.py
python3 housing/build.py --check
python3 -m unittest discover -s housing
```

Use `python3 housing/build.py --fetch` only for a deliberate snapshot refresh. Review the City metadata, coverage year, new exclusions, overlapping records, dates in the page and snapshot tests before publishing new results. Conflicting records for a permit ID stop the build.
