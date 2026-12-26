"""Validate the layer index offline. Paths are relative to the repository root."""
import csv
import json
from graphlib import TopologicalSorter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KINDS = {"geometry", "observation", "service", "scenario", "presentation"}
STATUS = ("published", "probe", "planned")


def load():
    return json.loads((ROOT / "layers/catalog.json").read_text(encoding="utf-8"))


def validate(catalog, root=ROOT):
    root = Path(root).resolve()

    def local_file(name):
        if not isinstance(name, str) or Path(name).is_absolute() or ".." in Path(name).parts:
            raise ValueError(f"Invalid relative path: {name}")
        path = (root / name).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError(f"Missing or external file: {name}")
        return path

    if catalog.get("schema_version") != 1:
        raise ValueError("Unsupported layer catalog version")
    grid = catalog.get("city_grid", {})
    if (grid.get("crs") != "EPSG:2249" or grid.get("unit") != "US survey foot"
            or grid.get("origin_east_north") != [761000, 2963000]
            or grid.get("scene_axes") != ["east", "up", "south"]):
        raise ValueError("City grid does not match the current viewer")
    layers = catalog.get("layers")
    if not isinstance(layers, dict) or not layers:
        raise ValueError("Expected a nonempty layer index")
    with local_file(catalog.get("source_register")).open(encoding="utf-8", newline="") as f:
        labels = {row["layer"] for row in csv.DictReader(f)}

    for key, layer in layers.items():
        if not isinstance(layer, dict) or layer.get("kind") not in KINDS or layer.get("status") not in STATUS:
            raise ValueError(f"{key}: invalid kind or status")
        if not isinstance(layer.get("optional", False), bool):
            raise ValueError(f"{key}: optional must be a boolean")
        for field in ("files", "depends", "sources"):
            names = layer.get(field, [] if field == "sources" else None)
            if not isinstance(names, list) or not all(isinstance(n, str) and n for n in names):
                raise ValueError(f"{key}: invalid {field}")
        if bool(layer["files"]) == (layer["status"] == "planned"):
            raise ValueError(f"{key}: only planned layers omit files")
        for name in layer["files"]:
            path = local_file(name)
            if layer["kind"] in {"geometry", "observation"} and path.suffix in {".glb", ".html"}:
                raise ValueError(f"{key}: app or rendered scene listed as a source layer")
        unknown = set(layer.get("sources", [])) - labels
        if unknown:
            raise ValueError(f"{key}: unknown source labels {sorted(unknown)}")
        for dep in layer["depends"]:
            if dep not in layers:
                raise ValueError(f"{key}: unknown dependency {dep}")

    order = TopologicalSorter({k: v["depends"] for k, v in layers.items()}).static_order()
    illustrative = set()
    for key in order:
        layer = layers[key]
        if layer["kind"] in {"scenario", "presentation"} or illustrative.intersection(layer["depends"]):
            if layer["kind"] == "observation":
                raise ValueError(f"{key}: observation depends on a presentation or scenario")
            illustrative.add(key)
        for dep in layer["depends"]:
            parent = layers[dep]
            if parent.get("optional") and not layer.get("optional"):
                raise ValueError(f"{key}: requires optional layer {dep}")
            if STATUS.index(parent["status"]) > STATUS.index(layer["status"]):
                raise ValueError(f"{key}: dependency {dep} is not ready")
            if layer["kind"] == "geometry" and parent["kind"] != "geometry":
                raise ValueError(f"{key}: geometry depends on {parent['kind']} layer {dep}")


if __name__ == "__main__":
    index = load()
    validate(index)
    print(f"Validated {len(index['layers'])} layers")
