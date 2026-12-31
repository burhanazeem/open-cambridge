#!/usr/bin/env python3
"""Get everything needed to model one or more buildings from the assessor photos on housing.crschmidt.net.

  python prepare.py 18127                  one building row
  python prepare.py 18127 18160 18182      several, four at a time
  python prepare.py 18127 --account 7316   choose the assessor account when a lot has several
  python prepare.py 18127 --account 7316 --city-photo FILE ADDRESS
                                           add a photo a person saved from the City's site
  python prepare.py 18127 --years 2026,2021
                                           use only these years, in this order. Without it, 2026, 2021 and 2019

It downloads the building's photos from the 2026, 2021 and 2019 mirrors, newest first, and its sketches. The same picture is
kept once. Then it fetches the laser points, measures the roof and drafts the building in building-models/work/ROW/:
  read.png         the photo to read from, or read-photo-0.png and so on when there are several
  photos.jpg       all the photos on one page, when there are several
  sketches.png     the same for sketches
The last line for each row lists the year of each photo.

It contacts only housing.crschmidt.net and the public USGS laser archive, never the City's websites. See city-photos.md.
"""
import argparse
import collections
import email.utils
import functools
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

from common import KIT, MIRRORS, PHOTOS, REPO, SITE, WORK, accounts, addresses_of, buildings, has_photo, lots, photo_files, photos_for, sketch_files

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


def available(names):
    """Each file and its address. One that is listed but missing from the mirror answers 404 and is passed over."""
    for name in names:
        try:
            yield download(name), address_of(name)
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


@functools.cache
def look(f):
    """A tiny gray version, to notice when two files hold the same picture."""
    import numpy as np
    from PIL import Image, ImageOps

    return np.asarray(ImageOps.exif_transpose(Image.open(f)).convert("L").resize((64, 48)), float).ravel()


def different(photos):
    """The photos without repeats. Two years, or two accounts on one lot, can hold the same picture in different sizes.
    In a sample of 30 buildings, copies of one picture scored 1.0 here and different photos 0.71 or less."""
    import numpy as np

    kept = []
    for photo in photos:
        if not any(np.corrcoef(look(photo[0]), look(k[0]))[0, 1] > 0.9 for k in kept):
            kept.append(photo)
    return kept


def collect(found, years):
    """Every photo these accounts have from these years, as (file, address, year), and how many listed ones are missing.
    A lot can hold many buildings, and nothing says which photo shows which, so none is left out here."""
    photos, missing = [], 0
    for year in years:
        names = dict.fromkeys(name for p in found for name in photo_files(p, year))
        got = [(f, url, year) for f, url in available(names)]
        missing += len(names) - len(got)
        photos += got
    return photos, missing


def other_lots(found, lot):
    """Addresses of the pictures that no account on this lot has, each with the lot it comes from. They may show a neighbor."""
    def urls(p):
        return {address_of(name) for name in [n for year in MIRRORS for n in photo_files(p, year)] + sketch_files(p)}

    own = [p for p in found if lot in (p["lot"], p["unit_lot"])]
    ours = {url for p in own for url in urls(p)}
    return {url: p["lot"] or p["unit_lot"] for p in found if p not in own for url in urls(p) - ours}


def pages(d, name, kind, pictures, columns, rows, size, header=""):
    """name.kind, name-2.kind and so on: labeled pictures in a grid. Pages stay small enough to read whole."""
    from PIL import Image, ImageDraw

    (w, h), top, each = size, 30 if header else 0, columns * rows
    count = -(-len(pictures) // each)
    for n in range(count):
        some = pictures[n * each : (n + 1) * each]
        page = Image.new("RGB", (columns * w, top + -(-len(some) // columns) * h), "white")
        draw = ImageDraw.Draw(page)
        draw.text((4, 4), header, fill="black", font_size=20)
        for i, (label, im) in enumerate(some):
            im.thumbnail((w - 8, h - 28), Image.LANCZOS)
            x, y = i % columns * w, top + i // columns * h
            page.paste(im, (x + 4, y + 24))
            draw.text((x + 4, y + 3), label, fill="red", font_size=16)
        if kind == "png":  # line drawings need few colors, and stay sharp
            page = page.quantize(32)
        page.save(d / (f"{name}-{n + 1}.{kind}" if n else f"{name}.{kind}"), quality=90)
    return f"{name}.{kind}" + (f" to {name}-{count}.{kind}" if count > 1 else "")


def opened(f):
    from PIL import Image

    with Image.open(f) as im:
        return im.convert("RGB")


def label(item):
    """photo-1, or photo-1 (lot 97-127) if it comes from another lot."""
    return item["file"][:-4] + (f" (lot {item['from_lot']})" if "from_lot" in item else "")


def overview(d, facts, years):
    """photos.jpg: every photo, with its name and year. Large when there are few, to read windows from."""
    pictures = [(f"{label(p)}  {year}", opened(d / p["file"])) for p, year in zip(facts["photos"], years, strict=True)]
    if len(pictures) <= 4:
        return pages(d, "photos", "jpg", pictures, 2, 2, (960, 748))
    return pages(d, "photos", "jpg", pictures, 3, 3, (640, 508))


def sketches_of(found):
    """Every sketch of the lots under the building: whole buildings first, then units, which can be a building or townhouse of their own."""
    def is_unit(p):
        return p["unit_lot"] not in ("", p["lot"])

    return list(dict.fromkeys(name for p in sorted(found, key=is_unit) for name in sketch_files(p)))


def plans(d, facts):
    """sketches.png: every sketch without its empty margins, under this building's own address and size to compare."""
    import cv2
    import numpy as np

    short, long = sorted(cv2.minAreaRect(np.vstack([np.array(r, np.float32)[:, :2] for r in facts["footprint"]]))[1])
    pictures = []
    for sketch in facts["sketches"]:
        im = opened(d / sketch["file"])
        ink = np.argwhere(np.asarray(im.convert("L")) < 200)
        if len(ink):
            (y0, x0), (y1, x1) = ink.min(0), ink.max(0)
            im = im.crop((max(0, int(x0) - 6), max(0, int(y0) - 6), min(im.width, int(x1) + 7), min(im.height, int(y1) + 7)))
        pictures.append((label(sketch), im))
    names = ", ".join((addresses_of(facts["building_id"]) or [facts["address"]])[:6])
    return pages(d, "sketches", "png", pictures, 3, 3, (640, 480), f"This building: {names}, about {long:.0f} by {short:.0f} ft, {facts['footprint_sqft']} sq ft on the ground")


def account_for(row, lot, account, found, by_hand):
    """The assessor account to describe the building with: the one asked for, or the first on its main lot."""
    if by_hand and not re.fullmatch("[0-9]+", account or ""):
        sys.exit("add --account with the number at the end of the City page's address")
    ids = [p["property_id"] for p in found]
    if not account:
        return next((p["property_id"] for p in found if p["lot"] == lot), ids[0])
    if account not in ids:
        elsewhere = {p["property_id"]: at for at, group in accounts().items() for p in group}.get(account)
        if by_hand and elsewhere:
            sys.exit(f"account {account} is on lot {elsewhere}, not on this building's lot {lot}")
        if not by_hand:
            sys.exit(f"account {account} is not on this building's lot, or has no photo. Use find.py {row}")
    return account


def gather_saved(row, account, about, photos, sketches, others):
    """Make the work folder with gather.py. It normally reads the City's property pages, so give it these files and facts
    instead, and let it reach only the laser archive. Returns the folder and its facts."""
    import gather

    # The older copies have the City's date on the server. For the others it is only when someone saved the file.
    files = {url: (f, email.utils.formatdate(f.stat().st_mtime, usegmt=True) if year in ("2021", "2019") else None) for f, url, year in photos}
    files |= {url: (f, None) for f, url in sketches}
    fetch = gather.fetch

    def refuse(*_, **__):
        sys.exit("stopped: this step would have contacted a City website")

    def saved_file(url, directory):
        f, when = files[url]
        return f.read_bytes(), when

    record = dict(pid=account, exterior=[[name, about[k]] for k, name in FACTS.items() if about.get(k)], areas=[])
    gather.city = refuse
    gather.fetch = lambda url, tries=4: fetch(url, tries) if url.startswith(gather.EPT) else refuse()
    gather.records = lambda lot: [dict(pid=account)]
    gather.page = lambda pid, directory=None: (record, [url for _, url, _ in photos], [url for _, url in sketches])
    gather.property_file = saved_file
    with tempfile.TemporaryDirectory(dir=WORK) as t:
        sys.argv = ["gather", f"row:{row}", "--repo", str(REPO), "--out", t, "--property-id", account]
        try:
            gather.main()
        except ValueError as e:
            sys.exit(f"could not place this building ({e}). It may have no street within 400 ft. Skip it")
        f = Path(t) / str(row) / "facts.json"
        facts = json.loads(f.read_text())
        for item in facts["photos"] + facts["sketches"]:
            item["url"] = item["url"].removeprefix(gather.CITY)  # gather.py puts the City's address before every one
            if item["url"] in others:
                item["from_lot"] = others[item["url"]]
        f.write_text(json.dumps(facts, indent=1))
        f.parent.rename(WORK / str(row))
    return WORK / str(row), facts


def measure(d, count):
    """Measure the roof, draft the building and draw a sheet for each photo. The main sheet, read.png, ends up showing photo-0."""
    sheets = [("sheet", f"photo-{i}") for i in reversed(range(count))]
    for step, *photo in [("survey",), ("draft",), *sheets]:
        r = subprocess.run([sys.executable, str(KIT / f"{step}.py"), str(d), *photo], capture_output=True, text=True)
        if r.returncode:
            sys.exit(f"{step}.py stopped: {(r.stdout + r.stderr).strip()[-600:]}")
        if photo and count > 1:
            shutil.copyfile(d / "read.png", d / f"read-{photo[0]}.png")


def ready(photos, sketches, facts, account, repeats, missing):
    """The start of the line that says what a folder holds."""
    years = [year for *_, year in photos]
    says = f"READY {len(photos)} photo(s) from " + ", ".join(years if len(years) <= 6 else [f"{y} ({n})" for y, n in collections.Counter(years).items()])
    if repeats:
        says += f", {repeats} repeated picture(s) left out"
    if missing:
        says += f", {missing} listed photo(s) missing from the mirrors"
    says += f", {len(sketches)} sketch(es), account {account}"
    away = [label(item) for item in facts["photos"] + facts["sketches"] if "from_lot" in item]
    if away:
        says += f". Not from this building's lot, {facts['lot']}, so may show a neighbor: {', '.join(away[:6])}" + (f" and {len(away) - 6} more" if away[6:] else "")
    return says


def one(row, account, city, years):
    import identity

    if (WORK / str(row)).exists():
        sys.exit(f"building-models/work/{row} exists. Work there, or move it to start again")
    if row not in buildings():
        sys.exit("not a building row. Use find.py")
    by_hand = [(*city_photo(*c), "the City") for c in city]
    if len({url for _, url, _ in by_hand}) < len(by_hand) or len(by_hand) > 3:
        sys.exit("give each City photo once, three at most")
    found = photos_for(row, lots(), accounts())
    if not by_hand and not has_photo(found):
        sys.exit("no photo for this building. See city-photos.md")
    lot = identity.source_rows(REPO)[1][row][1]
    account = account_for(row, lot, account, found, by_hand)
    found.sort(key=lambda p: p["property_id"] != account)
    known = bool(found) and found[0]["property_id"] == account

    mirrored, missing = collect(found, years)
    kept = different(mirrored)
    photos = by_hand + kept
    if not photos:
        sys.exit(f"{missing} listed photo(s) missing from the mirrors, and no other to use. See city-photos.md" if missing else "no photo from those years")
    sketches = list(available(sketches_of(found)))
    d, facts = gather_saved(row, account, found[0] if known else {}, photos, sketches, other_lots(found, lot))
    measure(d, len(photos))

    says = ready(photos, sketches, facts, account, len(mirrored) - len(kept), missing)
    if "2026" in years and not by_hand and not any(year == "2026" for *_, year in mirrored):
        says += ". There is no 2026 photo"
    if not known:
        says += f". Check that the City page for this account says lot {lot}"
    if len(photos) > 1:
        says += f". Look at {overview(d, facts, [year for *_, year in photos])} first"
    if len(sketches) > 1:
        says += f". Find this building in {plans(d, facts)}"
    print(says)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("rows", nargs="+", type=int)
    a.add_argument("--account")
    a.add_argument("--city-photo", nargs=2, action="append", default=[], metavar=("FILE", "ADDRESS"), help="a photo a person saved from the City's site")
    a.add_argument("--years", type=lambda v: v.split(","), default=list(MIRRORS), help="use only these years, in this order, such as 2026,2021")
    a.add_argument("--one", action="store_true", help=argparse.SUPPRESS)
    a = a.parse_args()
    if (a.account or a.city_photo) and len(a.rows) > 1:
        sys.exit("--account and --city-photo go with a single row")

    if not set(a.years) <= set(MIRRORS):
        sys.exit("--years takes 2026, 2021 and 2019, with commas between them")

    WORK.mkdir(exist_ok=True)
    if a.one:
        return one(a.rows[0], a.account, a.city_photo, a.years)

    def go(row):
        extra = ["--account", a.account] if a.account else []
        extra += [x for c in a.city_photo for x in ("--city-photo", *c)]
        extra += ["--years", ",".join(a.years)]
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
