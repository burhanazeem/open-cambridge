# Housing permits by year and size

[Open the page](index.html) · [Permits by year](permits-by-year.csv) · [New buildings](new-buildings.csv)

These are counts from two City files, downloaded December 25, 2026. They describe what was permitted. They make no claim about why, or about what will be built.

## Sources

| File | Used for | Covers |
| :---: | :---: | :---: |
| [Housing Permits 1996 – Present](https://data.cambridgema.gov/d/6nxj-uqfe) | Projects and units by year | Through about July 2026. The City last updated it on August 26, 2026. |
| [Building Permits: New Construction](https://data.cambridgema.gov/d/9qm7-wbdc) | Size of new buildings | Applications from August 2018 through October 1, 2026 |

[`inputs/`](inputs/) keeps only the columns used here. The City files also hold applicant and contractor names, which are left out.

## Method

- **Project.** All permits at one address in one year. A demolition and its replacement often have separate permits, and one site can have several buildings.
- **Net units.** The City’s `net_change`, added up. Demolitions and conversions that remove units count as negative.
- **Large.** Sites where 50 or more units were added or demolished in the year.
- **Mid-size.** Other sites with 4 to 49 new units, using the City’s `housing_starts`.
- **New building.** A new-construction permit for at least one unit. Repeats with the same lot, units and floor area are dropped. 35 Cherry Street has a permit for the whole site and two more for single buildings, so only the site total is kept.
- **Before and after.** By application date. [Ordinance 2025-1](https://www.cambridgema.gov/cdd/projects/zoning/multifamilyhousing) took effect on February 10, 2025.
- **Nine units.** Counted once per lot.

## Limits

- The two files overlap but don’t match. The housing list ends about July 2026. The construction file has later permits, including 75 First Street (90 units) and 235 Third Street (55 units).
- The period before the change is about six and a half years. The period after is about 20 months.
- Applicants report floor area, and it may include basements. Permits without a floor area are left out of the size chart but stay in the building table.
- The affordable housing requirement in [§11.203](https://www.cambridgema.gov/CDD/housing/inclusionaryhousing) starts at ten units or 10,000 square feet. The permits don’t show whether it applied to a given building.
- If a project has several permits with different unit counts, each one appears in the building table.

## Rebuild

Everything uses the standard library.

```sh
python3 housing/build.py
python3 housing/build.py --check
python3 -m unittest discover -s housing
```

`python3 housing/build.py --fetch` downloads the City files again. The text on the page quotes this snapshot, so update it after a new download.
