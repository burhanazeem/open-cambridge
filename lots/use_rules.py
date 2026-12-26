"""Cambridge principal-use and district screens. See USES.md for scope and evidence.

The §4.30 cell is only the beginning of a use inquiry. Keep the actual cell
separate from footnotes, district substitutions and the quality of a CDD match.
Pages index the November 2026 Supplement 9 full PDF, starting at its cover.
"""

# Columns in the printed order. S = Board of Zoning Appeal, P = Planning Board.
COLUMNS = (
    ("OS",),
    ("C-1", "C-1A", "C-2", "C-2A", "C-2B", "C-3", "C-3A", "C-3B"),
    ("O-1", "O-2A", "O-2", "O-3", "O-3A"),
    ("BA-1", "BA-2", "BA-3"),
    ("BA", "BA-4"),
    ("BB", "BB-1", "BB-2"),
    ("IA-1", "IA-2"),
    ("IA",),
    ("IB-1", "IB-2"),
    ("IB",),
)
COLUMN = {zone: i for i, zones in enumerate(COLUMNS) for zone in zones}
# Identical permission patterns grouped by printed page. Use "other" for the
# unlettered rows at the beginning of §§4.35 and 4.36. Omit deleted rows.
ROWS = (
    # §4.31
    (62, "NYYYYYYYYY", "4.31.a 4.31.b 4.31.d 4.31.e 4.31.g"),
    (62, "NYYYYYSPNS", "4.31.i"),
    (62, "NNNSSNNNNN", "4.31.j"),
    (62, "NYYNSYSPPP", "4.31.1.a"),
    (62, "NSYNSYNSNS", "4.31.1.b"),
    # §4.32
    (62, "NNNYYYSYYY", "4.32.a"),
    (62, "NNYSSYYYYY", "4.32.b"),
    (62, "NNNNNNNNYY", "4.32.c"),
    (62, "NNNNNNNSNY", "4.32.d"),
    (62, "NNNNNNSSNS", "4.32.e"),
    (62, "NNYYYYYYYY", "4.32.f"),
    (62, "NSSSSSSSSS", "4.32.g.1 4.32.g.2"),
    (63, "NNNNNNNNNN", "4.32.g.3 4.32.h"),
    (63, "PPPPPPPPPP", "4.32.j"),
    (63, "YYYYYYYYYY", "4.32.k"),
    (63, "NNYYYYYYYY", "4.32.l"),
    (63, "NYYYYYYYYY", "4.32.m 4.32.n"),
    # §4.33
    (63, "YYYYYYYYYY", "4.33.a.1 4.33.a.2 4.33.a.3 4.33.a.4 4.33.a.5 4.33.b.1"),
    (63, "NYYYYYSYSY", "4.33.b.2"),
    (63, "NNYYYYSYSY", "4.33.b.3 4.33.b.4 4.33.b.5 4.33.b.6"),
    (63, "NYYYYYNSNS", "4.33.b.7"),
    (63, "NSYYYYYYYY", "4.33.c"),
    (63, "NYYYYYYYNY", "4.33.d.1"),
    (64, "NYYYYYYYSY", "4.33.d.2"),
    (64, "NYYYYYYYNY", "4.33.d.3 4.33.e.1 4.33.e.2 4.33.h.1"),
    (64, "NNYYYYSYNY", "4.33.d.4 4.33.d.7"),
    (64, "NYYYYYSYNY", "4.33.d.5 4.33.d.6"),
    (64, "NNYYYYYYYY", "4.33.f.1"),
    (64, "YYYYYYYYYY", "4.33.f.2 4.33.f.5 4.33.f.6 4.33.g"),
    (64, "SYYYYYYYNY", "4.33.f.3 4.33.h.2"),
    (64, "SNSNSSSYYY", "4.33.f.4"),
    (64, "YYYYYYYYNY", "4.33.h.3"),
    (64, "NNSSSSSSSS", "4.33.h.4"),
    # §4.34
    (64, "NNYYYYYYYY", "4.34.a 4.34.b 4.34.c 4.34.d"),
    (65, "NNYYYYYYSY", "4.34.e"),
    (65, "NNYYYYYYYY", "4.34.f"),
    # §4.35
    (65, "NNNSSSSSSS", "4.35.other"),
    (65, "NSYYYYYYYY", "4.35.a-1 4.35.a-3 4.35.c 4.35.i-2"),
    (65, "NNYYYYYYYY", "4.35.a-2 4.35.f-1"),
    (65, "NNYSSYYYYY", "4.35.b 4.35.f-4"),
    (65, "NNYYYYSYYY", "4.35.f-2 4.35.m"),
    (65, "NNSSSSYYYY", "4.35.f-3"),
    (65, "NNSSSYYYYY", "4.35.f-5"),
    (65, "NNYSSYSYYY", "4.35.g 4.35.h 4.35.i-1"),
    (65, "NNSYYYYYYY", "4.35.j"),
    (65, "NNSSSSSSYS", "4.35.l"),
    (65, "NSYSSYSSYY", "4.35.o"),
    (65, "NSSYYYYYYY", "4.35.q-1 4.35.q-2"),
    (66, "NNYYYYYYYY", "4.35.r"),
    (66, "NNNYYYYNYY", "4.35.s"),
    # §4.36
    (66, "NNNSSSSSSS", "4.36.other"),
    (66, "NNYYYYYYYY", "4.36.a"),
    (66, "NNNSSNNSNS", "4.36.b"),
    (66, "NNNNSSSSNS", "4.36.c"),
    (66, "NNYNNSSSSS", "4.36.d"),
    (66, "NNNNNNNYNY", "4.36.e"),
    (66, "NNNNSNNSNS", "4.36.f"),
    (66, "NNNSSSNYSY", "4.36.g"),
    (66, "NNNNSNNSSS", "4.36.h"),
    (66, "YSYYYYYYYY", "4.36.j"),
    # §4.37
    (66, "NNNNNNYYYY", "4.37.a 4.37.b.1 4.37.b.2 4.37.b.3 4.37.b.4 4.37.b.5 4.37.b.6 4.37.b.7 4.37.b.8"),
    (67, "NNNNNNYYYY",
     "4.37.b.9 4.37.b.10 4.37.b.11 4.37.b.12 4.37.b.13 4.37.b.14 4.37.b.15 "
     "4.37.f 4.37.k"),
    (67, "NNNNNNNYYY", "4.37.c 4.37.d"),
    (67, "NNNNNNSYSY", "4.37.e 4.37.g"),
    (67, "NNNSSSSYSY", "4.37.h"),
    (67, "NNNNNNSYYY", "4.37.i 4.37.j"),
    (67, "NNNNNNSSSY", "4.37.l"),
    (67, "NNNNNNNSNY", "4.37.m"),
    (67, "NNNNNNNNPN", "4.37.n"),
    (67, "NNYYYYYYYY", "4.37.o"),
    # §4.38
    (68, "NNNNNNNNNS", "4.38.a"),
    (68, "NNNNNNNNNY", "4.38.b 4.38.f 4.38.g"),
    (68, "NNNNNNNNSY", "4.38.c 4.38.d"),
    (68, "NNNNNNSSYY", "4.38.e"),
    (68, "NNNNNNNNNN", "4.38.e.1 4.38.e.2 4.38.e.3 4.38.e.4 4.38.e.5 4.38.e.6 4.38.e.7 4.38.e.8"),
)
TABLE = {section: (page, row) for page, row, sections in ROWS for section in sections.split()}


USE_NAMES = {
    "4.31.a": "Single-family home",
    "4.31.b": "Two-family home",
    "4.31.d": "Townhouses or semi-detached home",
    "4.31.e": "Congregate housing for older adults",
    "4.31.g": "Multifamily home",
    "4.31.i": "Lodging house",
    "4.31.j": "Trailer or mobile home park",
    "4.31.1.a": "Tourist house",
    "4.31.1.b": "Hotel or motel",
    "4.32.a": "Passenger station",
    "4.32.b": "Principal car parking lot or garage",
    "4.32.c": "Rail freight terminal, yard or shop",
    "4.32.d": "Truck or bus terminal, yard or storage",
    "4.32.e": "Radio or TV transmitter",
    "4.32.f": "Radio or TV studio",
    "4.32.g.1": "Telephone exchange",
    "4.32.g.2": "Transformer, substation, gas regulator or pump",
    "4.32.g.3": "Non-nuclear power plant",
    "4.32.h": "Helipad or airport",
    "4.32.j": "Wind turbine",
    "4.32.k": "Public bike-share station",
    "4.32.l": "Cannabis courier",
    "4.32.m": "Peer-to-peer car sharing",
    "4.32.n": "Publicly accessible private EV charging",
    "4.33.a.1": "Place of worship",
    "4.33.a.2": "Rectory or parsonage",
    "4.33.a.3": "Convent or monastery",
    "4.33.a.4": "Religious social or recreation center",
    "4.33.a.5": "Other religious purpose",
    "4.33.b.1": "Protected educational use",
    "4.33.b.2": "Preschool or day care without exemption",
    "4.33.b.3": "Primary school without exemption",
    "4.33.b.4": "Secondary school without exemption",
    "4.33.b.5": "College or university without exemption",
    "4.33.b.6": "Vocational or other school without exemption",
    "4.33.b.7": "Dormitory, fraternity or sorority residence",
    "4.33.c": "Noncommercial research facility",
    "4.33.d.1": "Hospital",
    "4.33.d.2": "Infirmary",
    "4.33.d.3": "Nursing or convalescent home",
    "4.33.d.4": "Unaffiliated clinic",
    "4.33.d.5": "Hospital or medical school clinic",
    "4.33.d.6": "Community center clinic",
    "4.33.d.7": "Other health care facility",
    "4.33.e.1": "Social service center",
    "4.33.e.2": "Community center",
    "4.33.f.1": "Local government office",
    "4.33.f.2": "Fire or police station",
    "4.33.f.3": "Municipal museum",
    "4.33.f.4": "Municipal service facility",
    "4.33.f.5": "Public park, playground or recreation building",
    "4.33.f.6": "Municipal library",
    "4.33.g": "Other government facility",
    "4.33.h.1": "Club, lodge or fraternal meeting space",
    "4.33.h.2": "Private library, museum or nonprofit gallery",
    "4.33.h.3": "Cemetery",
    "4.33.h.4": "Other institutional use",
    "4.34.a": "Medical office outside a clinic",
    "4.34.b": "Nonmedical professional office",
    "4.34.c": "Agency or real estate office",
    "4.34.d": "General office",
    "4.34.e": "Bank or financial institution",
    "4.34.f": "Technical office, research or laboratory",
    "4.35.other": "Other indoor retail or consumer service",
    "4.35.a-1": "Convenience store",
    "4.35.a-2": "Merchandise store",
    "4.35.a-3": "Grocery store",
    "4.35.b": "Craft retail and production shop",
    "4.35.c": "Personal services",
    "4.35.f-1": "Restaurant",
    "4.35.f-2": "Bar",
    "4.35.f-3": "Craft beverage establishment",
    "4.35.f-4": "Food stand or kiosk",
    "4.35.f-5": "Food hall",
    "4.35.g": "Dance hall or nightclub",
    "4.35.h": "Theater",
    "4.35.i-1": "Commercial recreation",
    "4.35.i-2": "Fitness center",
    "4.35.j": "Funeral home",
    "4.35.l": "Animal services",
    "4.35.m": "Indoor auto sales",
    "4.35.o": "Fast or quick-service food",
    "4.35.q-1": "Art or craft studio",
    "4.35.q-2": "Performing arts studio",
    "4.35.r": "Retail bakery",
    "4.35.s": "Cannabis retail store",
    "4.36.other": "Other outdoor retail or consumer service",
    "4.36.a": "Open-lot retail",
    "4.36.b": "Drive-in food service",
    "4.36.c": "Drive-in consumer service",
    "4.36.d": "Outdoor entertainment or recreation",
    "4.36.e": "Drive-in theater",
    "4.36.f": "Outdoor auto sales",
    "4.36.g": "Auto service station",
    "4.36.h": "Car wash",
    "4.36.j": "Temporary outdoor retail or services",
    "4.37.a": "Assembly or packaging only",
    "4.37.b.1": "Clothing production",
    "4.37.b.2": "Food production",
    "4.37.b.3": "Drug production",
    "4.37.b.4": "Electrical, electronic or communications instruments",
    "4.37.b.5": "Engineering or scientific instruments",
    "4.37.b.6": "Jewelry, models, toys and novelties",
    "4.37.b.7": "Nonmetal, non-glass lampshades",
    "4.37.b.8": "Selected leather goods",
    "4.37.b.9": "Medical, dental or optical instruments",
    "4.37.b.10": "Paper or paperboard products",
    "4.37.b.11": "Pens or mechanical pencils",
    "4.37.b.12": "Plaster or papier-mâché products",
    "4.37.b.13": "Office machines or scales",
    "4.37.b.14": "Umbrellas, parasols or canes",
    "4.37.b.15": "Watches, clocks and parts",
    "4.37.c": "Beverage bottling",
    "4.37.d": "Distribution or delivery center",
    "4.37.e": "Laundry or dry-cleaning plant",
    "4.37.f": "Printing, binding or publishing",
    "4.37.g": "Auto body or paint shop",
    "4.37.h": "Auto repair garage",
    "4.37.i": "Food commissary",
    "4.37.j": "Covered wholesale or storage",
    "4.37.k": "Warehouse or cold storage",
    "4.37.l": "Outdoor storage of new materials",
    "4.37.m": "Coal, sand or similar storage",
    "4.37.n": "Cannabis production",
    "4.37.o": "Cannabis delivery operator",
    "4.38.a": "Vehicle dismantling or salvage",
    "4.38.b": "Fat or oil processing",
    "4.38.c": "Enclosed stone cutting or finishing",
    "4.38.d": "Textile mill",
    "4.38.e": "Other industrial production",
    "4.38.e.1": "Acid production",
    "4.38.e.2": "Cement, lime or gypsum production",
    "4.38.e.3": "Explosives or fireworks production",
    "4.38.e.4": "Glue production",
    "4.38.e.5": "Garbage or animal waste processing",
    "4.38.e.6": "Petroleum refining",
    "4.38.e.7": "Ore smelting",
    "4.38.e.8": "Stockyard or slaughterhouse",
    "4.38.f": "Outdoor storage of used building materials",
    "4.38.g": "Outdoor scrap or salvage",
}


def table_status(zone, section):
    """Unmodified §4.30 ONLY. None means there is no such cell, never 'No'."""
    if zone not in COLUMN or section not in TABLE:
        return None
    value = TABLE[section][1][COLUMN[zone]]
    return {"Y": "Yes", "N": "No", "S": "SP", "P": "PB"}[value]


# The compact table deliberately preserves literal cell values. This companion
# lookup distinguishes explicit substitutions from conditions that need facts.
_BB_EXCLUDED = {"4.35.f-2", "4.35.g", "4.36.c", "4.36.g", "4.37.h"}
_IB_LIMITS = {"4.35.a-1", "4.35.a-2", "4.35.b", "4.35.c", "4.35.f-1", "4.35.f-2",
              "4.35.g", "4.35.h", "4.35.i-1", "4.35.j", "4.35.l", "4.35.m",
              "4.35.o", "4.35.q-1", "4.35.q-2", "4.35.r"}
_SHOP_REUSE = {"4.35.a-1", "4.35.a-3", "4.35.c", "4.35.i-2", "4.35.o"}


def _notes(zone, section):
    cell = table_status(zone, section)
    if cell is None:
        return
    if zone == "BA-3" and section not in {"4.31.a", "4.31.b", "4.31.d", "4.31.e", "4.31.g", "4.31.i"}:
        yield "Note 1. Verify a residential building, ≤40% nonresidential floor area, first floor or basement only and no nonresidential accessory parking."
    if section in {"4.31.i", "4.31.1.b"} and zone == "O-1":
        yield "Note 6 excludes this use in O-1."
    if section == "4.31.i" and zone.startswith("C-"):
        yield "Note 7 is linked here but discusses hotels. Confirm lodging-house classification."
    if section == "4.31.1.b" and zone.startswith("C-"):
        if zone == "C-1":
            yield "Note 7 prohibits hotels and motels in C-1."
        elif zone == "C-3A":
            yield "Note 7 allows hotels and motels by right in C-3A."
        elif zone in {"C-3B", "C-1A"}:
            yield "Note 7 does not expressly address this district. Confirm the permit route."
        else:
            yield "Note 7. Check at least 50% of lot area and all vehicle entrances in Harvard Square, Central Square or a Mass Ave district for by-right use. Otherwise review the special permit criteria."
    if section == "4.32.e" and zone == "IA-1":
        yield "Note 8 excludes towers in IA-1."
    if (section.startswith("4.34.") or section == "4.32.f") and zone == "C-3A":
        yield "Note 9 allows this use in C-3A subject to §5.31. Verify the §4.23 limits in residential buildings."
    if section == "4.34.a" and zone in {"C-2A", "C-3", "C-3B"}:
        yield "§4.23 allows limited physician and dentist offices on the first two floors of residential buildings, up to 10% of gross floor area."
    if zone in {"BB-1", "BB-2"}:
        if section in _BB_EXCLUDED:
            yield "Note 13 excludes this use in BB-1 and BB-2."
        elif section.startswith("4.35."):
            yield "§4.27. Check retail caps of 25% of allowed floor area and 12,000 ft² per shop."
        if zone == "BB-1":
            yield "§4.27.2. Only specified housing, accessory parking and green space qualify within 45 ft of Green Street."
    if zone == "OS" and section != "4.33.f.5":
        yield "§4.25. Check public review for uses other than specified park or recreation uses."
        if section in {"4.33.h.1", "4.35.h", "4.35.i-1", "4.36.other", "4.36.d"}:
            yield "Note 11. Review narrow nonprofit theater, boating, golf and ferry exceptions and any special permits."
    if zone.startswith("O-") and cell != "No" and (
            section.startswith("4.35.") or section in {"4.36.a", "4.36.d"}):
        yield "Note 12. Check mixed use, ≤25% of permitted floor area, ground level or below, sidewalk access and any waiver or employee dining exception. O-1 requires a special permit."
    if section == "4.32.b":
        yield "Notes 18, 64–65. Check principal versus accessory parking, no repairs or gasoline, city ownership and §6.25 flexible corridors."
    if section.startswith("4.33.a."):
        yield "Note 19. Check applicable dimensional, sign and parking requirements and statutory protection."
    if section == "4.33.c":
        yield "Note 20. Verify paid services and the separate industrial-use permission for manufacturing."
    if section == "4.33.d.1":
        yield "Note 21. Verify the 25% floor-area limit for related teaching and medical staff office space."
    if section == "4.34.f":
        yield "§4.21.m. Check nonindustrial accessory production limits including 60% of floor area, 50 ft separation from residences and residential districts, and indoor work."
    if section == "4.35.l" and zone.startswith(("B", "O-")):
        yield "Note 29. Keep animals indoors with no noise or odors discernible from adjoining lots."
    if section == "4.37.a":
        yield "Note 33. No manufacturing or processing. Each item may weigh at most 200 lb."
    if section.startswith("4.37.b.") and zone.startswith("I"):
        distance = 50 if zone == "IA-1" else (500 if zone in {"IB", "IB-1"} else 100)
        yield f"Note 34. Control airborne emissions. Check noise, vibration and flashing at {distance} ft."
        if zone in {"IA", "IA-1", "IA-2", "IB-2"}:
            yield "Maximum assembled product weight 200 lb. No rubber coating."
        if section == "4.37.b.10":
            yield "Note 35. Purchased paper or board only. No pulp or waste-paper processing."
    if section == "4.37.g" or (section == "4.37.h" and (zone.startswith("B") or zone == "IA-1")):
        yield "Notes 36–37. Check indoor work requirements."
    if section in {"4.37.l", "4.38.a", "4.38.f", "4.38.g"}:
        yield "Note 38. Verify a 6 ft wall or tight fence."
    if section == "4.37.m":
        yield "Note 39. Verify dust controls and a 6 ft wall or tight fence."
    if section == "4.38.e" and zone.startswith("I"):
        distance = 50 if zone == "IA-1" else (100 if zone in {"IA-2", "IB-2"} else 500)
        yield f"Note 40. Check excluded industries, health and emissions controls and noise, vibration and flashing at {distance} ft."
    if section == "4.38.e.5":
        yield "Note 41. Review the city processing exception."
    if section == "4.38.f":
        yield "Note 42. Check building-code limits on flammable storage."
    if section.startswith("4.33.") and zone == "C-1":
        yield "§§4.54–4.56. Check the separate institutional table using actual activity, overlay location and current use, or a 24-month history if vacant."
    if section == "4.33.b.1":
        yield "Note 44. Verify protected ownership or lease and remaining dimensional, sign and parking rules."
    if section == "4.33.b.5":
        yield "Note 45. Includes facilities described in §4.56.c.4–6."
    if section == "4.33.b.7":
        yield "Note 46. Nonexempt dormitory uses are excluded in O-1 and need Board of Zoning Appeal permission in O-2 and IB."
    if section.startswith("4.33.f."):
        yield "Note 47. Local government includes designated authorities and excludes public schools."
    if section == "4.33.h.2":
        yield "Note 48 includes cultural or ethnic heritage appreciation facilities."
    if section == "4.32.g.1":
        yield "Note 49. Excludes principal, shared-operator and freestanding tower facilities. Check mobile facility findings."
    if section in {"4.35.q-1", "4.35.q-2"} and zone.startswith(("C-", "O-")):
        yield "Note 50. Confirm §4.28 eligibility, three-person limit, exhibitions and the May 1, 1984 building requirement in specified residential districts."
    if section in _IB_LIMITS and zone == "IB-1":
        yield "Note 51. Apply Business B permission and check a mixed building, basement or ground floor, ≤25% of nonparking floor area, direct street access and 10,000 ft² per separate lease."
    if section == "4.38.e" and zone == "IA":
        yield "Note 52. Verify July 1, 1988 use history and §5.34 for continuation or expansion without a new permit."
    if section == "4.33.f.6":
        yield "Note 54. Check the Planning Board relief route and Open Space safeguards."
    if section == "4.33.f.2":
        yield "Note 55. Municipal police and fire stations have an Article 5 and 6 exception."
    if section == "4.32.j":
        yield "Note 57. Check §22.70 wind turbine standards."
    if section in {"4.32.l", "4.35.s", "4.37.n", "4.37.o"}:
        yield "Note 58. Check §11.800 cannabis rules."
    if section in _SHOP_REUSE and zone.startswith("C-"):
        yield "Note 59. Ground story originally built and previously used for nonresidential purposes, with no housing in the two years before filing. Check the tenant-specific permit, ordinarily ten years."
    if section == "4.35.b" and zone.startswith("BA"):
        yield "Note 60. By right at ≤2,500 ft² including storage if equipment causes none of the specified off-site impacts."
    if section == "4.36.j" and zone.startswith("C-"):
        yield "Note 61. No special permit for municipal-owned land."
    if section in {"4.36.other", "4.36.d"} and zone.startswith("BB"):
        yield "Note 62. Review §20.304.5 in Central Square."
    if section == "4.32.n" and zone != "OS":
        yield "Note 63. No more than two qualifying charging systems on one lot."


# Separate use schedules, not additional columns of the §4.30 table.
CORRIDORS = {
    **{z: ("17.703", 422) for z in ("CAM-6", "CAM-10", "CAM-12")},
    **{z: ("17.803", 432) for z in ("MAS-6", "MAS-12", "MAS-12A", "MAS-18")},
}


def _corridor_status(zone, section):
    if section not in TABLE:
        return None
    if section == "4.31.1.a":
        return "PB" if zone in {"CAM-6", "CAM-12"} else "Yes"
    if section == "4.31.1.b":
        return "PB" if zone.startswith("CAM-") else "Review"
    if section == "4.35.b":
        return "Review"
    if section in {"4.31.j", "4.32.b", "4.32.g.1", "4.32.g.2", "4.32.j",
                   "4.33.f.4", "4.33.h.4", "4.35.l", "4.35.other", "4.36.d"}:
        return "PB"
    if section.startswith(("4.31.", "4.33.", "4.34.", "4.35.")) or section in {
            "4.32.a", "4.32.f", "4.32.k", "4.32.l", "4.32.m", "4.32.n", "4.36.a", "4.36.j", "4.37.o"}:
        return "Yes"
    return "No" if table_status("BB", section) == "No" else "PB"


def _corridor_notes(zone, section):
    value = _corridor_status(zone, section)
    if value is None:
        return
    rule = "§" + CORRIDORS[zone][0]
    if section == "4.35.b":
        yield "By right at ≤2,500 ft² including storage with no specified off-site effects. Otherwise check a Planning Board permit."
    if section == "4.31.1.a" and zone.startswith("CAM-"):
        yield "By right only in CAM-10. Other Cambridge Street districts require a Planning Board permit."
    if section == "4.31.1.b" and zone.startswith("MAS-"):
        yield "By right in PUD-POR. In MAS-12 south of Shepard and Wendell, check 50% lot area and every vehicle entry in MAS-12 or a Planning Board permit. The BB fallback excludes other hotels."
    if section == "4.32.b":
        yield "Exclude accessory parking. Check site standards and applicable law. No vehicle service or fuel sales."
    if section == "4.32.j":
        yield "Check §22.70 wind turbine standards."
    if value == "PB" and section in {"4.36.c", "4.36.g", "4.36.other", "4.37.h"}:
        yield "The Business B fallback requires compatibility and district-purpose findings."
    if section.startswith(("4.33.", "4.35.")) or section in {"4.32.f", "4.34.a", "4.34.b", "4.34.c"}:
        yield f"{rule}.3 lists this as a ground-story active use. Separate permit requirements still apply."
    elif value != "No":
        yield f"Counting this as a ground-story active use needs a separate Planning Board finding under {rule}.3."
    if section.startswith("4.35.") and zone.startswith("CAM-"):
        yield "§17.703.4 requires a Planning Board permit for formula businesses."
    if section in {"4.32.l", "4.35.s", "4.37.o"}:
        yield "Check §11.800 cannabis standards."


def table_notes(zone, section):
    """Short exception guidance for the base table lookup."""
    notes = _corridor_notes if zone in CORRIDORS else _notes
    return " ".join(notes(zone, section))


def _default_status(zone, section):
    """District permission after clear substitutions. See notes for conditional cases."""
    if zone in CORRIDORS:
        return _corridor_status(zone, section)
    value = table_status(zone, section)
    if value is None:
        return None
    if zone == "O-1" and section in {"4.31.i", "4.31.1.b"}:
        return "No"
    if zone == "C-1" and section == "4.31.1.b":
        return "No"
    if zone == "C-3A" and section == "4.31.1.b":
        return "Yes"
    if zone in {"BB-1", "BB-2"} and section in _BB_EXCLUDED:
        return "No"
    if section == "4.33.b.7" and zone in {"O-1", "O-2"}:
        return "Review"  # Statutory exemption is an independent fact.
    if zone == "C-1" and section.startswith("4.33."):
        return "Review"
    if zone == "O-1" and value == "Yes" and (section.startswith("4.35.") or section in {"4.36.a", "4.36.d"}):
        return "SP"
    if zone == "C-3A" and (section.startswith("4.34.") or section == "4.32.f"):
        return "Review"
    if ((zone in {"C-2A", "C-3", "C-3B"} and section == "4.34.a")
            or (zone == "OS" and section in {"4.33.h.1", "4.35.h", "4.35.i-1"})
            or (section == "4.32.b" and value != "Yes")
            or (section == "4.31.1.b" and zone.startswith("C-"))
            or (section == "4.31.i" and zone.startswith("C-"))
            or (section == "4.35.b" and zone.startswith("BA"))
            or (section == "4.36.j" and zone.startswith("C-"))
            or (section == "4.38.e.5")
            or (zone == "IB-1" and section in _IB_LIMITS)):
        return "Review"
    return value


def use_status(zone, section, facts=None):
    """District permission. Supply verified facts for selected conditional routes.

    A Yes only answers this use question. Building limits, secondary activities,
    overlays, prior rights and conditions on an approval remain separate tests.
    """
    base = _default_status(zone, section)
    if base is None or not facts:
        return base
    if zone == "C-1" and section.startswith("4.33."):
        return institutional_status(facts.get("institutional_category"), facts.get("inside"),
                                    facts.get("lot_status"), facts.get("same_category"),
                                    facts.get("fewer_impacts")) or base
    if section == "4.31.1.b":
        mass = zone in CORRIDORS and zone.startswith("MAS-")
        if mass:
            if facts.get("in_porter_pud") is True:
                return "Yes"
            if facts.get("in_porter_pud") is not False:
                return base
            if zone != "MAS-12" or facts.get("south_shepard_wendell") is False:
                return "No"
            if facts.get("south_shepard_wendell") is not True:
                return base
        if mass or zone in {"C-2", "C-2A", "C-2B", "C-3"}:
            percent = facts.get("eligible_area_pct")
            entries = facts.get("all_vehicle_entries")
            if (percent is not None and percent < 50) or entries is False:
                return "PB" if mass else "SP"
            if percent is not None and percent >= 50 and entries is True:
                return "Yes"
    if section in _SHOP_REUSE and zone in COLUMNS[1]:
        if any(facts.get(key) is False for key in (
                "ground_story", "originally_nonresidential", "prior_nonresidential",
                "no_housing_two_years")):
            return "No"  # This specific §4.40(59) reuse route fails.
    if section == "4.35.b" and (zone.startswith("BA") or zone in CORRIDORS):
        area = facts.get("shop_gfa_including_storage")
        impacts = facts.get("offsite_equipment_impacts")
        if (area is not None and area > 2500) or impacts is True:
            return "PB" if zone in CORRIDORS else "SP"
        if area is not None and 0 < area <= 2500 and impacts is False:
            return "Yes"
    if section == "4.36.j" and zone in COLUMNS[1]:
        if type(facts.get("municipal_land")) is bool:
            return "Yes" if facts["municipal_land"] else "SP"
    if section == "4.32.b" and zone in COLUMN and facts.get("city_owned") is True:
        return "Yes"
    if section == "4.32.n" and zone in COLUMN and (facts.get("charging_systems") or 0) > 2:
        return "No"
    if section == "4.38.e.5" and facts.get("city_processing") is False:
        return "No"
    return base


# §4.56 has six columns. For both locations, in order, check residential,
# other and institutional lot history under §4.55.1. Retain footnotes as
# separate outcomes because some "No" cells have a BZA path.
_INSTITUTIONAL = {
    "YYYYYY": "a.1 a.2 a.3 a.4 a.5 b c.1 g.6 h",
    "4SYNS5": "c.2 c.7 d.2 e.2 e.3 e.4 e.6 e.7 g.2 g.3 i.1",
    "4SSNNN": "c.3 c.5 d.1 e.1 g.4",
    "4SSNN6": "c.4 c.8 e.5 f.2 g.1",
    "4SYNN6": "c.6",
    "4YYNS5": "f.1 i.2",
    "4YY4YY": "g.5",
    "4YYNYY": "i.3",
    "4SSNS5": "i.4",
}
INSTITUTIONAL = {cat: row for row, cats in _INSTITUTIONAL.items() for cat in cats.split()}


def institutional_status(category, inside, lot_status, same_category=None, fewer_impacts=None):
    """Cell for a new/expanded C-1 institutional use. Inputs must be established.

    lot_status can be an iterable if multiple §4.55.1 classifications apply.
    Use the most restrictive. 'SP4' indicates housing replacement/relocation.
    'SP5' and 'No6' preserve conditional paths where evidence is absent.
    """
    if category not in INSTITUTIONAL or type(inside) is not bool or not lot_status:
        return None
    statuses = [lot_status] if isinstance(lot_status, int) else lot_status
    results = []
    for status in statuses:
        if type(status) is not int or status not in (1, 2, 3):
            return None
        cell = INSTITUTIONAL[category][status - 1 + (0 if inside else 3)]
        if cell == "5":
            if same_category is True:
                cell = "Y"
            elif same_category is False and fewer_impacts is not None:
                cell = "S" if fewer_impacts else "N"
        if cell == "6":
            if same_category is True or fewer_impacts is True:
                cell = "S"
            elif same_category is False and fewer_impacts is False:
                cell = "N"
        results.append(cell)
    if not results:
        return None
    cell = max(results, key="YS546N".index)
    return {"Y": "Yes", "N": "No", "S": "SP", "4": "SP4", "5": "SP5", "6": "No6"}[cell]


# §4.30 categories screened against the July 2026 CDD USE_DESCRI field.
# Keep codes as strings. One CDD class can cover many ordinance uses.
DWELLINGS = {
    "101": ("4.31.a", "One-family"),
    "1014": ("4.31.a", "Home + extra unit"),
    "104": ("4.31.b", "Two-family"),
    "105": ("4.31.g", "Three-family"),
    "111": ("4.31.g", "4–8 apartments"),
    "112": ("4.31.g", "9+ apartments"),
    "1091": ("4.31.a", "One-family homes"),
    "1094": ("4.31.b", "Two-family homes"),
    "1095": ("4.31.g", "Three-family homes"),
    "1098": ("4.31.g", "4–8 unit buildings"),
    "114": ("4.31.g", "Affordable apartments"),
}
CDD = {
    **DWELLINGS,
    "300": ("4.31.1.b", "Hotel"),
    "336": ("4.32.b", "Parking garage"),
    "337": ("4.32.b", "Parking lot"),
    "430": ("4.32.g.1", "Phone exchange"),
    "424": ("4.32.g.2", "Utility station"),
    "422": ("4.32.g.3", "Power plant"),
    "960": ("4.33.a.1", "Religious use"),
    "9600": ("4.33.a.1", "Church"),
    "140": ("4.33.b.2", "Child care"),
    "304": ("4.33.d.3", "Nursing home"),
    "920": ("4.33.f.5", "Parkland"),
    "953": ("4.33.h.3", "Cemetery"),
    "340": ("4.34.d", "General office"),
    "341": ("4.34.e", "Bank"),
    "342": ("4.34.a", "Medical office"),
    "343": ("4.34.d", "Office condo"),
    "346": ("4.34.d", "Investment office"),
    "404": ("4.34.f", "Research facility"),
    "324": ("4.35.a-3", "Supermarket"),
    "362": ("4.35.h", "Theater"),
    "334": ("4.36.g", "Gas station"),
    "332": ("4.37.h", "Auto repair"),
    "316": ("4.37.k", "Warehouse"),
    "401": ("4.37.k", "Warehouse"),
}
# Filter out combinations where the mapped label and CDD general use conflict.
UNCERTAIN = {
    "121": ("Lodging or care", "§§4.31.i, 4.33.d", 62,
            "Check lodging-house, assisted living and institutional definitions, tenancy and services."),
    "113": ("Assisted living", "§§4.31.e, 4.33.d", 62,
            "Identify independent housing, congregate housing and any care facility separately."),
    "302": ("Inn or resort", "§4.31.1", 62, "Check tourist-house versus hotel classification and the number of rooms."),
    "9421": ("College housing", "§4.33.b.7", 63, "Check dormitory status, statutory protection and §4.40 note 46."),
    "345": ("Retail and office", "§§4.34–4.35", 64, "Check each tenant’s use. Verify the storefront area and the floor it occupies."),
    "406": ("Technology", "§§4.34.f, 4.37", 65,
            "Identify lab, office, production and retail space separately. §4.21.m limits accessory manufacturing."),
    "325": ("Retail store", "§4.35", 65, "Confirm convenience, grocery, merchandise or another retail category."),
    "326": ("Food service", "§4.35.f, o", 65,
            "Distinguish a restaurant from fast service, food hall, kiosk or bar. Check §11.30 for fast service."),
    "327": ("Retail condo", "§4.35", 65, "Determine what each shop sells and whether each is a principal use."),
    "323": ("Shopping center", "§4.35", 65, "Identify each shop or other principal use and the area it occupies."),
    "330": ("Auto sales", "§§4.35.m, 4.36.f", 65, "Identify indoor versus outdoor sales and any repair business."),
    "955": ("Health care", "§§4.33.d, 4.34.a", 64, "Distinguish hospital, clinic and medical office. Check affiliation and accessory use."),
    "957": ("Charitable services", "§4.33", 63, "Check social service center, other institutional or religious use."),
    "975": ("Transit or rail", "§4.32", 62, "Determine station, freight or track use and public-agency status."),
    "400": ("Manufacturing", "§§4.37–4.38", 66, "Confirm product, process, weight, emissions and any prohibited industrial category."),
    "407": ("Clean manufacturing", "§§4.37–4.38", 66, "Identify the product and process. The assessment label does not establish light industry."),
    "995": ("Private open space", "§§4.25, 4.33.f", 57, "Check the easement, ownership and public recreation rights."),
    "353": ("Fraternal organization", "§4.33.b, h", 63, "Distinguish a meeting hall from a residence."),
}

# The named districts in §4.54 include land outside Residence C-1. A contact
# alone does not establish institutional ownership or the legal lot boundary.
IUR_NAMES = {
    "Harvard, Radcliffe, Lesley", "Harvard University", "Episcopal Divinity School",
    "Observatory Hill", "Mount Auburn Hospital", "Shady Hill School and BB&N School",
    "Matignon School", "Cambridge Street Health Center", "Massachusetts Institute of Technology", "MIT",
}
ALIASES = {
    "Mixed Use Residential": "MXR",
    "Eastern Cambridge Housing Overlay (ECHO)": "ECHO",
    "East Cambridge Community Enhancement (ECCE)": "ECCE",
    "Hammond and Gorham Streets Transition": "Hammond and Gorham",
    "Kirkland Place Transition": "Kirkland",
    "Concord Avenue Parkway Subdistrict": "Concord",
    "Concord Ave. Parkway Subdistrict": "Concord",
    "Mass and Main Residential Mixed Income Subdistrict": "Mass and Main",
}


def overlay_types(p):
    """Expand compound GIS labels and deduplicate across both source layers."""
    tags = set()
    for label in [*p.get("overlays", ()), *p.get("pud", ())]:
        for part in label.split("/"):
            part = part.strip()
            if part:
                tags.add("Institutional" if part in IUR_NAMES else ALIASES.get(part, part))
    if "Concord" in tags:
        tags.add("Parkway")
    if "Mass and Main" in tags or p.get("zone") == "SD-7":
        tags.add("Central Square")
    return tags


def may_override(p):
    """Could a mapped provision materially change an ordinary base comparison?"""
    tags = overlay_types(p)
    tags.discard("Basement Housing")  # Optional permit for a specific conversion only.
    if p.get("residential"):
        tags.discard("MXR")
    if _small_home(p):
        tags -= {"Parkway", "Concord"}
    if p.get("residential") or p.get("use") in {"Office", "Commercial", "Industrial", "Hotel", "Vacant"}:
        tags.discard("Institutional")
    return bool(tags)


def dimension_zone(p):
    """Incorporation of residential C-1 standards in §§17.24, 17.94 and 17.104."""
    if p.get("residential") and p.get("zone") in {"SD-2", "SD-9", "SD-10(F)", "SD-10(H)"}:
        return "C-1"
    return p.get("zone")


def check(key, label, status, actual, required, detail, cite, page):
    return dict(key=key, label=label, status=status, actual=actual, required=required,
                detail=detail, cite=cite, page=page)


def use_check(status, actual, required, detail, cite, page):
    return check("use", "Principal use", status, actual, required, detail, cite, page)


def _cell(value, title, section, zone, reference="", page=None):
    reference = reference or "§" + section
    page = page or TABLE[section][0]
    if value == "Yes":
        return use_check("pass", title, "Listed by right",
                         f"{zone} lists this principal use by right. Confirm occupancy and any secondary uses.",
                         reference, page)
    if value == "No":
        return use_check("flag", title, "Excluded in table",
                         f"{zone} excludes this principal use. Check accessory use, lawful continuation, relief or a permitted conversion.",
                         reference, page)
    if value in {"SP", "PB"}:
        board = "Planning Board" if value == "PB" else "Board of Zoning Appeal"
        return use_check("review", title, "Special permit",
                         f"Check the {board} decision and its conditions, or evidence of a protected prior use.",
                         reference, page)
    return use_check("review", title, "Verify use",
                     "Match the occupancy and district to the use rules. No ordinary table cell applies.",
                     reference, page)


def _conditions(zone, section, title):
    """Apply the footnotes material to the screened CDD uses, preserving uncertainty."""
    def need(required, detail, rule, page):
        return use_check("review", title, required, detail, rule, page)

    if section == "4.31.1.b":
        if zone in {"C-1", "O-1"}:
            return _cell("No", title, section, zone, "§4.40 notes 6–7", 69)
        if zone == "C-3A":
            return _cell("Yes", title, section, zone, "§4.40 note 7(b)", 69)
        if zone in {"C-2", "C-2A", "C-2B", "C-3"}:
            return need("Hotel location", "Check at least 50% lot area and every vehicle entrance in Harvard Square, Central Square or a Mass Ave district. Otherwise check the Board of Zoning Appeal permit.", "§4.40 note 7", 69)
        if zone in {"C-1A", "C-3B"}:
            return need("Confirm permit", "The table shows a special permit but note 7 does not expressly address this district. Confirm with Inspectional Services.", "§4.31.1.b, §4.40 note 7", 69)
    if section.startswith("4.34.") and zone.startswith("C-"):
        if zone == "C-3A":
            return need("Office conditions", "Check the §5.31 limits and §4.23 for up to 40% of residential building floor area for business and professional offices, excluding technical offices.", "§4.40 note 9, §4.23", 70)
        if section == "4.34.a" and zone in {"C-2A", "C-3", "C-3B"}:
            return need("Medical exception", "A physician or dentist may use up to 10% of a residential building on its first or second floor. Confirm the practitioner and floor area.", "§4.23", 56)
    if section == "4.32.b":
        return need(f"Table · {table_status(zone, section)}", "Distinguish accessory from principal parking, confirm city ownership and flexible corridor eligibility. Check any required permit and exclude service or fuel sales.", "§4.32.b, §4.40 notes 18, 64–65", 62)
    if section == "4.32.g.2":
        return need("Utility subtype", "Verify substation, transformer, pump or gas regulator use. The table generally calls for a Board of Zoning Appeal permit outside Open Space.", "§4.32.g.2", 62)
    if section == "4.37.h" and zone in {"BB-1", "BB-2"}:
        return _cell("No", title, section, zone, "§4.40 note 13", 71)
    if section == "4.36.g" and zone in {"BB-1", "BB-2"}:
        return _cell("No", title, section, zone, "§4.40 note 13", 71)
    if section == "4.37.h" and (zone.startswith("B") or zone == "IA-1"):
        return need(f"Table · {table_status(zone, section)}", "Confirm indoor repair work, the separate body-shop rules and any required Board of Zoning Appeal permit.", "§4.37.h, §4.40 note 37", 72)
    if section in _SHOP_REUSE and zone in COLUMNS[1]:
        return need("Tenant permit", "Check a Board of Zoning Appeal permit for this tenant, ordinarily ten years. Verify ground-story space built and previously used for nonresidential purposes, with no housing in the two years before filing.", "§4.40 note 59", 75)
    if section.startswith("4.35.") and zone.startswith("O-"):
        return need("Office district retail", "Confirm other office or residential uses, 25% of permitted floor area, sidewalk access and ground or lower floor. Check O-1 permit and any Board of Zoning Appeal modification.", "§4.40 note 12", 70)
    if section.startswith("4.35.") and zone in {"BB-1", "BB-2"}:
        return need("Retail limits", "Combined retail may occupy up to 25% of permitted floor area, with at most 12,000 ft² per shop. Check Green Street restrictions in BB-1.", "§4.27", 57)
    if section == "4.35.h" and zone == "IB-1":
        return need("Theater limits", "Check a mixed building, street access, ground or basement location, 25% floor-area limit excluding parking and 10,000 ft² per separately leased space.", "§4.40 note 51", 74)
    if zone == "BA-3" and section not in {"4.31.a", "4.31.b", "4.31.d", "4.31.e", "4.31.g", "4.31.i"}:
        return need(f"Table · {table_status(zone, section)}", "Nonresidential uses require a residential building, ≤40% of floor area, first floor or basement and no accessory parking. Check the underlying permission too.", "§4.40 note 1", 69)
    if zone == "OS" and section != "4.33.f.5":
        if section == "4.35.h" or section.startswith("4.33."):
            return need("Open Space review", "Check §4.25 public review, statutory protection and the limited exceptions for nonprofit public gatherings and recreation.", "§4.25, §4.40 note 11", 57)
    return None


# Special Districts adopt these *use* tables before local changes. SD-8A
# borrows IA-1 uses even though it starts from C-1A dimensions.
SPECIAL = {
    "SD-1": ("IA-1", "17.12", 379),
    "SD-2": ("C-1", "17.23", 383),
    "SD-3": (None, "17.32", 384),
    "SD-4": ("O-2", "17.41", 390),
    "SD-4A": ("O-2", "17.41", 390),
    "SD-5": ("O-2", "17.52", 395),
    "SD-6": ("C-3", "17.62", 396),
    "SD-7": ("BB", "17.71–17.72", 398),
    "SD-8": ("IA-1", "17.81.2", 399),
    "SD-8A": ("IA-1", "17.82.2", 401),
    "SD-9": ("C-1", "17.93–17.95", 404),
    "SD-10(F)": ("C-1", "17.103–17.105", 407),
    "SD-10(H)": ("C-1", "17.103–17.105", 407),
    "SD-11": ("O-2", "17.202", 410),
    "SD-12": ("C-2B", "17.301–17.303", 411),
    "SD-13": ("C-2", "17.402", 415),
    "SD-14": ("C-1", "17.503–17.505", 416),
    "SD-15": ("IB", "17.603", 420),
}


def _special(zone, section, title):
    base, rule, page = SPECIAL[zone]
    reference = f"§{rule}, §{section}"

    def result(value):
        return _cell(value, title, section, zone, reference, page)

    def verify(detail):
        return use_check("review", title, "Special district", detail, "§" + rule, page)

    if zone == "SD-3":
        if section.startswith(("4.34.", "4.33.")):
            return result("Yes")
        return verify("Check the district list and residential cross-reference. Most listed retail premises have a 1,200 ft² limit, with a single larger grocery exception.")
    if section == "4.32.b" and zone in {"SD-1", "SD-5", "SD-6", "SD-7", "SD-8", "SD-8A", "SD-11"}:
        return verify("Principal car parking is excluded. Distinguish accessory parking and verify any preexisting use.")
    if section == "4.31.1.b":
        if zone == "SD-1":
            return result("SP")
        if zone == "SD-6":
            return result("No")
    if zone == "SD-2" and section in {"4.34.a", "4.34.b", "4.34.c", "4.34.d"}:
        return verify("Check the September 1, 1998 nonresidential building test and current use. For vacancy, check five years of residential history.")
    if zone in {"SD-9", "SD-10(F)", "SD-10(H)"} and not section.startswith("4.31."):
        return verify("Use variances are barred. Check qualifying prior nonresidential occupancy, floor area and continuity. Office reuse of vacant space needs a five-year housing history.")
    if zone in {"SD-5", "SD-11"} and section.startswith("4.35.a"):
        return verify("Check the O-2 building mix and the smaller of 10% of building floor area or 25,000 ft² for the additional retail route.")
    if zone in {"SD-8", "SD-8A"} and section.startswith("4.35."):
        if zone == "SD-8A" and section in {"4.35.a-1", "4.35.b", "4.35.c", "4.35.f-1"}:
            return verify("Check a mixed building, basement or first floor, 25% floor-area maximum and at most 2,500 ft² per establishment.")
        return verify("Only listed retail exceptions apply. Check the exact use and any separate interim-use approval.")
    if zone in {"SD-12", "SD-14"} and section.startswith("4.33."):
        return verify("Verify the applicable site plan, subdistrict, dormitory provision and restrictions on institutional uses.")
    if zone == "SD-13" and section == "4.32.g.3":
        return verify("Power generation is listed by right in structures existing on October 27, 2003. Check a Planning Board permit for a new structure.")
    condition = _conditions(base, section, title)
    return condition or result(table_status(base, section))


def _campus_district(zone, section, title):
    if zone == "NP":
        if section.startswith("4.34."):
            return use_check("review", title, "Prior use",
                             "Check the June 1, 2001 building date and existing use or vacancy history. Office additions face a 10% ceiling and 1.0 floor area ratio. Banks have another limited route.",
                             "§16.21.2–3", 373)
        if section.startswith("4.35."):
            return use_check("review", title, "Retail conditions",
                             "Check listed uses, street frontage, first floor and a 10% floor-area ceiling excluding parking. Review any approved development plan separately.", "§16.21.3", 374)
        if section in {"4.31.a", "4.31.b", "4.31.d", "4.31.e", "4.31.g"}:
            return _cell("Yes", title, section, zone, "§16.21.1", 373)
        return use_check("review", title, "North Point list",
                         "Confirm the district use list and whether the project follows an approved North Point development plan.", "§§16.21, 13.70", 373)
    mxd = zone in {"ASD", "MXD"}
    rule, page = ("§14.21", 336) if mxd else ("§15.21", 362)
    listed = {"4.31.g", "4.31.1.b", "4.35.a-3", "4.35.h", "4.33.f.5"}
    if mxd:
        listed.update({"4.32.b", "4.32.g.2", "4.33.a.1"})
    else:
        listed.update({"4.31.a", "4.31.b", "4.31.d", "4.36.g"})
    if section in listed or section.startswith("4.34."):
        return _cell("Yes", title, section, zone, rule, page)
    return use_check("review", title, "District use list",
                     "Verify the dedicated district list, any accessory-use limits, environmental standards and approved plan.", rule, page)


def _corridor(zone, section, title, tags):
    number, page = CORRIDORS[zone]
    rule = "§" + number
    value = use_status(zone, section)
    if section == "4.31.1.b" and zone.startswith("MAS-"):
        return use_check("review", title, "Porter Square" if "PUD-POR" in tags else "Hotel location",
                         "Check whether the hotel is in PUD-POR, where it is listed by right. The separate MAS-12 route is south of Shepard and Wendell, with a 50% lot and all vehicle-entry test or a Planning Board permit.", rule + ".1–2", page)
    if section == "4.32.b":
        return use_check("review", title, "Principal parking",
                         "Verify accessory status. Principal parking requires Planning Board permission, no servicing or fuel sales, and site-plan compliance.", rule + ".2", page + 1)
    if section in {"4.37.h", "4.36.g"}:
        return use_check("review", title, "Conditional use",
                         "Check a Planning Board permit and compatibility findings under the Business B fallback.", rule + ".2", page + 1)
    suffix = {"Yes": ".1", "PB": ".2"}.get(value, ".1–2")
    return _cell(value, title, section, zone, rule + suffix, page + (value == "PB"))


def _institutional(p, tags):
    zone, title = p.get("zone", ""), p.get("use", "")
    if zone == "C-1":
        inside = "Institutional" in tags
        location = "Overlay contact" if inside else "No mapped contact"
        code = p.get("code")
        category = {"960": "a.1", "9600": "a.1", "140": "c.1",
                    "920": "g.5", "304": "e.3", "953": "i.3", "9421": "c.8"}.get(code)
        if category:
            activity = {"a.1": "Place of worship", "c.1": "Child care", "g.5": "Public park",
                        "e.3": "Nursing home", "i.3": "Cemetery", "c.8": "Dormitory"}[category]
            cells = [institutional_status(category, inside, n) for n in (1, 2, 3)]
            if set(cells) == {"Yes"}:
                detail = "Listed for any lot history if this activity qualifies. Confirm the actual use, statutory protection and secondary activities."
            else:
                detail = ("If this classification and boundary hold, for prior housing, other use or an institution respectively, "
                          + " / ".join(cells) + ". Use the strictest result and check 24 months if vacant. ")
                if "SP4" in cells:
                    detail += "SP4 requires a permit, replacement housing and relocation."
                if "SP5" in cells:
                    detail += " SP5 allows same-category reuse or a permit for fewer impacts."
                if "No6" in cells:
                    detail += "No6 has a permit exception for the same category or fewer impacts."
            page = 77 if category.startswith("a") else (79 if category.startswith(("i", "g")) else 78)
            return use_check("review", activity, location, detail, "§4.56." + category, page)
        if title in {"Education", "Higher Education", "Education Residential"}:
            detail = ("For a new or expanded use verify educational protection first. "
                      "If unprotected, confirm the facility and lot status. ")
            detail += ("A nonexempt dormitory here needs a Board of Zoning Appeal permit and housing replacement if residential use is displaced."
                       if inside else "A nonexempt dormitory here needs the narrow prior-institution exception in note 6.")
        else:
            detail = ("Check the precise institutional category and the most restrictive current or recent lot status. "
                      "For vacant land look back 24 months. Check replacement housing if units would be lost.")
        return use_check("review", title, location, detail, "§§4.54–4.57", 77)
    if zone == "OS":
        return use_check("review", title, "Open Space review",
                         "Verify statutory protection and §4.25 public review for non-park activity. A tax exemption alone cannot establish zoning permission.", "§§4.25, 4.33", 57)
    if title in {"Education", "Higher Education", "Education Residential"}:
        return use_check("review", title, "Educational use",
                         "Match the actual use, ownership or lease and statutory protection. Check dormitory and research uses separately.", "§4.33.b–c, §4.40 notes 44–46", 63)
    return use_check("review", title, "Institutional class",
                     "Identify the operating entity and actual activity. City departments, public schools, public agencies and private providers have separate rows.", "§4.33, §4.40 note 47", 64)


def _principal(p, tags):
    zone, code, title = p.get("zone"), p.get("code"), p.get("use")
    if not zone or not code or not title:
        return use_check("review", title or "Unknown", "District and use",
                         "Match the district and current principal activity to the zoning table.", "§§4.11–4.13", 53)
    if p.get("general") == "Vacant" or title == "Vacant":
        return use_check("review" if p.get("built") else "info", "Vacant class", "Verify occupancy",
                         "The land-use layer reports vacancy. Check current activity before testing a proposed or existing use.", "§4.11", 53)
    if p.get("mixed") or title in {"Residential with Ground Floor Commercial", "Office/R&D with Retail"}:
        detail = ("Check every tenant and floor. Extra sales, programs, food or entertainment tied to a permitted nonresidential use "
                  "may qualify at ≤25% of its floor area or weekly hours. Verify loading, parking, signs and licensing.")
        if zone.startswith("C-"):
            detail = "For storefronts, verify the business, original nonresidential fit-out and occupancy, two-year housing history and any tenant-specific permit."
        actual = {"Residential with Ground Floor Commercial": "Homes + storefront",
                  "Education with Commercial": "School + business",
                  "Office/R&D with Retail": "Office or lab + shop",
                  "Office/R&D": "Office or lab"}.get(title, "Homes + business")
        return use_check("review", actual, "Check each use", detail, "§§4.11, 4.210, 4.40 note 59", 75 if zone.startswith("C-") else 60)
    if title in {"Higher Education", "Education", "Government", "Education Residential"} or (
        zone == "C-1" and code in {"960", "9600", "140", "920", "304", "953", "955", "957"}):
        return _institutional(p, tags)
    if code == "1014":
        return use_check("review", "Home + extra unit", "Accessory apartment",
                         "Where residences are allowed, verify a unit inside a detached one- or two-family home, common ownership, separate kitchen and bath, and one household.", "§§2.000, 4.22", 56)
    if code in UNCERTAIN:
        actual, cite, page, detail = UNCERTAIN[code]
        if code == "325" and zone in CORRIDORS:
            detail = "The corridor lists ordinary shops by right. Verify the tenant, any craft production and any formula-business restrictions."
            cite, page = ("§17.703", 422) if zone.startswith("CAM-") else ("§17.803", 432)
        elif code in {"325", "326", "327", "345"} and zone.startswith("C-"):
            detail = "Some grocers, convenience stores, services, gyms and quick-service food businesses may qualify for a tenant-specific permit. Check the exact tenant, ground story, original fit-out and two-year housing history."
            cite, page = "§4.35, §4.40 note 59", 75
        return use_check("review", actual, "Verify category", detail, cite, page)
    if code in {"340", "346"} and title == "Office/R&D":
        return use_check("review", "Office or lab", "Verify activity",
                         "The land-use code suggests office space. Check research and production separately against the technical office and accessory production rules.",
                         "§§4.21.m, 4.34.d–f", 65)
    if code not in CDD:
        return use_check("review", title, "Use not identified",
                         "Check current occupancy and all principal and accessory activities. The land-use code alone does not select one zoning row.", "§§4.11–4.13", 53)
    section, actual = CDD[code]
    if code in DWELLINGS:
        units = p.get("units")
        limits = {"101": (1, 1), "104": (2, 2), "105": (3, 3), "111": (4, 8), "112": (9, float("inf"))}
        if code in limits and units is not None and not limits[code][0] <= units <= limits[code][1]:
            return use_check("review", actual, f"{units} recorded units",
                             "The land-use class and unit count conflict. Verify occupancy before choosing a dwelling type.", "§4.31", 62)
        if title != "Residential" or p.get("built") is False:
            return use_check("review", actual, "Confirm dwelling",
                             "The dwelling classification needs a matching building and residential use record.", "§4.31", 62)
    if zone in CORRIDORS:
        return _corridor(zone, section, actual, tags)
    if zone in {"ASD", "MXD", "CRDD", "NP"}:
        return _campus_district(zone, section, actual)
    if zone in SPECIAL:
        return _special(zone, section, actual)
    if zone not in COLUMN:
        return use_check("review", actual, "Check district",
                         "Resolve the district before selecting a use table.", "§3.11", 49)
    if "Central Square" in tags and section in {"4.36.b", "4.36.f", "4.36.g", "4.36.h"}:
        return use_check("review", actual, "Excluded in overlay",
                         "Central Square excludes these outdoor automotive and drive-in activities. Confirm boundaries and any protected prior use.", "§20.304.5(2)", 534)
    if "AOD-Q" in tags:
        if section == "4.37.k" and zone == "IB-2":
            return use_check("review", actual, "Confirm operations",
                             "Storage warehouses are listed. A distribution center, parcel delivery center or delivery warehouse needs Planning Board permission in this part of IB-2.",
                             "§§4.37.d, k, 20.1100.4.2", 559)
        if section.startswith(("4.33.b.", "4.33.d.", "4.33.e.", "4.33.f.", "4.33.g", "4.33.h.", "4.35.")):
            return use_check("review", actual, "Added use",
                             "The Quadrangle lists this use by right. Verify boundaries, neighborhood-use rules and any applicable approval conditions.",
                             "§20.1100.4.1", 559)
        if section == "4.32.b":
            return use_check("review", actual, "Principal parking",
                             "Confirm principal versus accessory status. Where principal parking is otherwise unavailable, check the planned development permit and site standards.",
                             "§20.1100.4.3.1", 560)
        if table_status(zone, section) in {"SP", "PB"}:
            return use_check("review", actual, "Special permit",
                             "Verify the use category and boundary. In the Quadrangle the Planning Board decides special permits, including those required by the base district.",
                             "§20.1100.3.2, §" + section, 558)
        if table_status(zone, section) == "No" and table_status("BB", section) in {"Yes", "SP", "PB"}:
            return use_check("review", actual, "Planning Board",
                             "Check the special permit route for a use listed in Business B. Verify the boundary and consistency with Quadrangle goals.",
                             "§20.1100.4.3.2", 560)
    outcome = _conditions(zone, section, actual)
    return outcome or _cell(table_status(zone, section), actual, section, zone)


# Applicability and district controls for which a lot polygon cannot establish
# the rule alone. Keep plan-wide limits separate from individual lot thresholds.
DISTRICT_CHECKS = {
    "SD-1": ("§17.13", 379, "O’Brien Highway",
             "Check 1.5 nonresidential floor area ratio, 3 ft along the highway except buildings existing May 1, 1989, and 20 ft landscaped toward C-1 for nonresidential portions. Height steps from 35 to 85 or 120 ft by location."),
    "SD-2": ("§§17.23–17.24", 383, "Linear Park",
             "C-1 dimensions apply with 0.5 nonresidential floor area ratio. Check conversions covering at least half the lot for an existing open-space exception and paving removal."),
    "SD-3": ("§§17.33–17.35", 385, "Alewife",
             "The district shares 782,500 ft² with exclusions. Verify 25 ft on Alewife Brook Parkway or Whittemore, 50 ft on Rindge or beside parks or Open Space, new wall formulas and pooled open space."),
    "SD-4": ("§§17.42–17.46", 390, "Wetlands and phasing",
             "Check phased district caps of 900,000 ft² plus 400,000 ft² for structured parking, permanent natural areas and restoration. A yard waiver cannot remove the Parkway front yard."),
    "SD-4A": ("§17.42", 390, "Alewife",
              "Verify O-2 standards, 1.14 nonresidential floor area ratio or 1.5 for dormitories, and any height or yard permit. The Parkway front yard cannot be waived under this section."),
    "SD-5": ("§17.53", 395, "Memorial Drive",
             "Check 1.25 nonresidential floor area ratio, up to 2.0 for dormitories with a permit. Allow 25 ft along Memorial Drive, including underground. Verify the rail-side existing building exception."),
    "SD-6": ("§17.63", 397, "Fort Washington",
             "No minimum yards. Locate the Reardon Street projection for the 60 or 100 ft line. A permit can reach 180 ft in the designated area, subject to a shared 165,000 ft² upper-floor limit."),
    "SD-7": ("§§17.71–17.73", 398, "Central Square",
             "Apply BB with Central Square changes. Verify continued industry since January 1, 1991. Dormitory floor area ratio is 3.0, other nonresidential uses 2.0. Height to 100 ft needs a permit."),
    "SD-8": ("§17.81.3", 399, "Fort Washington",
             "IA-1 with a 5 ft front yard. Check 45 ft zones near the park and C-1, a 20 ft upper setback for nonresidential space above 60 ft, and any transferred floor area."),
    "SD-8A": ("§§17.82.3–17.82.6", 402, "Fort Washington",
              "C-1A dimensions with no minimum yard at the railroad. Check nonresidential floor area ratio 0.75 or 1.75 for dormitories, 45 ft transition zones, and interim or mixed-use permits."),
    "SD-9": ("§§17.93–17.98", 404, "Conversion history",
             "Start with C-1 dimensions. Verify use and floor-area history, special permits and any transfer of development rights. The district bars use variances."),
    "SD-10(F)": ("§§17.103–17.108", 407, "Conversion history",
                 "Start with C-1 dimensions. Check existing nonresidential activity and floor area, permits and transfers. The district bars use variances."),
    "SD-10(H)": ("§§17.103–17.108", 407, "Conversion history",
                 "Start with C-1 dimensions. Check existing nonresidential activity and floor area, permits and transfers. The district bars use variances."),
    "SD-11": ("§17.203", 410, "Vassar Street",
              "Check a nonresidential floor area ratio of 1.25, 1.7 southeast of Vassar, and the dormitory permit route. The 25 ft Memorial Drive yard extends below grade."),
    "SD-12": ("§§17.302–17.305", 411, "Site plan",
              "Check C-2B modifications, 30% open space, the approved site plan and October 2003 commitment before applying shared floor area of 172,950 or 224,835 ft²."),
    "SD-13": ("§§17.402–17.403", 415, "Blackstone Street",
              "Check the October 27, 2003 structure record. Existing heights and yards can control. New work follows C-2 yards with potential relief to 5 ft. Nonresidential height is generally 65 ft with a 45 ft zone."),
    "SD-14": ("§§17.502–17.506", 416, "Three subdistricts",
              "Identify Cowperthwaite, Grant Street or Athens Terrace. Check C-1 modifications, the 15% open-space route, dormitory provisions and any approved site plan or letter of commitment."),
    "SD-15": ("§§17.604–17.608", 420, "Industry B changes",
              "Check nonresidential floor area ratio 3.5, any special permit for height up to 140 ft, the parking cap, design guidelines and letter of commitment."),
    "MXD": ("§§14.32–14.43", 338, "Kendall Center",
            "Check the district ledger of 5,073,000 ft² including 600,000 ft² reserved for multifamily homes, 100,000 ft² of public open space and the approved infill plan."),
    "ASD": ("§§14.32, 14.71", 355, "Ames Street",
            "Verify the Ames Street boundary inside Kendall Center. Check the residential allocation, shared loading arrangements and controlling exceptions to district rules."),
    "CRDD": ("§§15.32–15.41", 364, "Cambridgeport",
             "Check district caps of 1,820,000 ft² nonresidential including hotels and 725,000 ft² residential. Verify height by block, pooled floor area west of Sidney and 100,000 ft² of public-benefit open space."),
    "NP": ("§§16.41–16.44", 375, "North Point",
           "Outside an approved planned development, check 1.0 nonresidential floor area ratio, 20% publicly beneficial open space and C-2 yards. Residential height follows the greater of 40 ft or C-1."),
}


def _measure(key, label, value, target, units, rule, page, detail, maximum=False, provisional=False):
    """Compare a mapped estimate, never treating missing geometry as zero."""
    required = f"{target:,} {units} " + ("maximum" if maximum else "minimum")
    if value is None:
        return check(key, label, "review", "", required, detail, rule, page)
    delta = (target - value) if maximum else (value - target)
    margin = {"ft²": 1, "ft": 0.5, "%": 0.1}.get(units, 0)
    state = "review" if provisional or abs(delta) < margin else ("flag" if delta < 0 else "pass")
    digits = 0 if units == "ft²" else 1
    return check(key, label, state, f"{value:,.{digits}f} {units}", required, detail, rule, page)


def _district_checks(p):
    z = p.get("zone")
    if z == "BB-1" and "Green St" in p.get("faces", {}):
        yield check("green-buffer", "Green Street buffer", "review", "", "First 45 ft",
                    "Verify specified housing, enclosed parking for those homes or landscaping only. Over 50% landscaping needs a Planning Board permit. Check grade, one tree per 900 ft² landscaped and historic parcel control.",
                    "§§4.27.2–3", 57)
    if z not in DISTRICT_CHECKS:
        return
    cite, page, name, detail = DISTRICT_CHECKS[z]
    yield check("district", name, "review", z, "District rules", detail, cite, page)
    nonres = p.get("general") in {"Industrial", "Commercial", "Transportation", "Utility"}
    if z == "SD-3":
        yield _measure("lot-area", "Lot area", p.get("area"), 20000, "ft²", "§17.33.3", 385,
                       "Confirm the legal lot and any preexisting rights.")
        yield _measure("lot-width", "Lot width", p.get("width"), 100, "ft", "§17.33.3", 385,
                       "Confirm the mapped width against the legal lot.", provisional=p.get("irregular"))
    if not p.get("built"):
        return
    if z == "SD-8":
        yield _measure("front", "Front yard", p.get("front"), 5, "ft", "§17.81.33", 400,
                       "Check the principal wall, landscaping and permitted access drives.",
                       provisional=p.get("irregular") or p.get("crosses"))
    if z in {"SD-5", "SD-11"}:
        if "Memorial Dr" in p.get("faces", {}):
            yield _measure("front", "Memorial Drive yard", p["faces"]["Memorial Dr"], 25, "ft",
                           "§17.53.3" if z == "SD-5" else "§17.203.3", 396 if z == "SD-5" else 411,
                           "Verify the principal wall, underground structure, access and planting.", provisional=True)
        yield _measure("height", "Mapped peak", p.get("height"), 85, "ft",
                       "§17.53.2" if z == "SD-5" else "§17.203.2", 395 if z == "SD-5" else 411,
                       "Verify grade. A Planning Board permit can reach 100 ft except for hotels or motels.",
                       maximum=True, provisional=True)
    if z in {"MXD", "ASD"}:
        yield _measure("height", "Mapped peak", p.get("height"), 250, "ft", "§14.34", 346,
                       "One building may reach 400 ft with residential and amenity uses and a 12,500 ft² floorplate above 250 ft. Confirm roof exclusions.",
                       maximum=True, provisional=True)
    if z == "CRDD" and "Massachusetts Ave" in p.get("faces", {}):
        yield check("street-use", "Mass Ave storefront", "review", "", "75% frontage",
                    "For buildings facing or abutting Mass Ave, check listed retail or entertainment uses at an average depth of at least 40 ft, in addition to Central Square rules.", "§15.24", 363)
    if z in {"SD-3", "NP"}:
        yield _measure("district-open", "Open-space potential", p.get("open_pct"), 20, "%",
                       "§17.35" if z == "SD-3" else "§16.43", 387 if z == "SD-3" else 376,
                       ("Check qualifying space and recorded pooling. Exclude Jerry’s Pond." if z == "SD-3"
                        else "Only publicly beneficial space qualifies. Verify any approved North Point plan."),
                       provisional=True)
    if nonres and z in {"SD-3", "SD-4", "SD-4A", "SD-8", "SD-8A", "NP"}:
        limit, rule, loc = {
            "SD-3": (55, "§17.33.5", 386), "SD-4": (60, "§17.42.3", 390),
            "SD-4A": (60, "§17.42.3", 390), "SD-8": (60, "§17.81.32", 399),
            "SD-8A": (60, "§17.82.32", 402), "NP": (40, "§16.42", 375),
        }[z]
        yield _measure("height", "Nonresidential peak", p.get("height"), limit, "ft", rule, loc,
                       "Confirm grade, occupied portions, mapped subareas, permits and exceptions.",
                       maximum=True, provisional=True)


# §12.20 gives a choice of base or approved plan. The minimums below apply
# to a development parcel, often including several non-contiguous lots.
PUD = {
    "PUD-KS": ("§13.13.2", 233, "40,000 ft²", "Use the larger of this area and 75% of qualifying common holdings on June 1, 2001."),
    "PUD-1": ("§13.23", 238, "2½ acres", "Check the 3.0 aggregate floor area ratio and Planning Board approval of individual lots."),
    "PUD-2": ("§13.33", 241, "1 acre", "Include qualifying noncontiguous land in this or a contiguous planned district. Check the approved floor-area allocation."),
    "PUD-3": ("§13.43.2", 246, "2 acres", "Check noncontiguous land in this or adjacent planned districts."),
    "PUD-3A": ("§13.43.2", 246, "2 acres", "Check any linked PUD-4C land and restricted use of PUD-2 land for public open space."),
    "PUD-4": ("§13.53.2", 250, "25,000 ft²", "Check the full approved development parcel, including qualifying noncontiguous lots."),
    "PUD-4C": ("§13.53.2", 250, "25,000 ft² or 2 acres", "Use 2 acres for the §13.59 route. Verify adjoining planned districts and any public open-space lots."),
    "PUD-5": ("§§13.84.1, 13.87.1", 277, "25,000 ft²", "The 15% publicly beneficial open-space test covers the whole district."),
    "PUD-6": ("§13.74.2", 264, "100,000 ft²", "Use the larger of this and 75% of qualifying June 1, 2001 holdings. Verify state land exceptions."),
    "PUD-7": ("§13.93.2", 294, "Common ownership", "Check July 6, 2017 holdings and qualifying lots in other planned districts within 300 ft."),
    "PUD-8": ("§13.102.1", 307, "7½ acres", "Verify at least 100,000 ft² of PUD-4 ground-floor shops or restaurants and 3 acres of public open space within 600 ft."),
    "PUD-CDK": ("§13.202.1", 325, "45,000 ft²", "Check 75 ft or more of Third Street frontage and additional conditions on vacant land."),
    "PUD-POR": ("§17.808.3", 442, "25,000 ft²", "Check the Porter Square development parcel and retail, housing and public space commitments."),
}
for _variant in ("PUD-4A", "PUD-4B"):
    PUD[_variant] = PUD["PUD-4"]


def _plan_checks(p, tags):
    plans = sorted(tag for tag in tags if tag.startswith("PUD-"))
    if not plans:
        return
    yield check("plan", "Planned development", "review", " / ".join(plans), "Verify approval",
                "Locate the Planning Board decision and full site plan. Base rules remain an alternative. Check any smaller parcel approval against §12.52.",
                "§§12.20–12.52", 223)
    for tag in plans:
        if tag == "PUD-POR" and (p.get("zone") or "").startswith("MAS-") and p.get("built"):
            continue  # The integrated dimension report already details Porter Square.
        if tag in PUD:
            cite, page, size, detail = PUD[tag]
            yield check(tag.lower(), f"{tag} plan", "info", "", size, detail + " Use the entire development site.", cite, page)


def _small_home(p):
    count = {"101": 1, "104": 2, "105": 3}.get(p.get("code"))
    return (count is not None and p.get("residential") and p.get("units") == count
            and p.get("count") == 1 and not p.get("crosses"))


def _basement(p):
    # §20.620 tests a *building*, not a parcel's combined housing count.
    year, n = p.get("year"), p.get("units")
    zones = set(p.get("all_zones") or p.get("zones") or [p.get("zone")])
    single = p.get("count") == 1 and not p.get("crosses")
    threshold = "Pre-1930 · 30+ units"
    actual = ""
    if single and n is not None:
        actual = f"{n} units"
        if year:
            actual += f" · {year}"
    if not zones.intersection(COLUMNS[1]) or (single and (
            (year and year >= 1930) or (n is not None and n < 30))):
        status = "info"
        detail = "A mapped threshold appears unmet. This optional permit path concerns conversions in qualifying residential buildings, including an existing basement dwelling."
    elif single and n and n >= 30 and year and year < 1930:
        status = "review"
        threshold = f"Up to {min(10, 15 * n // 100)} new units"
        detail = ("Verify original residential design, the foundation, an existing basement unit and a Planning Board waiver. "
                  "Cap new units at 15% or 10, whichever is less. Check studios or one-bedroom units, bike parking and flood safeguards.")
    else:
        status = "review"
        detail = "Check unit count per building, original residential design, an existing basement dwelling and unchanged footprint. A Planning Board permit may waive selected rules for a conversion."
    return check("basement", "Basement conversion", status, actual, threshold, detail,
                 "§§20.620–20.650", 552)


def _squares(p, tags):
    zone, year = p.get("zone") or "", p.get("year")
    if "Harvard Square" in tags:
        old = year and year < 1985
        label = "Earlier building" if old else "Check permit date"
        detail = ("Confirm the building existed or had a permit by December 15, 1985. "
                  "Yard relief excludes yards abutting lots outside the overlay.")
        if not old:
            detail += " Later Business, Office or C-3 buildings may qualify by special permit with preservation conditions."
        yield check("harvard-yards", "Harvard Square yards", "review", str(year or ""), label,
                    detail, "§20.54.5", 495)
        yield check("harvard-height", "Harvard Square height", "review", "", "60 ft baseline",
                    "Use a higher residential or lower nonresidential base limit where applicable. Check any permit to 80 ft and upper setbacks.", "§20.54.2", 492)
        if not p.get("residential"):
            if zone.startswith(("C-", "O-")):
                yield check("harvard-retail", "Retail entrance", "review", "", "Confirm entrance",
                            "By-right BB shops can qualify with a main entrance on Mass Ave, Mount Auburn, Arrow or Bow. Elsewhere check the June 1, 1985 building and preservation permit route.",
                            "§20.54.3", 493)
            if p.get("code") == "341":
                yield check("harvard-bank", "Bank frontage", "review", "", "25 ft · 30%",
                            "Verify the frontage along each street and the aggregate share of the ground floor. Check any Planning Board increase.", "§20.54.9", 496)
            far = {"BB": 4, "O-3": 3, "O-2": 2, "C-3": 3, "C-2B": 1.75, "C-1": 0.75, "BA": 1}.get(zone)
            if far:
                yield check("harvard-historic", "Historic overlay", "review", "", f"FAR {far} if inside",
                            "Confirm the narrower historic overlay before using this nonresidential ratio. Verify additional permits and ground-floor retail exclusions at 1,500 ft² or less.",
                            "§§20.54.6–8", 495)
    if "Central Square" in tags:
        yield check("central-height", "Central Square height", "review", "", "55 ft baseline",
                    "Check higher residential or lower nonresidential base limits, 45 ft transitions near Bishop Allen and Prospect, C-2A limits and eligible permits to 80 ft.", "§20.304.2", 532)
        yield check("central-yards", "Central Square yards", "review", "", "Waiver possible",
                    "Check a Planning Board permit for yard or open-space changes. Yards adjoining a lot outside this overlay are excluded from the setback waiver.", "§20.304.4", 533)
        if zone in {"O-3", "C-3", "C-2A"} and not p.get("residential"):
            yield check("central-far", "Central Square floor area", "review", "", "2.0 nonresidential",
                        "Check a Planning Board permit for up to 3.0 in C-3 or 2.5 in C-2A.", "§20.304.3", 533)
        if {"Massachusetts Ave", "Main St"}.intersection(p.get("faces", {})):
            yield check("central-front", "Mass Ave or Main Street", "review", "", "20 ft depth",
                        "Verify the permitted ground-floor activity by block, 80% grade test, residential height allowance and 50% clear glass for nonresidential uses.", "§20.304.5(1)", 534)
        if p.get("code") == "341":
            yield check("central-bank", "Bank frontage", "review", "", "25 ft · 30%",
                        "Verify 25 ft per bank facing Main or Mass Ave and 30% of aggregate public-street building frontage per lot. Check any special permit.", "§20.304.5(3)", 534)
        if "Mass and Main" in tags:
            yield check("mass-main", "Mass and Main", "review", "", "Project map",
                        "Verify project and height areas before applying a mixed-income exception to 195 ft. Review the 20% combined unit floor, 30 ft retail depth and bank exclusion in the Mass Ave Residential Zone.",
                        "§§20.307.6–9", 541)


def _alewife(p, tags):
    quad = "AOD-Q" in tags
    if quad or {"AOD-5", "AOD-6"}.intersection(tags):
        if quad:
            yield check("quad", "Alewife Quadrangle", "review", "", "Approved plan",
                        "This route displaces Parkway rules. The Planning Board decides special permits. Check cumulative nonresidential development under common control over five years for the 250,000 ft² planned review threshold.",
                        "§§20.1100.3–5", 558)
            yield check("quad-yards", "Quadrangle yards", "review", "", "Street plan",
                        "For new buildings check 25 ft on Concord Avenue, any mapped frontage band and 70% façade test. Side minimum rises from 0 to 15 ft after the first 65 ft. No rear minimum. Check modifications.",
                        "§20.1100.5.5", 567)
        else:
            yield check("alewife", "Alewife 5 or 6", "review", "", "Check permit",
                        "Confirm base yards, Parkway limits, green frontage and 10 ft for open parking. Review Planning Board yard waivers, pooled space and any extra height or floor area.", "§§20.95–20.96", 517)
            if (p.get("zone") or "").startswith(("I", "O-")) and not p.get("residential"):
                yield check("alewife-retail", "Alewife retail", "info", "", "Added permit route",
                            "For retail needing the extra permission, check first floor or basement, 10,000 ft² per shop and 10% combined area unless waived. IB-2 delivery warehouses need Planning Board approval.", "§20.94", 515)
            area = p.get("area")
            if not p.get("residential") and area and area <= 5000:
                yield check("alewife-small", "Small nonresidential lot", "review", f"{area:,.0f} ft²", "≤5,000 ft²",
                            "Verify existence on January 1, 2005 and separate ownership. Check 15 ft in front and 10 ft elsewhere, increasing to 25 ft beside residential or Open Space districts.", "§20.920", 522)
        cite, page = ("§20.1100.5.4", 566) if quad else ("§20.96", 519)
        yield _measure("alewife-open", "At-grade open space", p.get("open_pct"),
                       20 if quad else 15, "%", cite, page,
                       "The uncovered map area is an upper estimate. Verify qualifying uses, any pooled space and the full development parcel.", provisional=True)
        yield _measure("alewife-permeable", "Permeable area", p.get("permeable_pct"), 25, "%", cite, page,
                       "The map estimates land left after buildings and mapped paving. Check subsurface drainage, approved pooling and any exceptions.", provisional=True)
    if "Parkway" in tags and not quad:
        if _small_home(p):
            yield check("parkway", "Parkway exception", "info", p.get("use"), "1–3 family home",
                        "The overlay excludes lots used principally for one-, two- or three-family residences. Confirm this use before relying on the exception.", "§20.63.3", 497)
            return
        faces = p.get("faces", {})
        eligible = [d for name, d in faces.items() if name in {
            "Concord Tpke", "Alewife Brook Pkwy", "Concord Ave", "Fresh Pond Pkwy"
        } and d is not None]
        front = min(eligible) if eligible else (None if p.get("corner") else p.get("front"))
        yield _measure("parkway", "Parkway front yard", front, 25, "ft", "§§20.63–20.64", 498,
                       "Check the parkway-facing principal wall, a stricter base yard and planting. Verify 1–3 family, planned project and repair exceptions. Other corner frontages follow base yards.", provisional=True)
        if "Concord" in tags and not p.get("residential"):
            yield check("concord", "Concord Avenue", "review", "", "50 ft nonresidential",
                        "Check each nonresidential portion. More than 25,000 ft² of nonresidential space in a building calls for a Planning Board permit.", "§20.69", 501)
        else:
            yield check("parkway-height", "Parkway height", "review", "", "55 ft front wall",
                        "Check setbacks of 10 ft or more above 55 ft, 60° planes, the 85 ft ceiling and any more permissive base height for housing.", "§20.64.2", 498)


def _overlay_checks(p, tags):
    zone = p.get("zone") or ""
    if "Basement Housing" in tags:
        yield _basement(p)
    if "Institutional" in tags:
        if zone == "C-1":
            yield check("institutional", "Institutional overlay", "info", "", "Only institutional uses",
                        "For new or expanded institutional uses, identify the lot’s recent history, category and overlay boundary before selecting the §4.56 column.", "§§4.54–4.56", 76)
        elif zone.startswith("MAS-") and not p.get("residential"):
            yield check("institutional", "Institutional overlay", "review", "", "Confirm facility",
                        "Verify any institutional height and floor-area route in the Mass Ave rules. The separate institutional use table applies only in C-1.", "§17.804", 434)
        else:
            yield check("institutional", "Institutional overlay", "info", zone, "Check C-1 boundary",
                        "The §4.56 institutional use table applies only in Residence C-1. A map contact alone does not invoke it.", "§4.54", 76)
    if "MXR" in tags:
        limits = {"C-1": 0.75, "C-1A": 1, "C-2": 1.25, "C-2B": 1.25,
                  "C-2A": 1.5, "C-3": 2, "C-3B": 2}
        limit = limits.get(zone)
        yield check("mxr", "Mixed Use Residential", "info" if p.get("residential") else "review", "",
                    f"{limit} nonresidential FAR" if limit else "Verify base",
                    "Check IA-1 eligibility and protection of existing or recent homes. Qualifying September 15, 2000 structures may add up to 15% cumulatively within the cap. Other changes may require a permit.", "§§20.22–20.24", 484)
    if "Hammond and Gorham" in tags:
        yield check("hammond", "Hammond and Gorham", "review", "", "35 ft nonresidential",
                    "Check visibility, slope and roof limits for extra height. Verify façade width, permitted projections and relocation provisions.", "§§20.11.5–6", 478)
    if "Kirkland" in tags:
        yield check("kirkland", "Kirkland Place", "review", "", "C-1 yards and open space",
                    "Check C-3 uses with 35 ft for nonresidential portions, nonresidential floor area ratio up to 3.0 and floor area above 0.5 entirely below grade.", "§20.12.5–6", 483)
    if "Lesley Porter" in tags:
        yield check("lesley", "Lesley Porter", "review", "", "Confirm site",
                    "Measure height from average lot-perimeter grade. Check historic exceptions, Mount Vernon limits and the Church Lot’s 20 ft side and 7.5 ft Frost Terrace setbacks.", "§20.504", 548)
    if "Pathway" in tags:
        yield check("pathway", "Pathway corridor", "review", "", "Overlay portion",
                    "Locate qualifying green, permeable or public space or rail use on the covered portion. Check Planning Board reductions and any recorded conveyance.", "§20.403", 545)
    if "Grand Junction Pathway" in tags:
        yield check("grand-junction", "Grand Junction Pathway", "review", "", "Check conveyance",
                    "Verify the Planning Board decision and path conveyance. Height zones are 90 ft, 60 ft or base. No ordinary yards under this route, with a 25 ft exception at parcel 31-20.", "§§20.1003–20.1009", 555)
    if "Memorial Drive" in tags:
        yield _measure("memorial", "Memorial Drive yard", p.get("faces", {}).get("Memorial Dr"),
                       25, "ft", "§20.84", 509,
                       "Applies along Memorial Drive. Check waivers, Chapter 91 and the 45 ft nonresidential limit in the designated area near Blackstone Street.", provisional=True)
    if "Prospect Street" in tags:
        yield check("prospect", "Prospect Street", "review", "", "Frontage rules",
                    "Where base rules omit them, check 15% green space and 3 ft along Prospect or another business-district street. Open parking needs 7 ft. Verify any exception.", "§20.204", 525)
        yield check("prospect-active", "Prospect ground floor", "review", "", "20 ft depth",
                    "Check active uses facing public streets or parks. At least 80% of the floor elevation must be within the 4 ft upper limit. New retail meets mean grade.", "§20.205", 526)
    if "ECHO" in tags:
        yield check("echo", "East Cambridge housing", "review", "", "Map 20.41",
                    "For new buildings or additions verify the height area and nonresidential floor-area cap. A higher residential base limit can control. Confirm whether an ECCE permit replaces this route.", "§20.44", 487)
    if "ECCE" in tags:
        charles = p.get("ml") == "32-53"
        yield check("ecce", "East Cambridge enhancement", "review", p.get("ml") or "", "45 ft · FAR 1.25",
                    ("At 320 Charles a qualifying permit may allow 2.8 and 65 ft. Check 50 ft and three-story edge limits and community improvements."
                     if charles else "Verify the named site and nonresidential limits. Check community improvements, ECHO applicability and the special permit before using any increase."),
                    "§§20.1203–20.1206", 579)
    yield from _squares(p, tags)
    yield from _alewife(p, tags)
    if zone in CORRIDORS and (p.get("mixed") or p.get("residential")) and zone != "MAS-6":
        cam = zone.startswith("CAM-")
        yield check("active-use", "What counts as active?", "info", "", "Verify each use",
                    "Institutional uses, medical, professional or agency offices, retail and radio or TV studios count. General offices and labs need separate approval to count.",
                    "§17.703.3" if cam else "§17.803.3", 423 if cam else 433)
    if (zone.startswith("CAM-") or "Central Square" in tags) and (
            p.get("mixed") or p.get("use") in {"Commercial", "Office/R&D with Retail"} or p.get("code") == "345"):
        cam = zone.startswith("CAM-")
        yield check("formula-business", "Formula business", "review", "", "Check tenant",
                    "Qualifying retail and service chains need a Planning Board permit. Check required common branding, design and colors. Two shared features with 10 other Massachusetts locations or 20 overall can qualify.",
                    "§§2.000, 17.703.4" if cam else "§§2.000, 20.304.5(4)", 424 if cam else 535)


def rental_checks(facts):
    """§4.60 proposal only. Input is a paid stay in an existing dwelling.

    Missing facts stay unresolved. Conditions refer to one operator, one
    building and a single rental period. Never infer the operator from tax data.
    """
    hours = facts.get("hours")
    if (hours is not None and hours >= 720) or facts.get("principal_transient") is True:
        yield check("rental", "Short-term rental", "info", "", "Outside §4.60",
                    "Check the applicable occupancy rules for a longer stay or a principal transient accommodation.",
                    "§§4.62–4.63", 82)
        return

    def test(key, label, required, detail, *conditions):
        status = "flag" if False in conditions else ("review" if None in conditions else "pass")
        return check("rental-" + key, label, status, "", required, detail, "§§4.62–4.64", 83)

    def compare(key, predicate):
        value = facts.get(key)
        return None if value is None else predicate(value)

    yield test("duration", "Rental duration", "10 h to under 30 days",
               "Confirm a paid residential stay with no hourly rate and no commercial meetings or uses.",
               compare("hours", lambda h: 10 <= h < 720),
               compare("hourly", lambda x: x is False), compare("commercial", lambda x: x is False))
    occupied = facts.get("operator_occupied")
    if occupied is True:
        yield test("operator", "Operator occupancy", "Primary residence",
                   "Verify the operator owns this home or is the primary leaseholder with all required written permissions.",
                   facts.get("authorized_operator"), compare("occupied_offers", lambda n: n == 1))
    elif occupied is False:
        yield test("operator", "Owner in building", "Up to 4 units",
                   "The operator must live in the building, own every unit and offer at most one owner-adjacent unit.",
                   facts.get("lives_in_building"), facts.get("owns_all_units"),
                   compare("building_units", lambda n: 2 <= n <= 4),
                   compare("adjacent_offers", lambda n: n == 1))
    else:
        yield test("operator", "Operator occupancy", "Confirm occupancy",
                   "Establish an operator-occupied or owner-adjacent rental before choosing the occupancy rules.", None)
    away = compare("away_days", lambda n: n > 7)
    if occupied is False or away is True:
        yield test("rooms", "Rental parties", "Whole unit · one party",
                   "Owner-adjacent rentals and absences over seven consecutive days require a whole-unit rental to one party.",
                   facts.get("whole_unit"), facts.get("one_party"))
    elif occupied is True and facts.get("whole_unit") is True:
        if away is None and facts.get("one_party") is not True:
            yield test("rooms", "Rental parties", "Verify absence",
                       "An absence over seven consecutive days would require a single party.", None)
    elif occupied is True:
        lawful = facts.get("lawful_bedrooms")
        yield test("rooms", "Bedrooms offered", "Up to 3 lawful rooms",
                   "Confirm the operator’s absence is at most seven consecutive days and each offered bedroom is lawful.",
                   None if away is None else not away, compare("whole_unit", lambda x: x is False),
                   None if lawful is None else compare("rooms_offered", lambda n: 1 <= n <= min(lawful, 3)))
    yield check("rental-records", "Rental records", "review", "", "Check registration",
                "Verify permitted housing, inspection, fees, taxes, insurance and notices. Renew at five years or upon owner or operator change. Keep owner-adjacent records for three years.",
                "§§4.64–4.67", 84)


def evaluate(p):
    """Build the principal use, overlay, special district and plan report."""
    tags = overlay_types(p)
    primary = _principal(p, tags)
    if primary["status"] in {"flag", "pass"} and (len(p.get("zones", ())) > 1 or may_override(p)):
        primary["status"] = "review"
        primary["detail"] += " Check the applicable district boundary and any plan or overlay changes."
    rows = [primary, *_district_checks(p), *_overlay_checks(p, tags), *_plan_checks(p, tags)]
    if p.get("short_term_rental") is not None:
        rows.extend(rental_checks(p["short_term_rental"]))
    return rows
