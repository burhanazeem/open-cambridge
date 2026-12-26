# Grand Junction analyses, 2026 data

Scripts behind the new figures on the [Grand Junction story page](../../grand-junction/index.html). Each script documents its own sources and method at the top and writes a JSON file of the same name next to it.

## Inputs

Downloaded inputs go in `work-*` folders next to the scripts. These folders are not committed.

| Input | Where the scripts look | Source |
| --- | --- | --- |
| MBTA GTFS, Winter 2027 (version D, valid 2026-12-17 to 2027-04-03) | `work-gtfs/MBTA_GTFS.zip`, or the path in the `MBTA_GTFS` environment variable | [MBTA GTFS feed](https://cdn.mbta.com/MBTA_GTFS.zip). The published feed changes with each rating period. A newer feed can shift trip times by a few minutes. `access.py` and `trip_times.py` also accept the zip path as their first argument. |
| LEHD LODES 8 WAC and OD, Massachusetts, 2023 | `work-jobs/`, `work-od/` | [Census LEHD](https://lehd.ces.census.gov/data/lodes/LODES8/ma/) |
| Other cached downloads | `work-access/`, `work-bus/`, `work-served/` and others | Named in each script's docstring |

Scripts that read GTFS: `access.py`, `benefits.py`, `bus_and_shutdowns.py`, `commuters.py`, `residents_served.py`, `ridership_and_delay.py`, `trip_times.py`.

## Running

```bash
mkdir -p work-gtfs
curl -L -o work-gtfs/MBTA_GTFS.zip https://cdn.mbta.com/MBTA_GTFS.zip
python3 trip_times.py
```

The scripts need `pandas`, `pyproj` and `shapely`.
