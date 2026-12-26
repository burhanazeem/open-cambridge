"""Independent test data for solar geometry, never used by the application.

Install ephem==4.2.1 and pyproj==3.8.0. Run python3 solar_reference.py to
regenerate solar-reference.json. Requires the America/New_York time zone.
"""

import json
import math
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import ephem
import pyproj


def reference():
    x, y = 765794, 2958976
    crs = "EPSG:2249"
    zone = ZoneInfo("America/New_York")
    lon, lat = pyproj.Transformer.from_crs(crs, "EPSG:4326", always_xy=True).transform(x, y)
    projection = pyproj.Proj(crs)
    factors = projection.get_factors(lon, lat)
    convergence = factors.meridian_convergence

    # Check the sign convention with a projected step due north.
    x0, y0 = projection(lon, lat)
    xn, yn = projection(lon, lat + 0.001)
    north = math.degrees(math.atan2(xn - x0, yn - y0))
    assert abs(north + convergence) < 1e-6

    observer = ephem.Observer()
    observer.lat = math.radians(lat)
    observer.lon = math.radians(lon)
    observer.elevation = 0
    observer.pressure = 0  # Disable atmospheric refraction.
    cases = []
    for date in ("2026-03-20", "2026-06-21", "2026-09-22", "2026-12-21"):
        for time in ("07:30", "09:00", "12:00", "15:00", "16:30", "18:00"):
            local = datetime.fromisoformat(f"{date}T{time}").replace(tzinfo=zone)
            utc = local.astimezone(timezone.utc)
            observer.date = utc
            sun = ephem.Sun(observer)
            azimuth = math.degrees(sun.az)
            cases.append({
                "date": date,
                "time": time,
                "local": local.isoformat(timespec="minutes"),
                "utc": utc.strftime("%Y-%m-%dT%H:%MZ"),
                "azimuth": round(azimuth, 6),
                "altitude": round(math.degrees(sun.alt), 6),
                "gridAzimuth": round((azimuth - convergence) % 360, 6),
            })
    return {
        "source": f"PyEphem {ephem.__version__}, pyproj {pyproj.__version__}",
        "convention": "Topocentric solar center at sea level without refraction. Degrees clockwise from true north for azimuth and grid north for gridAzimuth. Negative altitude is below the horizon.",
        "timezone": zone.key,
        "crs": crs,
        "x": x,
        "y": y,
        "lat": round(lat, 10),
        "lon": round(lon, 10),
        "convergence": round(convergence, 10),
        "scale": round(factors.meridional_scale, 10),
        "cases": cases,
    }


if __name__ == "__main__":
    Path(__file__).with_name("solar-reference.json").write_text(
        json.dumps(reference(), indent=2) + "\n", encoding="utf-8"
    )
