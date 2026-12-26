# On-street parking, block by block

[Open the map](index.html) · [Block faces, CSV](block-faces.csv) · [GeoJSON](block-faces.geojson) · [Totals and checks, JSON](summary.json)

This model estimates **about 25,000 on-street parking spaces in Cambridge**. The three scenarios range from about 22,000 to 29,000. About 2,800 spaces in the central estimate come from mapped metered or accessible stalls. The rest depend on measurements of the road, past parking rules and where officers issued tickets. Check the signs before parking.

| Scenario | Spaces | What it assumes |
| :---: | :---: | :---: |
| Low | 21,755 | 20-foot spaces, 20 feet clear at corners. In-service meters only. |
| **Central** | **24,578** | 18-foot spaces, 20 feet clear at corners. Adds meters temporarily out of service. |
| High | 28,781 | 17-foot spaces, 15 feet clear at corners and no extra crosswalk buffer. Adds out-of-service meters, unconfirmed permit stretches and some curb with at least one ticket on streets at least 20 feet wide. |

The range shows how the estimate changes when several assumptions move together. Other uncertainties [could move the number](#what-could-move-the-number) outside this range. Quote the rounded figures.

The City’s [2022 Parking Engagement Study](https://www.cambridgema.gov/-/media/files/cdd/transportation/parkingstudy/2022parkingstudyfinalreportwithappendixcambridgema.pdf) lists the number of resident permit spaces as “currently unknown” (p. 11). Its [November 2022 draft](https://www.cambridgema.gov/-/media/files/cdd/transportation/parkingstudy/parkingstudydraftreportreviseddec2022cambridgema.pdf) says “We do not have a complete inventory of on-street parking spaces.” A search on December 25, 2026 found no later citywide count. A [February 2025 memo](https://www.cambridgema.gov/-/media/files/traffic/2024projects/cambridgestreet/parkingstudy/1651300cambridgestreetparkingoccupancymemo_final.pdf) (p. 2) used a City map file with the number of spaces in each curb segment for part of Cambridge Street, so better data may exist inside City Hall.

## What counts

The target is curb where someone could legally park at some point during a typical week. Resident permit, metered, time-limited, unregulated and accessible spaces count. We aim to exclude loading zones, taxi stands, bus stops, driveways, off-street lots and garages, and state parkways. Private ways can enter the estimate through schedules, tickets or mapped stalls. Snow emergencies, street cleaning, construction and street dining are ignored as temporary restrictions.

A block face is one side of a street between two corners. Where a side street meets only the far side, the near side stays one face. A line on the map locates that face. Its color summarizes the count across all its pieces. Individual parking locations are approximate.

## Method

1. **Measure the curb.** Sample each [centerline](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines) every foot. Measure out to the edge of the [road polygon](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_roads) on each side. From a traffic island, cross the pavement to the outer curb. For an unmapped gap in the pavement, require a road within 35 feet on both sides and an outer edge on each side before treating the gap as a median. The width of the median does not count as road. Test the Cambridge boundary three feet in from each curb separately. Omit faces with fewer than ten sampled feet of curb unless they carry a mapped stall.
2. **Allow for obstructions.** The [Traffic Regulations, §§14.1–14.2](https://www.cambridgema.gov/-/media/Files/Traffic/trafficregulations/20181231trafficregulations.pdf#page=35) specify 20 feet at an intersection, 10 feet either side of a hydrant and three feet beside a curb cut. We use gaps in the City’s [curb lines](https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_curbs) and mapped driveways to estimate the cut and apron together, without a separate three-foot buffer. The model reserves 65 feet before a bus stop pole and 15 feet after it. It finds crosswalk markings within five feet of a point four feet into the road, then adds five feet on each side in the low and central scenarios.
3. **Locate the 2014 rules.** We use the City’s July 2014 [schedules](https://www.cambridgema.gov/transportation/aboutus/trafficregulations) for permits, time limits, meters, parking and stopping bans, fire lanes, sight lines and loading zones. [`streetnames.py`](streetnames.py) and [`build.py`](build.py) place 3,254 of 3,726 rows on at least one side for a positive length. The remaining 472 include references to driveways, bends and streets we could not match. Of the matched rows, 18 in Schedule 9 have limited or unspecified hours. These count as evidence of a rule without implying an all-day ban.
4. **Weigh ticket evidence.** Of 232,196 [City tickets](https://data.cambridgema.gov/d/vnxa-cuyr) for resident permits, time limits and street cleaning in 2023–2025, 162,266 could be placed by address and side. Ignore time-limit tickets on segments with meters on that side. Calculate tickets per 100 feet separately on each side of each centerline segment, excluding missing edges, corners and curb backed by driveways, with a 40-foot minimum denominator. A permit rule normally suffices. Time limits alone or a missing rule require at least three tickets per 100 feet for the central estimate. A ban covering at least half the usable side can be outweighed by at least five tickets per 100 feet. Without a supporting permit, meter or time rule, this also requires at least half the opposite side’s ticket rate. Where a [separated bike lane](https://www.cambridgema.gov/gis/gisdatadictionary/recreation/recreation_bikefacilities) arrived in 2015 or later, exclude unmarked curb from the central estimate if the rate is below three or below a quarter of the opposite side’s rate. Tickets are indirect evidence and can conflict with signs.
5. **Reserve mapped stalls.** Count each eligible on-street [metered space](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_meteredparkingspaces) once, excluding proposed and removed meters. Reserve the footprint even when its service status excludes it from one scenario. On a segment side with mapped meters, leave out gaps where a meter or time-limit rule applies. Count [accessible spaces](https://www.cambridgema.gov/gis/gisdatadictionary/traffic/traffic_publichandicapparkingspaces) separately unless the record names a lot or falls on a meter footprint. Multiple records can share a map point. Reserve curb for each before fitting unmarked spaces.
6. **Check the width.** Allow [ten feet for passage](https://www.cambridgema.gov/-/media/files/traffic/trafficregulations/20181231trafficregulations.pdf#page=36) and assume seven feet per parked car. That requires at least 17 feet of pavement for one inferred parking lane and 24 for two. Check each carriageway separately around a median. When only one side fits, favor mapped stalls, then central estimates, high estimates and finally the unlisted-curb alternative. Within each group prefer a side without a ban, then one with a permit, meter or time rule, then the higher ticket rate. An exact tie goes to the left of the mapped centerline. This screen applies to inferred parking. Mapped stalls retain priority.
7. **Fit whole cars.** Divide each continuous stretch of remaining curb by the assumed space length, allowing the last car to be two feet short. A 15-foot gap between driveways gets no space in the central estimate. The City’s consultants used 18 feet in [East Cambridge](https://www.cambridgema.gov/-/media/Files/citymanagersoffice/firststreetgarage/firststreetareaparkingplanningstudy_fullreport_20190627revappb.pdf#page=3), 16 to 18 feet on Pearl Street and 20 feet on Cambridge Street.

## Check against the City’s counts

Eight City studies report a count of on-street spaces. The areas were redrawn from the maps and street lists in each report. Loading zones and taxi stands are removed from the City figure where the report gives them.

| Area | Counted | City total | Compared | Estimate | Miss | First try | Low to high | Use |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| [Pearl Street](https://www.cambridgema.gov/~/media/Files/publicworksdepartment/Engineering/cityprojects/pearlstreetreconstruction/Pearl%20Street%20On-Street%20Parking%20Study%20Report_2014-05-21.ashx), p. 4 | May 2014 | 1,348 | 1,315 | 1,255 | −4.6% | −3.3% | 1,117–1,394 | Set the space length |
| [Central Square](https://www.cambridgema.gov/-/media/images/cdd/planning/centralsquarelots/appc_parkingmemo_centralsquaremunicipallotinventoryandevaluationstudy_final.pdf#page=7), p. 6 | June 2023 | 2,288 | 2,288 | 2,312 | +1.0% | +6.8% | 2,033–2,612 | Checked the side rules |
| [Garden Street](https://www.cambridgema.gov/-/media/files/traffic/2022/gardenst/postinstallationdata/033023gardenstreetsafetyimprovementprojcetlocaltrafficanalysis.pdf#page=28), pp. 28–29 | March 2023 | 717 | 717 | 716 | −0.1% | +10.7% | 639–854 | Exposed errors |
| [Cambridge Street, Oakland to Willow](https://www.cambridgema.gov/-/media/files/traffic/2024projects/cambridgestreet/parkingstudy/1651300cambridgestreetparkingoccupancymemo_final.pdf#page=12), Attachment A | October 2024 | 182 | 162 | 179 | +10.5% | +16.0% | 157–193 | Exposed errors |
| [Brattle Street](https://www.cambridgema.gov/~/media/files/cdd/transportation/projects/brattlestbikefacility/brattlestreetparkingstudymemofinalt32219forweb.pdf#page=4), p. 4 | March 2018 | 156 | 126 | 156 | +23.8% | +67.5% | 147–187 | Exposed errors |
| [Cambridge Street, Quincy to Fayette](https://www.cambridgema.gov/-/media/files/cdd/transportation/projects/cambridgestreet/cambridgestreetparkingmemo.pdf#page=6), p. 6 | March 2017 | 971 | 952 | 875 | −8.1% | −1.8% | 775–991 | Held out |
| [First Street garage area](https://www.cambridgema.gov/-/media/Files/citymanagersoffice/firststreetgarage/firststreetareaparkingplanningstudy_fullreport_20190627revappb.pdf#page=5), p. 4 | February 2019 | 650 | 632 | 530 | −16.1% | −1.9% | 495–597 | Held out |
| Same report, west of Third Street | April 2019 | 351 | 351 | 337 | −4.0% | −3.7% | 301–371 | Held out |
| **All eight** | | **6,663** | **6,543** | **6,360** | **−2.8%** | | | |

**Read this table with care.** The three areas held out during initial development now come out 10.0% low together. All eight comparisons were visible when the method was revised. “First try” records an earlier model before changes to the treatment of bike lanes and meters. The Pearl Street and Central Square areas share about 30 blocks, which the last row counts twice. The 971 for Cambridge Street from Quincy to Fayette comes from 1,065 surveyed spaces less 94 planned removals. Some counts are old, and curbs have changed since. The City’s figures are estimates too. Central Square was counted from aerial images, and unmarked curb was divided by an assumed length.

**Single blocks are less certain than areas.** Two studies list every street. Of 52 Pearl Street rows, 27 are within two spaces and 34 within three. The median absolute error across 29 Garden Street rows is four spaces. The largest miss is Gray Gardens East, where the City counted 24 and this method finds none.

**The side rules were compared with the Central Square map.** Its colored lines were read by position for about 60,000 feet of curb. Curb with a 2014 permit rule and no ban was drawn as parking about 90% of the time. Banned curb with few tickets was drawn as parking about 15% of the time. This one-time image reading is not part of the build.

### An independent outside estimate

[Evan Fields](https://evanfields.net/Cambridge-Street-Parking/) estimated 31,474 unmetered spaces in August 2023. He labeled 100 random points on City centerlines from imagery and found an average of 0.69 unmetered parking lanes, with a sampling error of roughly 15% by his account. At [the same points](validation/fields-points.csv) this model finds 0.51. The paired difference has a standard error of 0.052. Relaxing the minimum length test and exclusions at corners, hydrants, crosswalks and bus stops raises the estimate to 0.59 lanes. Some of the gap remains unexplained. The two methods also turn curb length into spaces differently. Mr. Fields divided total length by 18 feet. This model fits whole cars between obstructions.

## What could move the number

- **Rules since 2014.** Signs change and officers visit some streets more often than others. On 112 faces the model counts some curb despite a conflicting 2014 restriction. A historical schedule with weak supporting evidence is shown separately from curb with no matched rule.
- **Unlisted curb.** An additional 6,052 spaces would fit if the remaining unlisted stretches allowed parking. This alternative uses the central space length and width rules. Many stretches may be alleys, private ways or closed curbs. Amber marks faces with zero central spaces and either unlisted curb or an unconfirmed schedule.
- **Car size and clearances.** Small changes can add or remove an entire space between driveways. The assumed seven-foot width, apron lengths and crossing buffers are approximations. In particular, the model cannot tell which side drivers use when a narrow street has similar evidence on both sides.
- **Bike lanes.** The City [expects 800 to 900 spaces to be removed](https://www.cambridgema.gov/-/media/Files/Traffic/2025projects/cambridgestwg/spring2025flexibleparkingcorridors.pdf) under its Cycling Safety Ordinance by the time the work is done. Some of that is already reflected here. Blocks with a planned separated lane are flagged.
- **Geometry.** The road and curb layers come from a 2018 flyover with later edits. Recent reconstruction may be missing. A divided road, a nearby parallel street or a curb near a city limit can make it hard to locate the correct edge. Matching points to the nearest curb can misplace stalls, hydrants or bus stops.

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

The `_ft` columns split `curb_ft` into parts that add up. Each foot goes to the first applicable category in this order — corner, crosswalk, driveway, hydrant, bus stop, mapped stall, loading zone or sight line, width constraint, open curb, unconfirmed rule, no matched rule and other exclusions. The GeoJSON omits ticket counts, empty strings and zeros except for the central count. One face can have several pieces (`MultiLineString`) where there is a missing edge, an abrupt jump of more than ten feet between samples or a gap at the city line.

| Column | Meaning |
| :---: | :---: |
| `from`, `to` | Streets at each end. `end` is a dead end and `bend` a change of street name. |
| `side`, `addresses` | Compass side and City address range for the full face, even if part lies beyond Cambridge |
| `tickets` | Permit, time-limit and cleaning tickets used on this side, 2023–2025. Time-limit tickets are left out beside meters. |
| `metered_ft`, `metered_or_marked` | Length reserved for mapped stalls after earlier deductions, and the central count of metered and accessible spaces |
| `clearance_ft` | Curb excluded for insufficient width or stronger evidence on the opposite side |
| `open_ft` | Unmarked curb available for fitting cars, including gaps too short for a whole space |
| `unconfirmed_ft` | A matched schedule with weak or conflicting evidence, excluded from the central estimate |
| `unlisted_ft` | No matched rule and insufficient ticket evidence for the central estimate |
| `no_parking_ft` | Other exclusions, including bans, state roads and gaps on metered stretches |
| `low`, `central`, `high` | Spaces in each scenario |
| `if_unlisted_allowed` | Extra spaces that would fit on `unlisted_ft` under central assumptions |
| `basis` | Main evidence for the count, including marked stalls, schedule, tickets or correction |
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
