# Homepage previews

Open Cambridge captured these silent, on-demand previews on December 26, 2026 from the public project at 15a057a. The 1120 × 760 FilmCraft sequences use short holds and compressed interactions. The covers are crops of the recordings. The Central Square daylight and rain comparison uses the same street camera in Walk. The citywide artwork and narrated film are separate.

- **Records.** The [street atlas](../grid/README.md) shows surveyed spans on Grozier Road, then route drawings, utilities and pavement markings on Broadway. The [permit tracker](../housing/README.md) compares the partial 2026 data with 2025. [City traffic counts](../central-traffic.html) drive simulated movement at Mass Ave and Prospect. The [rail preview](../layers/RAIL-HISTORY.md) advances the dated map from 1900 through 2026. It does not show current train locations.
- **Estimates.** [Every Lot](../lots/README.md) opens at 8 Rockingham Street. [Parking](../parking/README.md) zooms to Hampshire Street. The [winter shadows](../shadow/README.md) use hypothetical heights near Market Street Park. The [Harvard Square study](../examples/car-free-harvard-square/) uses sacohen11’s map, with roads from [Overture Maps](https://overturemaps.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The interactive comparison reads the revised CSV.
- **Places.** The [Kendall comparison](../BASELINE.md) uses the 1916 Bromley map and City imagery labeled 2026. The other recordings show the [Central Square reconstruction](../journey/central/), [campuses](../campus/), [Walk illustrations](../walk/DISTRICTS.md) and [Charles Circuit](../circuit.html). The race route is fictional.
- **Trees and prints.** The [tree finder](../trees/README.md) switches from ginkgos to maples along Garden Street. The [postcard studio](../postcards/) changes seasons and light in Harvard and Inman squares.

Source credits and reuse terms for the underlying layers remain with the linked projects. Run `python3 -m unittest test_home` to check the homepage figures against the shipped data.

# Earlier community clips

The original clips remain here for reference. The homepage now uses the previews above.

## Where’s the T right now?

[Rail layers by Saketh Sundar of Railwayback](https://github.com/burhanazeem/open-cambridge/pull/46). A replay of [MBTA V3](https://www.mbta.com/developers/v3-api) reports from December 25, 2026. Green Line car 3819 approaches Lechmere and Red Line car 1751 approaches Central. The 20-second clip opens with a 3D view of Lechmere. The map illustrates six Red Line cars from one reported train position. The fleet comparison shows the train configurations used in the street viewer. Timing is compressed and movement between reports is interpolated along the service shape. The estimated tunnel depth uses station stair counts. The map uses the Open Cambridge parcel layer and [dated railway records](../layers/RAIL-HISTORY.md). The subway reached Harvard in 1912, Porter in 1984 and Alewife in 1985. The dotted section via Davis illustrates the connection beyond the Cambridge boundary.

The closing five seconds show [Hersh Gupta’s corrections](https://github.com/burhanazeem/open-cambridge/pull/44). The clip quotes an earlier version of the Harvard Square model. The [December 25 revision](../examples/car-free-harvard-square/flows.csv) with buses in the tunnel puts northbound Plympton Street at 265 vehicles in the morning peak hour and 270 in the evening. Both are below the model’s rough limit of 600. The last map shows the [street tree inventory](../STREETS.md) behind the corrected homepage count.

## A car-free Harvard Square?

[Preliminary model by sacohen11](https://github.com/burhanazeem/open-cambridge/pull/42). The tour opens with a cropped [Open Cambridge illustration](../tour/) and follows the southbound bus path on the contributor’s [scenario map](../examples/car-free-harvard-square/). Road data from [Overture Maps](https://overturemaps.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Traffic graphics compare the modeled weekday morning and evening peak hours for Mason Street eastbound and the Garden Street turnaround into Peabody Street. The clip retains the original estimates. The homepage table reads the revised `today` and `outline_buses_in_tunnel` columns in [flows.csv](../examples/car-free-harvard-square/flows.csv). Figures are estimates for discussion.
