# Alewife sewer separation · Concord Avenue, Contract 9

These 22 polylines represent a partial reading of the City's February 2014 conformed drawings, file 6228. The 20 existing-condition routes are historical survey features around Concord Avenue, Chilton Street and Fayerweather Street. U-7 and U-21 show gas work by others on Fayerweather and Ivy Streets. Both are marked proposed. No installation, current condition, utility ownership or depth is inferred. This information is unsuitable for excavation or utility locating.

## Sources and interpretation

- [Existing conditions, EC-3](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/04ec1ec7concordconformeddrawings.pdf#page=3) shows gas, electric and communication linework. We used explicit G or GAS, E and T labels, duct counts and quality-level text where unambiguous. Each bank is represented once at its approximate center. The project uses both heavy double-line surveyed details and thin lettered lines. Traces stop at unclear breaks. An obscure segment of the south T bank between Chilton and Fayerweather is omitted.
- [EC-1 notes](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/04ec1ec7concordconformeddrawings.pdf#page=1) describe a survey, electronic tracing, vacuum test pits, and information from the utility owner and Cambridge Water Department. [UG-2 test pit schedule](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/08ug1ug2concordconformeddrawings.pdf#page=2) supplements the labels. A separate civil legend referenced in [G-2](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/01g1g9concordconformeddrawings.pdf#page=2) was unavailable in the published set reviewed. No ambiguous symbols, overhead runs or private services were traced.
- [U-7, Fayerweather](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/09u1u21concordconformeddrawings.pdf#page=7) and [U-21, Ivy](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/09u1u21concordconformeddrawings.pdf#page=21) identify 12-inch IP gas and 2-inch plastic IP gas respectively. The diagrams put the gas junction 4.3 feet apart when independently registered. Each retains the position on its own sheet.

## Registration

[General control notes, G-5](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/01g1g9concordconformeddrawings.pdf#page=5), [G-7](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/01g1g9concordconformeddrawings.pdf#page=7) and [G-8](https://www.cambridgema.gov/-/media/files/publicworksdepartment/engineering/cityprojects/alewifesewerseparationconcordaveneighborhood/01g1g9concordconformeddrawings.pdf#page=8) supply Massachusetts State Plane NAD83 survey control in feet. We interpolated Fayerweather segments L17 and L18, Ivy L38, and Concord L3 and L4. For L3 we projected back from station 3015+92.82 using the segment bearing. Each raster panel has an independent least-squares similarity fit of the station ticks to those coordinates, with image Y inverted. Local Walk coordinates subtract 761000 ft east and 2963000 ft north. The converted coordinates are stored in [concord.json](concord.json).

Panel | Ticks | RMS ft | Max ft | Pixels/ft
---|---:|---:|---:|---:
U-7, Fayerweather | 6 | 0.25 | 0.36 | 4.683
U-21, Ivy | 6 | 0.12 | 0.22 | 4.257
EC-3, upper | 6 | 0.12 | 0.17 | 4.869
EC-3, lower | 5 | 0.12 | 0.20 | 4.511

Additional crossing checks against G-7 and G-8 coordinates gave 0.44 ft at Ivy and Fayerweather, 0.77 ft at Chilton and Concord, and 0.42 ft at Fayerweather and Concord. Residuals measure drawing registration only. Station ticks are nearly collinear, making cross-street accuracy dependent on the scan scale. Actual lines may differ by several feet or have changed since survey.
