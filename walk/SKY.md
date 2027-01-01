# Time Machine in Walk

Choose **Time Machine** from the sunlight menu in the illustrated city streets or rooftops. Select a date and Cambridge time, drag the day slider or press Play. The colors on the slider estimate twilight and daylight. **Copy link** pauses the clock and saves the instant to the second with the existing Walk location and street-view direction. If you've walked away from that location, the link reopens at the location's starting point. **Back to live** returns to today's Live Cambridge weather. The default view is unchanged.

Try [Central Square at 3 pm in June](../walk.html?light=time&sky=2026-06-21T19:00:00Z#street=central) and [at 3 pm in December](../walk.html?light=time&sky=2026-12-21T20:00:00Z#street=central). The Sun drops from about 56° to 10° elevation. Select the Sun readout to turn toward it. Buildings can block your line of sight. Collapse the panel to make room for navigation on a phone.

Try [the Moon over Central Square](../walk.html?light=time&sky=2026-12-25T03:30:00Z&skyView=100,42#street=central) at 10:30 pm on December 24. The Moon button shows altitude, compass direction and the illuminated percentage. Its icon enlarges the phase, oriented relative to the local horizon. Select it to face the Moon, even during daylight. Both buttons are disabled for bodies below the horizon.

## Late night

Choose **Late night** just below Blue hour for a moonlit walk. Try [the Charles from Memorial Drive](../walk.html?light=lateNight#point=6100,-7550) or [the storefronts in Central Square](../walk.html?light=lateNight#street=central). A low, full moon lights the ripples from the southeast. Fewer rooms stay lit, and the streetlights cast warm pools on the pavement with bounced light enabled.

This fixed illustration uses 11 pm for street life, wildlife and river conditions. The moon, star pattern and window lights are artistic choices. Use Time Machine for the sky at a specific instant, or Live Cambridge for current weather.

## May 9, 1994 at MIT

For the [illustration gallery](DOME-HACKS.md), choose **Views → MIT Great Dome hacks**. Choose **Views → MIT dome hack · 1994** to open [the 3D cruiser at 7 am EDT](../walk.html?light=time&sky=1994-05-09T11:00:00Z#dome~roof). Drag to orbit and scroll to zoom. **Dome** shows [the roofline](../walk.html?light=time&sky=1994-05-09T11:00:00Z#dome~roof~wide) and **Court** frames [Building 10](../walk.html?light=time&sky=1994-05-09T11:00:00Z#dome~roof~court). Expand the clock and scrub past 10 am to see the car disappear. The Geometry view keeps the original City model.

The MIT IHTFP Hack Gallery’s [CP Car on the Great Dome](https://hacks.mit.edu/Hacks/by_year/1994/cp_car/) dates the event to Monday, May 9, 1994. The opening description and the paragraphs on discovery and removal place the replica there before sunrise and gone by 10 am. The gallery’s [close-up and wider photographs](https://hacks.mit.edu/Hacks/by_year/1994/cp_car/morepix.html) inform the white body, blue stripes and side profile. Robert J. Sales at MIT News [describes the Cavalier shell and wooden frame](https://news.mit.edu/1999/hack-0519) in the retrospective published May 19, 1999. Sources checked December 26, 2026.

Walk uses an **estimated 5–10 am EDT** display window on that one day. The assembly time and precise removal time are unknown. The complete model stays visible during the approximate dismantling period. The [original 3D illustration](../viewer/dome-cruiser.mjs) estimates dimensions, orientation, markings, roof finishes, lights and interior details. No archival images are bundled. The surrounding campus remains the modern [Killian Court model](memorial-landmarks.md) from snapshot `cambridge-2026-12-23`, Building 10 row 17173, ID 668-10, sole parcel F_766725_2956445. The car follows the illustrated crown about 149 feet above its base. It adds no height to the building record.

## Time, place and limits

- The calendar runs from 1600 through 2200, using Gregorian dates throughout and the browser's America/New_York time zone for Cambridge. For early dates this is a convention. Local clocks before standard time may have differed, and future time-zone rules can change. The UTC link avoids ambiguity. The slider covers 23 or 25 hours on transition days. You can switch occurrences of a repeated hour. Skipped times are flagged.
- The clock changes the sky and lighting and controls the MIT cruiser illustration above. The street model, shop hours, transit and live observations have their own dates. There is no reconstruction of weather or historical buildings. Detailed standalone scenes keep their own lighting.
- The observer is at the current street location or rooftop pivot, at nominal sea level. The [map projection](../viewer/streetlinks.mjs) supplies latitude, longitude and the angle between true north and grid north. The observer updates with the clock and after moving about 30 feet while paused.
- [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy/tree/master/source/js) by Don Cross (MIT, notice retained in the generated bundle) computes topocentric directions, using J2000 equatorial vectors rotated into the local horizon. The displayed angles are geometric, without atmospheric refraction. The Sun and Moon use their respective distances and radii of 695,700 and 1,737.4 km. The Moon's lit side faces the Sun. Light scattering, clouds and eclipse lighting are outside the model. Twilight, brightness and shadows are illustrative. Walk uses a local shadow map and simplified geometry. For area comparisons see the [shadow study](../shadow/).
- The time mode runs locally. It uses no weather service, browser geolocation or API key. Other enabled layers may have network activity.

## Stars

The separate [catalog subset](sky-stars.json.gz) is adapted from David Nash's [HYG v4.1, Astronexus](https://github.com/astronexus/HYG-Database/blob/main/hyg/README.md) and distributed under the same [Creative Commons Attribution-ShareAlike 4.0 International license](https://creativecommons.org/licenses/by-sa/4.0/). The compressed file includes the credit, source URL, column names and license. It loads from the local site on the first evening in Time Machine.

The [builder](../viewer/sky-stars.py) omits the Sun, objects fainter than visual magnitude 6 and declinations south of −53° (beyond the Cambridge horizon with a margin for changes over time). It retains 4,454 rows with HYG ID, J2000 right ascension and declination, both proper motions, visual magnitude and B−V color index. Missing colors use a neutral tint. The renderer advances proper motion linearly, applies first-order annual aberration and rotates for precession, nutation, observer location and Earth rotation. It omits stellar parallax, perspective acceleration, planets, satellites and variable brightness. Stars fade near the horizon and in twilight. Actual visibility depends on light pollution and weather.

To reproduce the subset, download [hygdata_v41.csv](https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv) outside the checkout and run `python3 viewer/sky-stars.py /path/to/hygdata_v41.csv`. The builder verifies the input digest before writing. This step is unnecessary for normal builds.

## Independent check

Run `node --test viewer/sky-*.test.mjs` after installing the viewer dependencies. To reproduce the reference angles used by the tests, install PyEphem 4.2.1 separately and use the Walk origin (0, 0), UTC and zero pressure to disable atmospheric refraction.

```python
import ephem, math
site = ephem.Observer()
site.lat, site.lon = "42.37796914138983", "-71.11200979277334"
site.pressure = 0
site.date = "2026/06/21 19:00:00"
for body in (ephem.Sun(site), ephem.Moon(site), ephem.star("Polaris", site)):
    print(body.name, math.degrees(body.alt), math.degrees(body.az))
```

After a viewer change, rebuild from source with `python3 street_build.py` as described in the [build instructions](../README.md#rebuild-the-snapshot). For a visual check, load the same links on desktop and phone, scrub across dusk, copy a time, reopen it in a different browser time zone and switch back to a static preset.
