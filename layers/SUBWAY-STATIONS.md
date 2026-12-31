# How the subway platforms were drawn

[Ride the T](SUBWAY.md) uses the selected MBTA service path and the height estimates in [the rail layer](README.md#in-3d-and-underground). The stop names and destination boards come from the trip. The clock and the next arrival in the ride controls are scheduled times.

There are two separate drawings of the underground space. **Follow** removes part of the lining to show the train, slab, service channel and a section through the ground. **Window** encloses the passenger and shows the platform through the glass. The shapes, dimensions, colors, lighting and ground layers are illustrative. The tunnel mouth, vertical transitions, stair and ramp positions, and simplified return tracks are estimates. The second track across an island platform stays empty.

## Street exits

**Walk here** uses the closest eligible street entrance clear of buildings and roads. The Kendall/MIT northbound hotel and southbound Main Street doors, and Alewife’s Russell Field door, place the walker a few feet out on the approach with space to walk forward and room behind for the follow camera. The exit sets come from the December 28, 2026 MBTA GTFS feed identified in [the source notes](SUBWAY.md#source-and-limits). Starting at each platform, follow directed `pathways.txt` entries within that parent station, using reverse links only where `is_bidirectional` is set. Stop at the first street door on each path. Central and Kendall/MIT have separate exit sets for the two directions. The other modeled platforms connect to all their station's listed doors. The platform-level paths also place the Alewife-bound side above the southbound side at Harvard, and below it at Porter.

The ride returns to street level directly. It does not trace an accessible route or verify real-time elevator, escalator or station status. Recheck the door sets and level IDs if the feed changes.

## Photographic references

Each station link opens the individual Wikimedia Commons file page. The dates are those on the files. These observations informed new geometry and lettering. No photograph, copied system map, passenger likeness or photo-derived texture is included. A view shows one part of a station on one date. It cannot establish current finishes throughout the station.

| Station and file | Visible detail used | Photographer | Date | License |
| --- | --- | --- | --- | --- |
| [Alewife](https://commons.wikimedia.org/wiki/File:Alewife_MBTA_Red_Line_Station_%281%29,_December_2025.jpg) | Red overhead trusses, island paving and paired track edges | IliketrainsR211T | 21 December 2025 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Davis](https://commons.wikimedia.org/wiki/File:Davis_station_from_the_mezzanine,_April_2018.jpg) | High concourse, central stairs, teal trim and wall lamps | Eric F. James | 15 April 2018 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| [Porter](https://commons.wikimedia.org/wiki/File:Porter_Southbound_MBTA_Red_Line_Platform,_June_2024.jpg) | Pale segmented vault, brown floor squares and silver guardrails | IliketrainsR211T | 21 June 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Harvard](https://commons.wikimedia.org/wiki/File:Harvard_Station_platforms_from_Atrium_Lobby.jpg) | Ramps with deep red tile edges and cream walls | 4300streetcar | 3 August 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Harvard](https://commons.wikimedia.org/wiki/File:Harvard_Northbound_MBTA_Red_Line_Platform,_June_2024.jpg) | Crosswise ceiling beams and rectangular luminaires | IliketrainsR211T | 22 June 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Harvard](https://commons.wikimedia.org/wiki/File:Harvard_station_platforms_from_above_August_2024.jpg) | Offset open levels above the southbound track | 4300streetcar | 24 August 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Central](https://commons.wikimedia.org/wiki/File:Central_Southbound_MBTA_Red_Line_Platform,_August_2024.jpg) | Shallow ceiling arches, conduits, striped walls and hanging destination display | IliketrainsR211T | 6 August 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Kendall/MIT](https://commons.wikimedia.org/wiki/File:Kendall_MIT_Northbound_MBTA_Red_Line_Platform,_August_2025.jpg) | Light stone piers, regular gridded ceiling and linear lights | IliketrainsR211T | 3 August 2025 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Kendall/MIT](https://commons.wikimedia.org/wiki/File:Kendall_MIT_Northbound_MBTA_Red_Line_Platform,_September_2024.jpg) | Pale square paving and red wall bands | IliketrainsR211T | 27 September 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Charles/MGH](https://commons.wikimedia.org/wiki/File:Charles_MGH_Northbound_MBTA_Red_Line_Platform_%281%29,_August_2024.jpg) | Open end of the elevated platform, black railings and red band | IliketrainsR211T | 4 August 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Charles/MGH](https://commons.wikimedia.org/wiki/File:Charles_MGH_Northbound_MBTA_Red_Line_Platform_%282%29,_December_2024.jpg) | Shallow canopy, pale trim and yellow platform edge | IliketrainsR211T | 19 December 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Lechmere](https://commons.wikimedia.org/wiki/File:Lechmere_MBTA_Green_Line_Station,_January_2025.jpg) | Island platform, light canopy and benches | IliketrainsR211T | 31 January 2025 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Lechmere](https://commons.wikimedia.org/wiki/File:Lechmere_MBTA_Green_Line_Station,_May_2025.jpg) | Flanged steel columns on concrete bases and amber display | IliketrainsR211T | 16 May 2025 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Lechmere](https://commons.wikimedia.org/wiki/File:MBTA_Green_Line_holiday_train_at_Lechmere_December_2025.jpg) | Underside of the roof and light strips | 4300streetcar | 21 December 2025 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Union Square](https://commons.wikimedia.org/wiki/File:Union_Square_Station_August_2024_2.jpg) | Map panel, blue column and railings | 4300streetcar | 13 August 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Union Square](https://commons.wikimedia.org/wiki/File:Union_Square_Station_August_2024.jpg) | Folded roof rising from a central support | 4300streetcar | 13 August 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [East Somerville](https://commons.wikimedia.org/wiki/File:Southbound_E_branch_train_arriving_at_East_Somerville_September_2024.jpg) | Dark posts, broad roof and freestanding information panels | 4300streetcar | 28 September 2024 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Science Park/West End](https://commons.wikimedia.org/wiki/File:AnsaldoBreda_trolley_3882_at_Science_Park_station_at_the_end_of_2025.jpg) | Green-framed windbreak and name stripe | EliotJT1120 | 31 December 2025 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Science Park/West End](https://commons.wikimedia.org/wiki/File:Outbound_train_at_Science_Park,_May_2014.jpg) | Covered and open-air portions of the platform | John Uhrig | 18 May 2014 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
