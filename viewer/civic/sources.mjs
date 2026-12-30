// Public exterior references for the Walk card. Nothing here is downloaded
// by the renderer. An entry address comes from a City BUILDING address
// point on this footprint and can differ from the primary parcel label.
const city = "https://www.cambridgema.gov";
const branch = city + "/departments/cambridgepubliclibrary/locations/";
const property = (id) => ["City property record", city + "/propertydatabase/" + id];

export const sources = {
  5636: [
    "City Hall Annex · HKT Architects",
    "https://www.hktarchitects.com/m-cambridge-city-hall-annex",
    "344 Broadway",
  ],
  5885: ["O’Connell Branch · Cambridge Public Library", branch + "oconnellbranch"],
  8517: ["Collins Branch · Cambridge Public Library", branch + "collinsbranch", "64 Aberdeen Ave"],
  9581: ["Station Nine · Cambridge Fire Department", city + "/cfd/aboutus/firehousesandapparatus/lexingtonavenue"],
  15870: property(6727),
  18016: [
    "School exterior · Perkins Eastman",
    "https://perkinseastman.com/projects/tobin-montessori-and-darby-vassall-upper-schools-complex/",
  ],
  8998: [
    "School exterior · Cambridge Public Schools",
    "https://resources.finalsite.net/images/v1764113335/dy2yeficct4bfkqxciig/haggerty.pdf#page=3",
    "110 Cushing St",
  ],
  3438: [
    "School plaza · Cambridge Public Schools",
    "https://resources.finalsite.net/images/v1764113335/dy2yeficct4bfkqxciig/haggerty.pdf#page=3",
  ],
  14585: [
    "School survey · Cambridge Public Schools",
    "https://resources.finalsite.net/images/v1764113331/dvwyxicu05jmrk6vnyqv/fma.pdf#page=4",
    "225 Windsor St",
  ],
  15200: [
    "School elevations · Cambridge Public Schools",
    "https://resources.finalsite.net/images/v1764113327/p366xzxp6zd0qsqrmthq/cport.pdf#page=34",
    "89 Elm St",
  ],
  16945: ["O’Neill Branch · Cambridge Public Library", branch + "oneillbranch"],
  15899: [
    "School exterior · Cambridge Public Schools",
    "https://cdnsm5-ss5.sharpschool.com/UserFiles/Servers/Server_3042785/File/departments/administration/facilities/reports/peabody.pdf#page=38",
    "70 Rindge Ave",
  ],
  17074: [
    "Gately Youth Center · City of Cambridge",
    city + "/departments/humanserviceprograms/cambridgeyouthprograms/locationsandhours",
    "70-R Rindge Ave",
  ],
  17004: ["Church exterior · First Church of Christ, Scientist", "https://www.christiansciencecambridge.org/"],
  5034: [
    "Completed school · Perkins Eastman",
    "https://www.perkinseastman.com/projects/martin-luther-king-jr-school/",
  ],
  5478: [
    "Exterior photographs · Cambridge Public Schools",
    "https://resources.finalsite.net/images/v1764113337/lklvik8bha8yb9ahiyo1/klo.pdf#page=37",
  ],
  12741: [
    "Building and grounds · Reservoir Church",
    "https://www.reservoirchurch.org/visit/directions-parking/",
    "170 Rindge Ave",
  ],
  6492: [
    "Exterior · Cambridge Office for Tourism",
    "https://cambridgeusa.org/listings/catholic-saint-anthony-catholic-church/",
  ],
  4557: [
    "Belfry removal · Cambridge Historical Commission",
    "https://www.cambridgema.gov/~/media/files/historicalcommission/pdf/meetingminutes/chc/2018/minutes_chc_20180712.pdf#page=11",
    "35 Magazine St",
  ],
  14321: [
    "Entrance · Cambridge Office for Tourism",
    "https://cambridgeusa.org/listings/pentecostal-pentecostal-tabernacle/",
  ],
  6089: [
    "Corner view · Daderot, Wikimedia Commons",
    "https://commons.wikimedia.org/wiki/File:Massachusetts_Avenue_Baptist_Church_-_Cambridge,_MA_-DSC00575.JPG",
  ],
  14241: [
    "Corner and sign · City Assessing",
    "https://www.cambridgema.gov/propertydatabase/4731",
    "37 Bishop Allen Dr",
  ],
  14838: [
    "Front elevation · St. Bartholomew’s Episcopal Church",
    "https://www.stbartscambridge.org/",
    "239 Harvard St",
  ],
  14710: [
    "Prospect Hill Academy · 54 Essex Street",
    "https://www.phacs.org/apps/pages/contact-information",
    "54 Essex St",
  ],
  14654: ["School exterior · City property record", city + "/propertydatabase/4626", "50 Essex St"],
  14668: ["Church exterior · City property record", city + "/propertydatabase/4626", "135 Norfolk St"],
  9703: [
    "Youth center exterior · Nitsch Engineering",
    "https://www.nitscheng.com/project/west-cambridge-youth-center/",
    "680 Huron Ave",
  ],
  9904: [
    "Clubhouse · City of Cambridge, p. 19",
    "https://www.cambridgema.gov/-/media/files/cpa/projectsrecommendations/fy26cpaprojectrecommendationsbook.pdf#page=23",
    "691 Huron Ave",
  ],
  4638: ["Moore exterior · City Assessing", city + "/propertydatabase/9877", "12 Gilmore St"],
  14885: [
    "Moses entrance · Cambridge Arts",
    city + "/arts/publicart/whatsnew/davidfichtermosesyouthcentermosaic",
    "243 Harvard St",
  ],
  7296: [
    "Gore Street entrance · Family Action",
    "https://www.familyaction.com/activity/simoni-skating-rink",
    "155 Gore St",
  ],
  13288: [
    "Fieldhouse photographs · City of Cambridge",
    city + "/participatorybudgeting/pbcycles/pbcycle1/muralprojectatrussellfield",
    "72 Clifton St",
  ],
  13067: [
    "McCrehan Pool · Massachusetts DCR",
    "https://www.mass.gov/locations/francis-j-mccrehan-memorial-swimming-and-wading-pool",
    "359 Rindge Ave",
  ],
  14212: [
    "Existing school · City site assessment",
    city +
      "/-/media/images/cdd/planning/centralsquarelots/appa_centralsqlotspreliminarysiteassessments_compressed.pdf#page=36",
    "105 Windsor St",
  ],
  17483: [
    "Clinic exterior · Cambridge Health Alliance",
    "https://challiance.org/locations/cambridge/cha-windsor-street-care-center",
  ],
  12193: ["School exterior · City property record", city + "/propertydatabase/21762", "129 Sherman St"],
  12179: property(21762),
  15001: property(4168),
  12861: ["City property record", city + "/propertydatabase/14648", "52 Russell St"],
  6865: [
    "Glass pavilion · Cambridge Historical Commission",
    "https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/mcmeetingfiles/mcdecennialreview/mc_preliminary_decennial_report_09302026.pdf#page=32",
  ],
  7047: property(22167),
  6231: [
    "Wood Studio · existing elevations",
    city +
      "/-/media/files/inspectionalservicesdepartment/bzadocuments/80gerryslandingroadbza1205111documents.pdf#page=11",
  ],
  6283: property(22167),
  7221: property(22167),
  8160: [
    "Macht Building · Cambridge Health Alliance",
    "https://cha.harvard.edu/locations/cambridge/cha-macht-building",
    "16 Camelia Ave",
  ],
  6445: [
    "Grade VI · Eck MacNeely Architects",
    "https://eckmacneelyarchitects.com/portfolio-item/sixth-grade-building-shady-hill-school/",
  ],
  6361: ["Middle School Courtyard · Shady Hill School", "https://www.shs.org/about/our-campus"],
  6216: ["Shady Hill · Perry Dean Rogers Partners", "https://www.perrydean.com/shady-hill-upper-school-expansion"],
  6380: ["Shady Hill School · Middle School Courtyard", "https://www.shs.org/about/our-campus"],
  6443: [
    "Cambridge Assessing · 178 Coolidge Hill, classroom view",
    "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/00/03/54/83.jpg",
  ],
  6551: [
    "Cambridge Assessing · 178 Coolidge Hill, east ramp and window wall",
    "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/00/03/54/84.jpg",
  ],
  6592: [
    "Shady Hill School · The Green",
    "https://bbk12e1-cdn.myschoolcdn.com/22/photo/orig_photo2369579_13271844.JPG",
  ],
  6195: ["Shady Hill School · The Beehive", "https://www.shs.org/about/our-campus"],
  6269: [
    "Shady Hill School · Campus in the Spring",
    "https://bbk12e1-cdn.myschoolcdn.com/22/photo/orig_photo2369579_13269527.jpg",
  ],
  6458: [
    "Shady Hill School · Kindergarten Building",
    "https://bbk12e1-cdn.myschoolcdn.com/22/photo/orig_photo2369579_13271937.JPG",
  ],
  6185: [
    "City of Cambridge · Assessor photograph",
    "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/00/03/54/80.jpg",
  ],
  6489: [
    "Shady Hill School · Grade IV windows",
    "https://bbk12e1-cdn.myschoolcdn.com/22/photo/orig_photo2369579_13271769.JPG",
  ],
  6421: [
    "Cambridge Assessing · Shady Hill School",
    "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/00/03/54/77.jpg",
  ],
  6629: [
    "Shady Hill School · Grade III boat",
    "https://bbk12e1-cdn.myschoolcdn.com/22/photo/orig_photo2369579_13271786.JPG",
  ],
  6453: [
    "Shady Hill School · Arts Courtyard",
    "https://bbk12e1-cdn.myschoolcdn.com/22/photo/orig_photo2369579_13271930.JPG",
  ],
  6300: ["Machado Silvetti · Shady Hill School", "https://www.machado-silvetti.com/shady-hill-school"],
  7932: [
    "City of Cambridge · 25 Lowell Street",
    city + "/departments/capitalbuildingprojects/projectsinitiatives/25lowellstreet",
    "25 Lowell St",
  ],
  6069: property(22170),
  7717: [
    "Mount Auburn Hospital · Parsons Building, July 2012",
    "https://commons.wikimedia.org/wiki/File:Parsons_Building_of_Mount_Auburn_Hospital.jpg",
  ],
  7683: [
    "Mount Auburn Hospital · Clark Building and west garage, site plan",
    "https://www.cambridgema.gov/-/media/files/inspectionalservicesdepartment/bzadocuments/330mtauburnstreetbza1189668documents.pdf#page=7",
  ],
  15609: [
    "City of Cambridge · 2026 aerial, west yard",
    "https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer/export?bbox=754680,2961492,754860,2961672&bboxSR=2249&imageSR=2249&size=760,760&format=jpg&f=image",
  ],
  7688: [
    "Tsoi Kobus Design · Frank Stanton Building",
    "https://tsoikobus.design/project_mah_stanton.html",
    "330 Mt Auburn St",
  ],
  755: property(4064),
  875: property(184093),
  3232: property(15518),
  2448: [...property(21868), "503 Concord Ave"],
  2568: [...property(16974), "52 Walden St"],
  3175: [
    "Yard office · 4300streetcar · Wikimedia Commons",
    "https://commons.wikimedia.org/wiki/File:North_Cambridge_bus_garage_construction_progress_November_2025_2.jpg",
  ],
  4703: [
    "River Street entrance · City photograph, June 2023",
    "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/0147/IMG_1361_147602.JPG",
  ],
  5186: [
    "City cemetery master plan · p. 58",
    "https://www.cambridgema.gov/-/media/files/publicworksdepartment/cemetery/cambridgecemeterympbookview20240702.pdf#page=58",
  ],
  5470: [
    "Signal Tower A · Historic Boston",
    "https://historicboston.org/mbta-drawbridge-repair-endangers-historic-signal-tower/",
  ],
  5866: [
    "City photograph · Charlestown Avenue",
    "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/00/06/55/52.jpg",
  ],
  2844: ["West Cambridge yard · WorldwideRailfan, 1:41", "https://www.youtube.com/watch?v=6poPgs86c44&t=101s"],
  1037: [
    "Harvard Square · Cambridge Public Works",
    "https://www.cambridgema.gov/departments/publicworks/cityprojects/2014/harvardsquaretoilet2014",
    "1499 Massachusetts Ave",
  ],
  18011: [
    "Central Square · City of Cambridge, 2018",
    "https://www.youtube.com/watch?v=x0eDwlamrdQ",
    "668 Massachusetts Ave",
  ],
};
