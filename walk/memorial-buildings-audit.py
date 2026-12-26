"""Check every municipal feature in the Memorial corridor against the offline scene."""
import argparse
from collections import Counter, defaultdict
import csv
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import sys

import numpy as np
import shapefile
import shapely as sh
import shapely.ops
from shapely.geometry import shape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
import buildings as source
from make_meshes import projection

spec = importlib.util.spec_from_file_location("cache", HERE / "memorial-buildings.py")
cache = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cache)


def table(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def polygon(parts):
    polygons = []
    for part in parts:
        rings = [np.asarray(ring).reshape(-1, 2)/10 for ring in part]
        polygons.append(sh.Polygon(rings[0], rings[1:]))
    return sh.MultiPolygon(polygons)


def survey(report_path):
    if not __debug__:
        raise RuntimeError("Run the audit without Python optimization.")
    sites = HERE / "sites.dat"
    assert hashlib.sha256(sites.read_bytes()).hexdigest() == "0d7957915d2499c7aba229daca7a923dbea5120fc9381e989e73fa59d1d04fc9"
    with gzip.open(sites) as file:
        data = json.load(file)
    route = sh.LineString(json.loads((HERE/"memorial-route.json").read_text()))
    buildings = {b[4]: b for b in data["B"]}
    models = {int(r["row"]): r for r in table(HERE/"tiles"/"models.csv")}
    studies = {int(r["row"]): r for r in table(cache.STUDY_FILE)}
    baseline = {int(r["building_row"]): r for r in table(ROOT/"data"/"building-dates.csv")}
    details = {int(r["building_row"]): r for r in table(ROOT/"data"/"building-detail.csv")}
    links = defaultdict(list)
    for link in table(ROOT/"data"/"building-parcel-overlaps.csv"):
        key = int(link["source_row"])
        assert buildings[key][0] == link["building_id"]
        links[key].append(link["parcel_globalid"])
    records = json.loads(cache.CACHE.read_text())
    records_by_row = {r[0]: r for r in records}
    assert len(records_by_row) == len(records)
    radius = 1200
    selected = {}
    street = np.array([761000, 2963000])
    with shapefile.Reader(str(source.get_archive(source.BUILDINGS))) as reader:
        for dbf in reader.iterRecords(fields=["BldgID", "TYPE", "TOP_GL"]):
            if not dbf.TYPE:
                continue
            row = dbf.oid + 1
            if row not in buildings:
                # The snapshot builder discards an empty 0.1-foot rounding.
                assert sh.set_precision(shape(reader.shape(dbf.oid).__geo_interface__), .1).is_empty
                continue
            b = buildings[row]
            assert b[0] == dbf.BldgID.strip() and b[2] == dbf.TYPE.strip(), row
            assert b[1] == (dbf.TOP_GL if (dbf.TOP_GL or 0) > 0 else None), row
            cached = polygon(b[3])
            distance = route.distance(cached)
            if distance > radius:
                continue
            original = shape(reader.shape(dbf.oid).__geo_interface__)
            snapped = sh.set_precision(original, .1, mode="pointwise")
            if not snapped.is_valid:
                snapped = sh.set_precision(original, .1, mode="valid_output")
            local = sh.transform(snapped, lambda pts: np.round(pts-street, 1))
            assert local.equals(cached), ("footprint mismatch", row)
            assert baseline[row]["building_id"] == b[0], row
            assert baseline[row]["model_id"] == models.get(row, {}).get("model_id",""), row
            if row in details:
                assert details[row]["building_id"] == b[0], row
            selected[row] = b, cached, distance

    raw = dict(cache.read_tiles(selected, models))
    assert set(raw) == selected.keys() & models.keys()
    cache.shipped_studies(selected, models)
    expected = {r for r, (b, _, _) in selected.items() if r in models or b[2] == "BLDG"}
    estimates, peers = cache.missing_heights(selected, models, data)
    assert expected - cache.LANDMARKS == records_by_row.keys()
    supplement = {int(r["row"]): r for r in table(HERE/"memorial-buildings-supplement.csv")}
    assert set(supplement) == cache.ADDITIONAL | cache.ROOF_ESTIMATES.keys() | {15501}
    output = []
    shared = Counter((baseline[r]["primary_loc_id"], b[1]) for r,(b,_,_) in selected.items()
                     if b[2]=="BLDG" and b[1] and baseline[r]["primary_loc_id"])
    for row,(b, footprint, distance) in selected.items():
        record = records_by_row.get(row)
        base = baseline[row]
        model = models.get(row) or studies.get(row) or {}
        render = delta = fit = center_gap = finish = ""
        review = list(filter(None, base["review_flags"].split("|")))
        if b[1] and shared[base["primary_loc_id"],b[1]] > 1:
            review.append("repeated_parcel_peak")
        if row in cache.ADDITIONAL or row in cache.ROOF_ESTIMATES or row == 15501:
            review.append("supplemental_review")
        if row in cache.LANDMARKS:
            mode = "Separate MIT landmark"
            review.append("illustrated_volume")
        elif record is None:
            mode = "Unrendered"
            review.append("no_usable_height" if not b[1] else "ancillary_without_mesh")
        else:
            _, dist, finish, _, registered, xyz, indices, bid = record
            assert bid == b[0] and dist == round(distance) and registered == int(row in models), row
            vertices = np.array(xyz).reshape(-1,3)/10
            tris = np.array(indices).reshape(-1,3)
            assert np.isfinite(vertices).all() and tris.min()>=0 and tris.max()<len(vertices)
            render = round(float(vertices[:,2].max()), 2)
            assert render>0
            if row in raw:
                v, t = raw[row]
                assert np.array_equal(np.asarray(v).ravel(),xyz) and np.array_equal(t,tris), row
                mode = "Registered city mesh"
            elif row in studies:
                mode = "Historical city study"
                review.append("unregistered_peak_conflict")
            elif row in cache.ROOF_ESTIMATES:
                mode = "LiDAR roof estimate"
                assert render == cache.ROOF_ESTIMATES[row]
                review.append("lidar_roof_estimate")
            elif row in cache.KENDALL:
                mode = "Redevelopment roof study"
                assert render == 268.1 and bid == cache.KENDALL[row]
                review.append("shared_city_model")
            elif row in cache.CONNECTORS:
                mode = "LiDAR connector study"
                assert render == (cache.SHAFT_TOP if row == 17177 else cache.CONNECTORS[row])
                review.append("lidar_roof_estimate")
            else:
                assert render == cache.EAVES.get(row,estimates.get(row,b[1])), row
                mode = "Footprint extrusion"
                if row in estimates:
                    mode = "Peer height estimate" if row in peers else "Shared roof estimate"
                    review.append("missing_footprint_peak")
                if row in cache.EAVES:
                    mode = "Estimated extrusion"
                    review.append("illustrated_height")
            if b[1] is not None:
                delta = round(render-b[1], 2)
                if abs(delta)>=15:
                    review.append("visible_peak_difference")
            solid = projection(vertices,tris)
            assert solid is not None and solid.is_valid
            fit = round(solid.intersection(footprint).area/solid.union(footprint).area, 5)
            center_gap = round(solid.centroid.distance(footprint.centroid), 3)
            if model:
                assert abs(fit - float(model["iou"])) < .01, (row,fit,model["iou"])
            else:
                assert fit >= .99999, (row,fit)
        if row in supplement:
            item = supplement[row]
            assert item["building_id"] == b[0]
            assert float(item["revised_peak_ft"]) == render
            assert float(item["old_peak_ft"]) == b[1]
            if row in cache.ROOF_ESTIMATES:
                assert float(item["p95_ft"]) == render
            if row in cache.ADDITIONAL:
                assert item["comparison_model_id"] == model["model_id"]
                assert abs(float(item["p99_ft"]) - float(model["peak_above_ground_ft"])) <= 10
        output.append(dict(
            station_ft=round(route.project(sh.ops.nearest_points(route,footprint)[0])),
            row=row, building_id=b[0], feature=b[2], distance_ft=round(distance,1),
            primary_lot=base["primary_loc_id"], parcel_links="|".join(links[row]),
            address_hint=details.get(row,{}).get("address",""),
            form=mode, finish_family=finish, footprint_peak_ft=b[1],
            height_reference=(models[3476]["model_id"] if row == 16559 else
                              cache.COMPLEX_ID if row in cache.CARLETON else
                              cache.KENDALL_ID if row in cache.KENDALL else
                              "USGS MA Central Eastern 2021" if row in cache.CONNECTORS or row in cache.ROOF_ESTIMATES else
                              "|".join(map(str,peers.get(row,[])))),
            city_model_peak_ft=model.get("peak_above_ground_ft",""), rendered_body_peak_ft=render,
            body_minus_footprint_ft=delta, footprint_iou=fit, centroid_gap_ft=center_gap,
            model_id=model.get("model_id",""), model_date=model.get("date",""),
            credit=model.get("credit",""), model_match=model.get("method",""),
            footprint_revision=base["footprint_layer_revision"],
            review_flags="|".join(review), inspect=base["inspect"],
        ))
    output.sort(key=lambda r:(r["station_ft"],r["row"]))
    print("Corridor features",len(output))
    print(Counter(r["form"] for r in output))
    print(Counter((r["feature"], r["form"]) for r in output))
    print("Peak deltas >=15 ft",sum("visible_peak_difference" in r["review_flags"] for r in output))
    if report_path:
        with report_path.open("w", newline="", encoding="utf-8-sig") as file:
            writer = csv.DictWriter(file, fieldnames=output[0].keys())
            writer.writeheader()
            writer.writerows(output)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--csv", type=Path, help="Optional per-feature comparison table")
    survey(cli.parse_args().csv)
