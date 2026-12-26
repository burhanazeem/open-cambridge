# Cambridge DPW drawing traces

The [City’s Engineering Services](https://www.cambridgema.gov/services/engineeringservices) library and GeoIndex provide records from different years. These partial readings show past plan linework in public streets. No depth, current alignment, operating status or excavation clearance is inferred. See the linked source in each row. The audit records which sheets were screened or traced and preserves SHA-256 hashes.

## Project drawings

- [Huron B U-3](https://www.cambridgema.gov/TheWorks/documents/HuronB_Asbuilt201806_U03.pdf), [U-6](https://www.cambridgema.gov/TheWorks/documents/HuronB_Asbuilt201806_U06.pdf), [U-11](https://www.cambridgema.gov/TheWorks/documents/HuronB_Asbuilt201806_U11.pdf) and [U-16](https://www.cambridgema.gov/TheWorks/documents/HuronB_Asbuilt201806_U16.pdf) are June 2018 record drawings. G symbols and dimension leaders distinguish gas from nearby water mains and faint abandoned gas. [U-4 note 5](https://www.cambridgema.gov/TheWorks/documents/HuronB_Asbuilt201806_U04.pdf) and U-6 note 5 describe alignment observations during installation. The Fayerweather pair remains separate. Segment ends on adjoining views are independent. The sheets describe work by others and refer users to the utility for official records.
- [Webster Avenue EC-8](https://www.cambridgema.gov/TheWorks/documents/Ch90Contract24_202012-EC8.pdf) depicts December 2020 existing conditions. Only the G line marked 12-inch GAS (R) was read. The other side reads G (ABND.).
- [River EX-1.04](https://www.cambridgema.gov/TheWorks/documents/RiverStreet_202101_EX4.pdf) shows existing conditions plotted January 2021. The two electric conduits and two gas mains carry separate QL-B labels. CATV COMC QL-D follows a dashed line from the C cover near Kelly Road. The trace stops before the ambiguous crossing west of Jay Street. This is record-based cable TV with no current carrier assigned. The sealed WECO text was excluded. No private service, uncertain continuation or inter-sheet connection was drawn.

### Registration

Each project view uses its own least-squares similarity transform from pixels to local feet, with image Y inverted. DPW sewer and drain structure centers provide the controls. Coordinates use Massachusetts Mainland US survey feet minus (761000, 2963000). Measurements below are registration residuals at the fitted points. They exclude drawing, survey and interpretation error. Project PDFs were rendered at 1600 pixels wide, with a and b indicating upper and lower views. EX4 uses a 4400-pixel-wide rendering cropped from (260, 1070).

| View | Controls | Pixels/ft | Median ft | Maximum ft | Structure IDs |
|---|---:|---:|---:|---:|---|
| U3a | 6 | 2.352 | 1.18 | 1.86 | D38DMH6122, D38DMH6140, D38DMH6107, S61SMH5510, S61SMH6200, S61SMH6203 |
| U3b | 11 | 2.344 | 1.20 | 2.09 | S61SMH3940, S61SMH6105, D38DMH6283, S61SMH6400, S61SMH6601, D38DMH6295, D38DMH6303, D38DMH7000, S61SMH6320, D38DMH7205, D38DMH7015 |
| U11a | 8 | 2.348 | 1.13 | 1.88 | D32CMH1300, D32CMH1302, D38CBN5129, D38DMH5135, S61SMH5027, S61SMH5020, D38CBN5413, D38DMH5125 |
| U11b | 8 | 2.348 | 0.99 | 1.87 | D38DMH5125, S61SMH5018, D38DMH5115, S61SMH5013, D38DMH5512, D38CBN5114, S61SMH5010, D38DMH5110 |
| U16a | 11 | 2.358 | 1.11 | 2.12 | D38DMH6113, D38DMH6111, S61SMH5519, D38CBN6399, D38CBN6124, D38DMH6415, D38CBN6401, S61SMH5515, D38DMH6108, D38DMH6107, S61SMH5510 |
| U16b | 8 | 2.357 | 1.18 | 2.52 | S61LPH5505, D38DMH6103, D38DMH6102, S61SMH3930, D38DMH6100, D38DMH4645, D38DMH4265, D38CBN6107 |
| U6 | 13 | 2.361 | 1.30 | 2.62 | D38DMH4645, D38DMH4260, D38DMH4265, D38CBN4316, D38DMH4270, D38DMH4275, D38DMH4276, S61SMH3935, D38DMH4280, S61SMH3937, S61SMH3940, D38DMH4285, S61SMH6105 |
| Web | 4 | 2.225 | 0.62 | 0.73 | D01DMH3585, S10SMH0215, S10SMH0210, S10COM0020 |
| EX4 | 7 | 6.466 | 0.67 | 0.91 | S30SMH3115, D16DMH7705, D16DMH7425, D16DMH7707, D16DMH7710, D16DMH7715, S30SMH3120 |
