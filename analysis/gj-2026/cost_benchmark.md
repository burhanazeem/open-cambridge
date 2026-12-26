# Cost benchmark: methods note

Data: `cost_benchmark.json` (built 2026-12-25).

## Grand Junction figures

From the 2024 Grand Junction Transit Study, Tables 42 and 48 to 55. The core service (West Station to North Station) has two parts.

- Infrastructure: $187.26M with battery trains and $282.28M with overhead wires, in 2024 dollars. The work runs from Memorial Drive to Swift interlocking on the Fitchburg Line. It covers 2.7 miles of rebuilt track, 1.3 miles of new second track, 2 miles of new signals, 9 crossings (6 road, 3 pedestrian), 4 stations with 8 side platforms, fencing and 5 acres of land ($25M). A 50 percent contingency applies to construction and land, then 31 percent soft costs on top.
- Vehicles: 6 trainsets (4 in service, 1 spare, 1 in the shop). Cars cost $8M to $12M each for wired trains and $12M to $20M for battery trains. Two-car or four-car sets.
- The $331M to $667M range pairs battery infrastructure with the cheapest and the most expensive vehicle cases. The wired option runs $378M to $570M.
- Left out: West Station and the 0.5 mile link to it (both in MassDOT's Allston project), any rebuild of the Charles River rail bridge (no structural study), charging or wires at North Station and on the Fitchburg, Haverhill and Rockport lines, the Draw 1 bridge, and noise walls (assumed to be covered by the contingency).

Per mile figures use 2.7 miles, the length of Grand Junction track the estimate rebuilds. The whole trip is 4.5 miles, but most of it uses existing Worcester and Fitchburg line track. On 4.5 miles the cost would be $74M to $148M per mile.

The 2012 CTPS study priced single track and one single-platform Kendall station at $30M ($21M without the station). It used existing diesel trains and left out the bridges. We assume 2012 dollars.

## Inflation

BLS CPI-U, U.S. city average, all items (series CUUR0000SA0), annual averages from the public BLS API. 2024 = 313.689. CPI tracks consumer prices. Construction costs rose faster than CPI after 2020, so older projects probably look cheaper here than they would cost now. Each project's dollar year is the year of the estimate, or the opening year for completed projects. Most completed projects report spending across several years without adjusting it, so this understates their 2024 cost slightly.

## Scope differences to keep in mind

- Only Grand Junction, the Green Line Extension and the Tempe Streetcar include vehicles.
- Only the Grand Junction estimate states its contingency (50 percent). Final costs for completed projects have none.
- The Haverhill budget is for a project still in design.
- South Coast Rail and the South Shore Line run through suburbs and countryside. Grand Junction runs through dense city blocks with 9 crossings in 2 miles.
- The Silver Line Gateway figure is a 2013 funding amount for a busway, not a final cost. It ran partly on the old Grand Junction right of way in Chelsea.
- The West Station figure is a 2017 estimate for a station that has not been built.
- The FTA site (transit.dot.gov) and transportation.gov blocked automated access, so we used news reports for the Green Line Extension and South Shore costs. We did not try mass.gov.
