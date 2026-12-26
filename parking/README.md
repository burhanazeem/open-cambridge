# On-street parking, block by block

[Open the map](index.html) · [Block faces, CSV](block-faces.csv) · [GeoJSON](block-faces.geojson) · [Totals and checks, JSON](summary.json)

Cambridge has **about 25,000 legal on-street parking spaces, with a plausible range of 22,000 to 29,000**. This is an estimate from public records, one side of one block at a time. About 2,700 of the spaces are mapped metered or accessible stalls. The rest are mostly resident permit parking.

| Scenario | Spaces | What it assumes |
| :---: | :---: | :---: |
| Low | 22,125 | 20-foot spaces. Meters in service only. |
| **Central** | **25,011** | 18-foot spaces, 20 feet clear at corners. Adds meters temporarily out of service. |
| High | 29,223 | 17-foot spaces, 15 feet clear at corners. Adds every meter not removed, and sides with no public rule but at least one recent ticket. |

The range shows what changes when these assumptions move together. It is not a statistical confidence interval, and it leaves out some doubts [listed below](#what-could-move-the-number). Quote the rounded figures.

The City’s [2022 Parking Engagement Study](https://www.cambridgema.gov/-/media/files/cdd/transportation/parkingstudy/2022parkingstudyfinalreportwithappendixcambridgema.pdf) lists the number of resident permit spaces as “currently unknown” (p. 11). Its [November 2022 draft](https://www.cambridgema.gov/-/media/files/cdd/transportation/parkingstudy/parkingstudydraftreportreviseddec2022cambridgema.pdf) says “We do not have a complete inventory of on-street parking spaces.” A search on December 25, 2026 found no later citywide count. A [February 2025 memo](https://www.cambridgema.gov/-/media/files/traffic/2024projects/cambridgestreet/parkingstudy/1651300cambridgestreetparkingoccupancymemo_final.pdf) (p. 2) used a City map file with the number of spaces in each curb segment for part of Cambridge Street, so better data may exist inside City Hall.

## What counts

A space is a stretch of public curb where an ordinary car may legally park at some point in the week. Resident permit, metered, time-limited, unregulated and accessible spaces count. Loading zones, taxi stands, bus stops, driveways, off-street lots and garages, and state parkways do not. Private ways count only where the City lists a parking rule or writes parking tickets. Snow emergencies, street cleaning, construction and street dining are ignored.

A block face is one side of a street between two corners. Where a side street meets only the far side, the near side stays one face.

## Method

1. **Measure the curb.** Place a station every foot along each [centerline](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines) and measure to the edge of the [road polygon](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_roads) on both sides.
2. **Take out what blocks it.** The [Traffic Regulations, §§14.1–14.2](https://www.cambridgema.gov/-/media/Files/Traffic/trafficregulations/20181231trafficregulations.pdf#page=35) (April 2023) bar parking within 20 feet of an intersection, within 10 feet of a hydrant, on a crosswalk and in front of a driveway. The City’s [curb lines](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_curbs) stop at each driveway, so the gap gives the curb cut and its apron. The regulations also bar parking within 3 feet of a curb cut. The aprons already cover part of that, and adding the full 3 feet undercounts the City’s own tallies. A bus stop takes 80 feet around the pole. Crosswalks get 5 feet on each side.
3. **Read the rules for each side.** The City publishes [schedules](https://www.cambridgema.gov/transportation/aboutus/trafficregulations) of permit, time-limit, meter, no-parking, no-stopping, fire-lane, sight-line and loading rules by street, side and cross street. The latest version found online is from July 2014. The links on the City page are broken, but the files are still there. [`streetnames.py`](streetnames.py) places 3,284 of the 3,726 rules in force on a stretch of curb. The other 442 name driveways, bends or streets it cannot match.
4. **Bring the rules up to date.** Tickets for permit parking, time limits and street cleaning are written where people park. The [City’s ticket file](https://data.cambridgema.gov/d/vnxa-cuyr) gives an address, and odd or even numbers give the side. Of 232,196 such tickets from 2023 through 2025, 162,266 could be placed. Three or more per 100 feet of usable curb count as parking where no rule is listed. Five or more override a 2014 ban that covers most of the side. Where a [separated bike lane](https://www.cambridgema.gov/gis/gisdatadictionary/recreation/recreation_bikefacilities) arrived in 2015 or later, a 2014 permit rule stands only if recent tickets support it.
5. **Count the stalls that are mapped.** Each on-street [metered space](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_meteredparkingspaces) counts as one. Where the schedules list meters or time limits on a side with mapped stalls, nothing is added between the stalls. Mapped [accessible spaces](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_publichandicapparkingspaces) are added where the rest of the method would miss them.
6. **Fit whole cars into the rest.** Each open stretch gets one space per 18 feet, and the last car may be 2 feet short. A 15-foot gap between driveways gets none. The City’s consultants used 18 feet in [East Cambridge](https://www.cambridgema.gov/-/media/Files/citymanagersoffice/firststreetgarage/firststreetareaparkingplanningstudy_fullreport_20190627revappb.pdf#page=3), 16 to 18 feet on Pearl Street and 20 feet on Cambridge Street.

## Check against the City’s counts

Eight City studies report a count of on-street spaces. The areas were redrawn from the maps and street lists in each report. Loading zones and taxi stands are removed from the City figure where the report gives them.

| Area | Counted | City total | Compared | Estimate | Miss | First try | Low to high | Use |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| [Pearl Street](https://www.cambridgema.gov/~/media/Files/publicworksdepartment/Engineering/cityprojects/pearlstreetreconstruction/Pearl%20Street%20On-Street%20Parking%20Study%20Report_2014-05-21.ashx), p. 4 | May 2014 | 1,348 | 1,315 | 1,265 | −3.8% | −3.3% | 1,128–1,410 | Set the space length |
| [Central Square](https://www.cambridgema.gov/-/media/images/cdd/planning/centralsquarelots/appc_parkingmemo_centralsquaremunicipallotinventoryandevaluationstudy_final.pdf#page=7), p. 6 | June 2023 | 2,288 | 2,288 | 2,314 | +1.1% | +6.8% | 2,033–2,616 | Checked the side rules |
| [Garden Street](https://www.cambridgema.gov/-/media/files/traffic/2022/gardenst/postinstallationdata/033023gardenstreetsafetyimprovementprojcetlocaltrafficanalysis.pdf#page=28), pp. 28–29 | March 2023 | 717 | 717 | 735 | +2.5% | +10.7% | 659–880 | Exposed errors |
| [Cambridge Street, Oakland to Willow](https://www.cambridgema.gov/-/media/files/traffic/2024projects/cambridgestreet/parkingstudy/1651300cambridgestreetparkingoccupancymemo_final.pdf#page=12), Attachment A | October 2024 | 182 | 162 | 180 | +11.1% | +16.0% | 159–196 | Exposed errors |
| [Brattle Street](https://www.cambridgema.gov/~/media/files/cdd/transportation/projects/brattlestbikefacility/brattlestreetparkingstudymemofinalt32219forweb.pdf#page=4), p. 4 | March 2018 | 156 | 126 | 156 | +23.8% | +67.5% | 147–189 | Exposed errors |
| [Cambridge Street, Quincy to Fayette](https://www.cambridgema.gov/-/media/files/cdd/transportation/projects/cambridgestreet/cambridgestreetparkingmemo.pdf#page=6), p. 6 | March 2017 | 971 | 952 | 905 | −4.9% | −1.8% | 801–1,022 | Held out |
| [First Street garage area](https://www.cambridgema.gov/-/media/Files/citymanagersoffice/firststreetgarage/firststreetareaparkingplanningstudy_fullreport_20190627revappb.pdf#page=5), p. 4 | February 2019 | 650 | 632 | 531 | −16.0% | −1.9% | 495–599 | Held out |
| Same report, west of Third Street | April 2019 | 351 | 351 | 338 | −3.7% | −3.7% | 301–372 | Held out |
| **All eight** | | **6,663** | **6,543** | **6,424** | **−1.8%** | | | |

**Read this table with care.** The three held-out areas together come out 8.3% low, and they are the fairest test. “First try” is the miss before two rules were fixed. Garden Street, Brattle Street and the eastern Cambridge Street blocks showed that the method missed parking removed for bike lanes and added spaces between meters. The fixes made those areas better and First Street worse. The Pearl Street and Central Square areas share about 30 blocks, which the last row counts twice. The 971 for Cambridge Street from Quincy to Fayette is not a direct count: it is the 1,065 spaces surveyed before the 2017 redesign, less the 94 the design removed. Some counts are old, and curbs have changed since. The City’s figures are estimates too. Central Square was counted from aerial images, and unmarked curb was divided by an assumed length.

**Single blocks are less certain than areas.** Two studies list every street. Half the 52 Pearl Street rows are within 2 spaces and two-thirds within 3. The 29 Garden Street rows have a typical miss of 4. The worst is Gray Gardens East, where the City counted 24 and this method finds none.

**The side rules were compared with the Central Square map.** Its colored lines were read by position for about 60,000 feet of curb. Curb with a 2014 permit rule and no ban was drawn as parking about 90% of the time. Banned curb with few tickets was drawn as parking about 15% of the time. This one-time image reading is not part of the build.

### An independent outside estimate

[Evan Fields](https://evanfields.net/Cambridge-Street-Parking/) estimated 31,474 unmetered spaces in August 2023. He labeled 100 random points on City centerlines from imagery and found an average of 0.69 unmetered parking lanes, with a sampling error of roughly 15% by his account. At [the same points](validation/fields-points.csv) this method finds 0.57. The gap has a standard error of 0.05. Most of it is clearance at corners, hydrants, crosswalks and bus stops. Without those deductions this method finds 0.65.

The rest of the difference comes from fitting cars. He divided total length by 18 feet. Whole cars do not fit neatly between driveways, which lowers the count by about an eighth. His work remains a useful sign that the true number may lie above the central figure.

## What could move the number

- **Rules since 2014.** Tickets are an indirect guide to a sign. Without them the central figure would be about 4,300 lower. They miss quiet streets where officers rarely go.
- **Sides with no public rule.** About 8,500 more spaces would fit on sides that appear in no schedule and draw few or no tickets. They count as zero and are amber on the map. Many look like alleys, private ways and closed curbs. Mr. Fields’s points touch 14 such places, and he found parking beyond this estimate at 3.
- **Space length.** With 17-foot spaces the central figure rises by about 1,600. With 20-foot spaces it falls by about 2,600.
- **Clearances.** Keeping 3 feet clear beside every curb cut removes about 1,600. Keeping 20 feet clear on both sides of every crosswalk removes about 1,500.
- **Bike lanes.** The City [expects 800 to 900 spaces to be removed](https://www.cambridgema.gov/-/media/Files/Traffic/2025projects/cambridgestwg/spring2025flexibleparkingcorridors.pdf) under its Cycling Safety Ordinance by the time the work is done. Some of that is already reflected here. Blocks with a planned separated lane are flagged.
- **Geometry.** The road and curb layers come from a 2018 flyover with later edits. Recent reconstruction may be missing.

## Correct a block

1. Find the block on the [map](index.html) and note its ID, such as `Lopez_Ave_2-R`.
2. Count the legal spaces on that side. Note the date and what the signs say.
3. Use **Correct this block** to open an issue with a public link or [your own photo](../evidence/README.md). Keep plates and faces out.

To submit the change yourself, add a row to [`corrections.csv`](corrections.csv) and rebuild. The corrected count replaces all three figures for that block.

| Column | What to enter |
| :---: | :---: |
| `face_id` | The block ID |
| `spaces` | Legal spaces counted, as a whole number |
| `checked` | Date of the count, YYYY-MM-DD |
| `source_url` | Public https link to the issue, photo or record |
| `note` | What the signs say, and anything uncertain |

## Columns in the block table

The `_ft` columns split `curb_ft` into parts that add up. Each foot goes to the first that applies: corner, crosswalk, driveway, hydrant, bus stop, meter, loading zone or sight line, open, no public rule, no parking.

| Column | Meaning |
| :---: | :---: |
| `from`, `to` | Streets at each end. `end` is a dead end and `bend` a change of street name. |
| `side`, `addresses` | Compass side and City address range |
| `tickets` | Permit, time-limit and cleaning tickets placed on this side, 2023–2025. Time-limit tickets are left out beside meters. |
| `metered_or_marked` | Mapped metered stalls, plus accessible spaces the rest of the method misses |
| `low`, `central`, `high` | Spaces in each scenario |
| `if_unlisted_allowed` | Extra spaces that would fit where no public rule was found. Not in the totals. |
| `basis` | Main evidence for parking: meters, schedule, tickets or correction |
| `flags` | Reasons to check this block first |

## Sources and rebuild

City GIS layers are from the copies in [`sources/`](../sources/) and from [cambridgegis_data](https://github.com/cambridgegis/cambridgegis_data/tree/ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91) as of December 1, 2026. City layers carry the [Public Domain Dedication and License 1.0](https://opendatacommons.org/licenses/pddl/1-0/). Bus stops are from the [MBTA schedule feed](https://www.mbta.com/developers/gtfs). [`inputs/sources.json`](inputs/sources.json) records each address and SHA-256 checksum. The ticket input holds counts by block side only, with no addresses, dates or ticket numbers.

Use Python 3.13 from the repository root. The build takes about a minute.

```sh
python3 -m pip install -r requirements.txt
python3 parking/build.py
python3 parking/build.py --check
python3 -m unittest discover -s parking
```

The tests need only the standard library. To download the inputs again, install `pymupdf==2.3` and run `python3 parking/fetch.py --raw /path/to/scratch`. The ticket, meter and bus feeds change, so expect small differences.

| File | Role |
| :---: | :---: |
| [`build.py`](build.py) | Geometry, rules, scenarios and outputs |
| [`streetnames.py`](streetnames.py) | Matches names, addresses and schedule rows to curb |
| [`validate.py`](validate.py) | Compares with the City’s counts in [`validation/`](validation/) |
| [`fetch.py`](fetch.py) | Downloads and reduces the inputs |

The City has not reviewed this estimate. It is not legal advice. Read the signs before you park.
