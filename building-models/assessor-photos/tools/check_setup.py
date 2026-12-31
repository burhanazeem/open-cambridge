#!/usr/bin/env python3
"""Check that this computer is ready. Changes nothing."""
import importlib.metadata
import shutil
import sys
import urllib.request

from common import HERE, KIT, MIRRORS, REPO, SITE

bad = 0


def report(ok, good, fix):
    global bad
    bad += not ok
    print(("ok    " if ok else "FIX   ") + (good if ok else fix))


def reach(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD", headers={"User-Agent": "open-cambridge-modeling"}), timeout=20):
            return True
    except OSError:
        return False


report(sys.version_info[:2] == (3, 13), "Python 3.13", f"This is Python {sys.version.split()[0]}. Make the environment with Python 3.13")
report(sys.platform != "win32", "operating system", "Use macOS or Linux. On Windows, use WSL")
wrong = []
for line in (KIT / "requirements.txt").read_text().split():
    name, want = line.split("==")
    try:
        have = importlib.metadata.version(name)
    except importlib.metadata.PackageNotFoundError:
        have = "missing"
    if have != want:
        wrong.append(f"{name} {have}, needs {want}")
report(not wrong, "packages", "Install building-models/requirements.txt. " + "; ".join(wrong))
need = ["data/building-detail.csv", "data/building-parcel-overlaps.csv", "data/building-dates.csv", "sources/BASEMAP_Buildings.shp.zip", "walk/tiles/index.json"]
gone = [f for f in need if not (REPO / f).exists()]
report(not gone and (HERE / "photo-index.csv").exists(), "repository files", f"The checkout is incomplete: {gone}. Clone the whole repository")
report("def eye_range" in (KIT / "solve.py").read_text(), "kit version", "These scripts are older than this guide. Update to the latest main")
free = shutil.disk_usage(REPO).free / 1e9
report(free > 3, f"disk space, {free:.0f} GB free", f"Only {free:.1f} GB free. Allow 3 GB")
report(reach(f"{SITE}/{MIRRORS['2026']}/photos/0157/hotel_157424.JPG"), "photo site", f"{SITE} did not answer. Try again later")
report(reach("https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/ept.json"), "laser archive", "The USGS laser archive did not answer. Try again later")
print("Ready." if not bad else f"{bad} thing(s) to fix.")
sys.exit(bool(bad))
