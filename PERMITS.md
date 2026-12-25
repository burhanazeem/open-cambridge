# Building permits

The walk's building card lists the City's new construction permits for the selected parcel. Permits issued since 2026 can also show a simple massing when the data allows it. For 235 Third St you can swap today's buildings for the approved design.

## Permit list

[permits.py](permits.py) reads the City's [new construction permits](https://data.cambridgema.gov/d/9qm7-wbdc), which are public domain and start in 2018. It keeps twelve fields in [data/building-permits.csv](data/building-permits.csv). It leaves out applicant names, license numbers, contractors and costs.

A permit goes on a parcel when its map-lot names exactly one parcel. If the map-lot doesn't, the address has to. When the two disagree the permit is left out. On December 25, 2026 the City listed 389 permits, not counting two repeated rows, and we placed 362 of them on 264 parcels.

The heights, stories and home counts are what the applicant reported. An issued permit doesn't show that a building was finished or occupied. Alterations and demolitions are separate City lists and aren't included.

```sh
python3 permits.py --fetch
python3 street_build.py
```

If Python can't verify the City's certificate on your computer, save the address printed by `python3 permits.py --url` as a CSV and run `python3 permits.py --fetch --file saved.csv`.

## Massing

A massing is a see-through block that shows how big a permitted building is. It isn't the design. [massing.mjs](viewer/massing.mjs) makes it from the permit's height, stories and floor area and the City's lot outline:

1. Divide the floor area by the stories to get one floor.
2. Shrink the lot's outline until it has that area. If one floor is larger than the lot, use the whole lot.
3. Raise it to the listed height, with a line at each story.

The permit doesn't say where the building sits, so the block goes near the middle of the lot and today's buildings stay in view. Floor area can include a basement, which makes the block too wide. Values are drawn as the applicant reported them. At 96 Jackson St the listed 55 ft for 3 stories may be a mistake, and the card says so.

On December 25, 2026 there were 46 permits issued in 2026 with a height. We couldn't place two on a parcel, one has a measured model, and 38 have a massing. The other five would cover less than a fifth of their lots, so any position would be a guess. Their cards say why nothing is drawn.

## Approved buildings

Each file in [data/permit-models](data/permit-models/) holds dimensions read from one permit's drawings, with the sheet numbers, dates and limits. [permit-shape.mjs](viewer/permit-shape.mjs) turns the dimensions into a building. The drawings themselves aren't copied here because they belong to their authors.

This is a proposal layer. It shows only in the Illustrated view, it never changes the City's footprints or models, and Geometry always shows the City record. Link to one with `walk.html?permit=1406551#F_769180_2959123`.

| Building | Permit | Drawings |
| --- | --- | --- |
| 235 Third St | [1406551](https://cambridgema.portal.opengov.com/records/1406551), issued December 7, 2026 | Stamped permit set by Anderson Porter Design, September 2026 |

### 235 Third St

- The outlines come from sheets A1.1, A1.2 and A1.7. The heights, windows and wall panels come from A2.1 to A2.4. Lengths were read at 1/4 inch to the foot and are good to about 0.2 ft.
- The roof is 66.85 ft above average grade, as on the permit. The elevations write 66'-0" from the ground floor. The stair and elevator tower goes higher.
- The surveyed lot was fitted to the FY2027 parcel by turning and shifting it, without scaling. The four corners differ by 0.1 to 1.7 ft because the City's north lot line is about 2.6 ft shorter than the survey's.
- The colors are our reading of the product names. The cover rendering shows red strips on Bent St, but sheet A2.2 names a white panel there, so we drew white.
- Panel joints and board widths are illustrative. The walk's ground is flat, so the sidewalk slope is missing. Rooftop equipment, planting and bike racks are left out.
