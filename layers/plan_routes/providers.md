# Vassar Street and North Point communications lines

These are traces of public City drawings along mapped streets. Five Verizon segments and one Comcast segment total 3,303 feet. The drawings provide plan geometry only. No depth, current ownership, operational status, service continuity, legal street ownership or positional accuracy in the field is inferred. Do not use them for excavation.

## Reading the drawings

We checked the original DWG member SHA-256 values against the archive index, then read full TEXT rotations, LEADER vertices and MLINE axes in addition to linework. The converter reported DWG read warnings 4 for Vassar and 68 for North Point. The retained entities have populated geometry and legible labels on active layers. The routes omit services to buildings, isolated stubs and offsets used to display other plan views.

- [Vassar Street West, 095-1](https://www.cambridgema.gov/TheWorks/documents/WaverlyEndicottVassar.zip) uses VassarStreetWestAsbuilt2009.dwg. Date 2011-05-16 is the additional as-built revision in B87A7. Note 7F798 attributes the field information to the contractor. The four historical runs follow the c-comm-west pairs C8576/C8577, C855D/C855E, C8583/C8584 and C855B/C855C. Each route records its Verizon label and leader handles. All nine arrow tips fall within 1.16 ft of the corresponding bank midline. Duct counts vary between callouts. One centerline represents the bank. We retained CAD bulges, sampled the first outline at intervals up to one foot, took midpoints to the opposing edge by perpendicular projection and simplified the line by 0.12 foot. No connection was added across gaps. The offset C-COMM plan graphics, parallel MIT ducts and service runs were omitted.
- [North Point, 116-2](https://www.cambridgema.gov/TheWorks/documents/NorthPointGoreSt_9608.zip) uses 9608.dwg dated 2003-07-02 (3C31D). The title describes sewer as-builts. We classify the phase 1 telecom design on P-PH1-UT-TELE-L as proposed. The MLINEs have center justification and opposite boundary offsets. The Leighton Street two-conduit Comcast label 3B2AD is 0.81 ft off the 3B289 axis and parallel within 0.32°. On 3B2C4 the four-conduit Verizon labels 3B2D0 and 3B2D6 are 0.76 and 0.81 ft off the Glassworks Avenue axis, respectively, and parallel within 1.41° and 0.42°. The third label 3EE1E continues the same designation on the final leg. That leg leaves the street and was removed. Other Comcast branches leaving the mapped street were omitted. Street names follow current GIS.

## Geometry checks

Coordinates use original Massachusetts State Plane feet in the same numeric frame as the City TRANS_Centerlines shapefile. Local coordinates subtract 761000 ft east and 2963000 ft north. No rotation, scaling, translation to a nearest road or snapping was applied. The table shows the nearest City road records for 101 uniformly spaced checks per line, using one-based shapefile rows. Offsets are from street centerlines, so they measure corridor alignment only. All 606 check points independently fall in City BASEMAP_Roads or BASEMAP_Sidewalks polygons. The omitted Glassworks Avenue leg instead ends 17 ft outside the closest sidewalk and 25 ft from the road. Other Comcast branches on 3B2A8, 3B28A and 3B291 reach beyond the street and sidewalk polygons.

Drawing and handle | Points | Length ft | GIS records | Maximum offset ft
---|---:|---:|---|---:
095-1 C8576 | 26 | 399.8 | 873, 943 | 23.1
095-1 C855D | 11 | 561.5 | 873 | 14.1
095-1 C8583 | 25 | 610.2 | 873 | 13.4
095-1 C855B | 36 | 680.9 | 873 | 13.6
116-2 3B289 | 2 | 263.7 | 2355, 2357, 2360 | 2.4
116-2 3B2C4 | 11 | 787.1 | 2354, 2355, 2360, 2405 | 16.9

## Further checks

- [North Point 286-0](https://www.cambridgema.gov/TheWorks/documents/NorthPointAsbuilt20191213.zip) contains a mixed Verizon, Comcast and private bank label 19F02 with leader 19F5A at North First Street. Both P-UT-TELE-T and P-UT-TELE-L are frozen.
- [Education Circle 200-1](https://www.cambridgema.gov/TheWorks/documents/9609-9424.zip) contains a mixed bank label 1164D1 and leader 116867 on frozen reference text. It crosses a separately labeled proposal. Both frozen references were excluded.
- [Harvard Square 047-1](https://www.cambridgema.gov/TheWorks/documents/HarvardSquareSurveyBase2006_2013.zip) includes several possible inline labels. No generic route was upgraded solely because of the nearest text.
