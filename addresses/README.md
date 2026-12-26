# Address Check

[Open the explorer](index.html) · [City Hall, 795 or 815](index.html?q=118-33) · [Hubbard Ave, 20 or 16](index.html?q=202-56) · [Comparison file](discrepancies.json)

Cambridge keeps more than one public address for some lots. The [Master Addresses List](https://data.cambridgema.gov/d/vup6-kpwv) names doors. The FY2027 assessing inventory gives each parcel one label. This page lists lots where those two numbers differ on the same street. Search either number, a street, or a map-lot. Each row links to the [3D map](../Cambridge.html) and the [building index](../verify/).

Both numbers can be valid public records. One may get you to a door and the other may cover a whole lot. A building can also be renumbered. This explorer does not correct, replace, or overwrite either label. It only shows where the two City datasets differ.

## Counts on this snapshot

The comparison uses the repository copies of [`data/addresses.csv`](../data/addresses.csv) and [`data/cambridge-parcels-fy2027.csv`](../data/cambridge-parcels-fy2027.csv). On those files the method below finds **444 lots on 205 streets**. That matches the checklist in [issue 41](https://github.com/burhanazeem/open-cambridge/issues/41). City Hall, map-lot `118-33`, is 795 Massachusetts Ave in Master Addresses and 815 Massachusetts Ave on the parcel label. Hubbard Ave, map-lot `202-56`, is 20 and 16.

An earlier check reported 445 lots on 206 streets. That extra row is map-lot `199-133`: Master Addresses `47-13 Cogswell Ave` and parcel label `45-13 Cogswell Ave`. Both strings start with digits, but neither starts with a whole number **and a space**. Issue 41 requires the space, so ranges, unit-style hyphens, and fractional numbers stay out. If a parser treats `47-13` as the whole number 47 and the leftover text `-13 Cogswell Ave` as the street, the pair looks like a same-street disagreement and adds a 206th street name that is not a street. The published 444-lot list does not include that lot.

The count is a property of these source files and this method. A later City export can change it. Rebuild and read the new totals rather than assuming 444.

## Method

This is the method written in issue 41.

1. Match Master Addresses `maplot` to a unique, standard parcel `ml`. A repeated or nonstandard map-lot is left unmatched, the same rule used by [`addresses.py`](../addresses.py).
2. Group linked doors by `loc_id`. Keep a lot only when it has one distinct `full_addr`.
3. Compare that address with the parcel `cdd_address` only when both start with a whole number and a space, the rest of the street name matches exactly, and the two numbers differ.
4. Keep 0 Harvard Sq. Leave out ranges, fractional numbers, letter suffixes that are not a separate whole number, and lots with several listed addresses.

The numeric difference is the absolute difference of those two whole numbers. It is not a measure of error.

## Evidence already in the repository

Where an existing record in [`evidence/records`](../evidence/records/) names the same `loc_id` or map-lot, the row links to that file. City Hall and Hubbard Ave have dedicated address records. Other linked rows include Allston St `97-59` and several Massachusetts Ave lots. A linked photograph or project note does not settle which number is on the door.

Lots with more than one distinct master address stay off this list even when a record discusses numbering. Map-lot `105-66`, for example, has both 5 Magazine St and 255 Franklin St.

## Search, filter, and links

- Search accepts a whole house number from either list, a street name, or a map-lot. `20` finds 20 Hubbard Ave. It does not find 120.
- The street menu filters to one street. Sort by street or by numeric difference.
- The query string keeps `q`, `street`, and `sort`, so a view can be shared.
- Map links use `../Cambridge.html#<loc_id>`, the same hash as the atlas. Building links use `../verify/?q=<map-lot>`.

## Build and check

From the repository root:

```sh
python3 addresses/build.py
python3 addresses/build.py --check
python3 -m unittest discover -s addresses
node --test addresses/app.test.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open [the local explorer](http://127.0.0.1:8000/addresses/). `--check` rebuilds the comparison in memory and fails if [`discrepancies.json`](discrepancies.json) is stale.

The page inserts every address, street, and map-lot as text. If `discrepancies.json` cannot be loaded, it shows a fallback message and a link to the file.
