#!/usr/bin/env python3
"""Get everything needed to model one or more buildings from the assessor photos on housing.crschmidt.net.

  python prepare.py 18127                  one building row
  python prepare.py 18127 18160 18182      several, four at a time
  python prepare.py 18127 --account 7316   choose the assessor account when a lot has several
  python prepare.py 18127 --account 7316 --city-photo FILE ADDRESS
                                           add a photo a person saved from the City's site
  python prepare.py 18127 --years 2026,2021
                                           choose the years, in order. Without it, 2026, or an older copy if there is none

Photos come from the December 2026 archive. An account whose 2026 photos can't be had gets its copy of 2021 or 2019, and
the last line says so. For each row it downloads the photos and sketches, fetches the laser points, measures the roof, drafts the building and makes
building-models/work/ROW/read.png, or a sheet for each photo (read-photo-0.png, read-photo-1.png) when there are
several. It contacts housing.crschmidt.net for photos and the public USGS laser archive.
It never contacts the City's websites. See city-photos.md.
"""
import argparse
import email.utils
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from common import ARCHIVE, COLLECTIONS, KIT, PHOTOS, REPO, SITE, WORK, accounts, buildings, files_2026, lots, photos_for

AGENT = {"User-Agent": "open-cambridge-modeling"}
FACTS = {"style": "Style", "occupancy": "Occupancy", "stories": "Number of Stories", "wall": "Exterior Wall Type", "roof": "Roof Type",
         "roof_material": "Roof Material", "living_area_sqft": "Living Area (sq. ft.)", "year_built": "Year Built"}


def address_of(name):
    return f"{SITE}/{urllib.parse.quote(name)}"


def download(name):
    """A file such as prop-images/7316.jpg, kept under the same name in PHOTOS."""
    f = PHOTOS / name
    if f.exists():
        return f
    f.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(address_of(name), headers=AGENT), timeout=120) as r:
        raw, when = r.read(), r.headers.get("Last-Modified")
    if not raw.startswith((b"\xff\xd8", b"\x89PNG")):
        raise OSError(f"{name} is not a picture")
    part = f.with_suffix(f".{os.getpid()}.part")
    part.write_bytes(raw)
    if when:
        t = email.utils.parsedate_to_datetime(when).timestamp()
        os.utime(part, (t, t))
    part.replace(f)
    return f


def from_archive(paths):
    """The files the 2026 archive has. Some are listed there but were not copied, and answer 404."""
    for path in paths:
        try:
            yield download(f"{ARCHIVE}/{path}"), address_of(f"{ARCHIVE}/{path}")
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise


def city_photo(file, address):
    """A photo a person saved, and its address on the City's site. Reads only the local file."""
    import identity
    from PIL import Image

    f = Path(file).expanduser()
    address = address.strip().split("?")[0].split("#")[0]
    for folder in identity.CITY_PHOTO_FOLDERS:
        address = re.sub("^" + re.escape(folder), folder, address, flags=re.I)
    if not address.startswith(identity.CITY_PHOTO_FOLDERS) or address in identity.CITY_PHOTO_FOLDERS:
        sys.exit(f"the photo's address should start with {identity.CITY_PHOTOS}")
    if not f.is_file():
        sys.exit(f"no file at {f}")
    try:
        with Image.open(f) as im:
            im.verify()
    except Exception:
        sys.exit(f"{f.name} is not a picture. Save the photo itself, not the page")
    return f, address


def look(f):
    """A tiny gray version, to notice when two files hold the same picture."""
    import numpy as np
    from PIL import Image, ImageOps

    return np.asarray(ImageOps.exif_transpose(Image.open(f)).convert("L").resize((64, 48)), float).ravel()


def same(a, b):
    import numpy as np

    return np.corrcoef(look(a), look(b))[0, 1] > 0.9


def one(row, account, city=(), years=None):
    import gather
    import identity

    old = WORK / str(row)
    if old.exists():
        sys.exit(f"building-models/work/{row} exists. Work there, or move it to start again")
    if row not in buildings():
        sys.exit("not a building row. Use find.py")
    found = photos_for(row, lots(), accounts())
    use = [city_photo(*c) for c in city]
    if len({a for _, a in use}) < len(use) or len(use) > 3:
        sys.exit("give each City photo once, three at most")
    if not found and not use:
        sys.exit("no photo for this building. See city-photos.md")
    if use and not re.fullmatch("[0-9]+", account or ""):
        sys.exit("add --account with the number at the end of the City page's address")
    lot = identity.source_rows(REPO)[1][row][1]
    known = {p["property_id"]: p for p in found}
    main = account or next((p["property_id"] for p in found if p["lot"] == lot), found[0]["property_id"] if found else None)
    if main not in known:
        elsewhere = {p["property_id"]: at for at, group in accounts().items() for p in group}.get(main)
        if use and elsewhere:
            sys.exit(f"account {main} is on lot {elsewhere}, not on this building's lot {lot}")
        if not use:
            sys.exit(f"account {main} is not on this building's lot, or has no photo. Use find.py {row}")
    saved, repeats, old_ones, missing = [], 0, set(), 0
    for p in sorted(found, key=lambda p: p["property_id"] != main):
        if len(saved) >= 3:
            break
        mine = []
        for year in years or ("2026", "2021", "2019"):
            if year == "2026":
                listed = files_2026(p)[:3]
                got = list(from_archive(listed))
                missing += len(listed) - len(got)
                mine += got
            elif p[f"photo_{year}"] == "1" and (years or not mine):
                name = f"{COLLECTIONS[f'photo_{year}']}/{p['property_id']}.jpg"
                mine.append((download(name), address_of(name)))
                old_ones.add(address_of(name))
        for photo in mine:  # two files, or two accounts on one lot, can hold the same picture
            if any(same(photo[0], s[0]) for s in saved):
                repeats += 1
            else:
                saved.append(photo)
    use = (use + saved)[:3]
    if not use:
        sys.exit(f"{missing} photo(s) of 2026 not copied yet, and no other to use. See city-photos.md" if missing else "no photo from those years")
    about = known.get(main, {})
    sketches = list(from_archive(files_2026(about, "sketches")[:2])) if about else []
    sources = {"photo": use, "sketch": sketches}

    def give(u, directory):
        """The file, and its date on the server for the older copies. Elsewhere that is only when someone saved it."""
        kind, i = u.split()
        f, url = sources[kind][int(i)]
        return f.read_bytes(), email.utils.formatdate(f.stat().st_mtime, usegmt=True) if url in old_ones else None

    # gather.py normally reads the City's property pages. Give it the saved photos and facts, and let it reach only the laser archive.
    fetch = gather.fetch

    def refuse(*_, **__):
        sys.exit("stopped: this step would have contacted a City website")

    gather.city = refuse
    gather.fetch = lambda url, tries=4: fetch(url, tries) if url.startswith(gather.EPT) else refuse()
    gather.records = lambda lot: [dict(pid=main)]
    gather.page = lambda pid, directory=None: (
        dict(pid=pid, exterior=[[name, about[k]] for k, name in FACTS.items() if about.get(k)], areas=[]), [f"photo {i}" for i in range(len(use))], [f"sketch {i}" for i in range(len(sketches))])
    gather.property_file = give
    with tempfile.TemporaryDirectory(dir=WORK) as t:
        sys.argv = ["gather", f"row:{row}", "--repo", str(REPO), "--out", t, "--property-id", main]
        try:
            gather.main()
        except ValueError as e:
            sys.exit(f"could not place this building ({e}). It may have no street within 400 ft. Skip it")
        f = Path(t) / str(row) / "facts.json"
        facts = json.loads(f.read_text())
        for kind, have in (("photos", use), ("sketches", sketches)):
            for item, (_, url) in zip(facts[kind], have, strict=True):
                item["url"] = url
        f.write_text(json.dumps(facts, indent=1))
        f.parent.rename(old)
    d = WORK / str(row)
    # The main sheet, read.png, ends up showing photo-0.
    sheets = [("sheet", f"photo-{i}") for i in reversed(range(len(use)))]
    for step, *photo in [("survey",), ("draft",), *sheets]:
        r = subprocess.run([sys.executable, str(KIT / f"{step}.py"), str(d), *photo], capture_output=True, text=True)
        if r.returncode:
            sys.exit(f"{step}.py stopped: {(r.stdout + r.stderr).strip()[-600:]}")
        if photo and len(use) > 1:
            shutil.copyfile(d / "read.png", d / f"read-{photo[0]}.png")
    check = "" if main in known else f". Check that the City page for this account says lot {lot}"
    left = f", {repeats} repeated picture(s) left out" if repeats else ""
    if missing:
        left += f", {missing} of 2026 not copied yet"
    if any(url in old_ones for _, url in use):
        left += f", {sum(url in old_ones for _, url in use)} from 2019 or 2021"
    print(f"READY {len(use)} photo(s){left}, {len(sketches)} sketch(es), account {main}{check}" + (f". Compare read-photo-0.png to read-photo-{len(use) - 1}.png" if len(use) > 1 else ""))


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("rows", nargs="+", type=int)
    a.add_argument("--account")
    a.add_argument("--city-photo", nargs=2, action="append", default=[], metavar=("FILE", "ADDRESS"), help="a photo a person saved from the City's site")
    a.add_argument("--years", type=lambda v: v.split(","), help="which photos to use, in order, such as 2026,2021")
    a.add_argument("--one", action="store_true", help=argparse.SUPPRESS)
    a = a.parse_args()
    if (a.account or a.city_photo) and len(a.rows) > 1:
        sys.exit("--account and --city-photo go with a single row")

    if a.years and not set(a.years) <= {"2026", "2021", "2019"}:
        sys.exit("--years takes 2026, 2021 and 2019, with commas between them")

    WORK.mkdir(exist_ok=True)
    if a.one:
        return one(a.rows[0], a.account, a.city_photo, a.years)

    def go(row):
        extra = ["--account", a.account] if a.account else []
        extra += [x for c in a.city_photo for x in ("--city-photo", *c)]
        extra += ["--years", ",".join(a.years)] if a.years else []
        r = subprocess.run([sys.executable, __file__, str(row), "--one", *extra], capture_output=True, text=True)
        lines = (r.stdout + r.stderr).strip().splitlines() or ["stopped without a message"]
        return row, r.returncode, lines[-1]

    failed = 0
    with ThreadPoolExecutor(4) as ex:
        for row, code, line in ex.map(go, dict.fromkeys(a.rows)):
            failed += bool(code)
            print(f"{row}: {'STOPPED, ' if code else ''}{line}", flush=True)
    sys.exit(bool(failed))


if __name__ == "__main__":
    main()
