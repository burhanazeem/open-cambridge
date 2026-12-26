"""Evaluate mapped conditions against the November 2026 ordinance snapshot."""
import context_rules as context
import dimensions
import site_rules
import use_rules

# Other tests (open-space eligibility, roofs, shade, flood elevations, permits)
# have their own results and must remain visible even on a matched parcel.
CORE = {"use", "frontage", "front", "rear", "side", "height", "stories", "dimensions",
        "dimension-use", "mixed-dimensions", "far", "spacing", "active", "corridor-housing"}


def evaluate(p):
    p = p.copy()
    checks = list(context.boundaries(p))
    if "row_or_water" in p["flags"]:
        return "outside", checks, None
    p["institutional_overlay"] = "Institutional" in use_rules.overlay_types(p)
    p["institutional"] = p["general"] in ("Education", "Health") or p["use"] == "Higher Education"
    p["dimension_zone"] = use_rules.dimension_zone(p)
    conflict = (len(p["zones"]) != 1 or "base_coverage_gap" in p["flags"]
                or "land_use_shape_differs" in p["flags"] or use_rules.may_override(p))
    target = None if conflict or p["zone"] == "C-2A" else dimensions.open_min(p)
    p["open_required_pct"] = target
    checks.extend(use_rules.evaluate(p))
    checks.extend(dimensions.evaluate(p))
    checks.extend(context.accessories(p))
    checks.extend(site_rules.evaluate(p))
    checks.extend(context.parking(p))
    checks.extend(context.records(p))

    for row in checks:
        if row["status"] in ("flag", "pass") and (conflict or p["crosses"] or not p["built"] or
                ("multipart" in p["flags"] and row["key"] != "use")):
            row["status"] = "review"
            row["detail"] = "Provisional comparison. " + row["detail"]
        if row["key"] in ("height", "stories") and p["zone"] == "C-1" and p["land"] and (
                (p["area"] >= 5000) != (p["land"] >= 5000)):
            row["status"] = "review"
        if row["key"] == "frontage" and p["irregular"] and row["status"] == "flag":
            row["status"] = "review"
    if any(c["status"] == "flag" for c in checks):
        result = "flag"
    elif (conflict or p["crosses"] or p["irregular"] or not p["built"]
          or any(c.get("_difference") and c["status"] == "review" for c in checks)
          or (p["zone"] == "C-1" and p["permeable_pct"] < 15)
          or any(c["key"] in CORE and c["status"] == "review" for c in checks)
          or sum(c["status"] == "pass" for c in checks) < 3):
        result = "review"
    else:
        result = "match"
    return result, checks, target
