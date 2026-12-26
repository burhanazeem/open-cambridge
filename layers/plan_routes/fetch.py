"""Recover pinned route inputs in a scratch directory. See README.md."""
import argparse
import csv
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import quote
from zipfile import ZipFile

from layers.plan_routes.build import DRAWINGS, HERE, ROOT
from layers.plan_routes.survey import ADDITIONAL
from layers.plan_routes.wires import WIRE_STEMS


def inventory():
    """Use the saved screening ledger, including files with no accepted rows."""
    archives={}
    with (ROOT/"grid/route-cad.csv").open(encoding="utf8") as f:
        for r in csv.DictReader(f):
            stem=r["id"]
            archive=archives.setdefault(stem[:3],dict(
                name=r["archive"], source=r["url"], ids=list(map(int,r["GeoIndexIDs"].split())),
                count=r["eligibleDWGs"], zipsha=r["archiveSHA256"],files=[]))
            if r["screen"]=="directory only":
                archive["listed"]=True
            if r["screen"]=="download or read failed":
                archive["problem"]=True
            if r["member"]:
                archive["files"].append(dict(stem=stem,dwg=r["member"],sha=r["memberSHA256"],
                                             ok=r["screen"]=="parsed",warning=r["parserMessage"]=="True"))
    return archives


def fetch(work, selected):
    parser=work/"node_modules/@mlightcad/libredwg-web/package.json"
    if not parser.exists() or json.loads(parser.read_text())["version"]!="0.10.1":
        raise SystemExit("Install the pinned parser in the scratch directory first.")
    folder=work/"set"
    folder.mkdir(exist_ok=True)
    shutil.copyfile(HERE/"extract.mjs",work/"extract.mjs")
    for n,meta in inventory().items():
        subset=[m for m in meta["files"] if m["stem"] in selected]
        if subset:
            name=meta["name"]
            if "/" in name or "\\" in name or not name.lower().endswith(".zip"):
                raise ValueError(name)
            url="https://www.cambridgema.gov/TheWorks/documents/"+quote(name)
            if url!=meta["source"]:
                raise ValueError(url)
            print(n,name,flush=True)
            with tempfile.TemporaryDirectory(dir=work) as d:
                archive=Path(d)/"drawing.zip"
                subprocess.run(["curl","--proto","=https","--proto-redir","=https","-fsSL",
                                "--max-time","90","--max-filesize","70000000",url,"-o",archive],check=True)
                with archive.open("rb") as f:
                    if hashlib.file_digest(f,"sha256").hexdigest()!=meta["zipsha"]:
                        raise ValueError("Archive changed. Review before replacing "+name)
                with ZipFile(archive) as z:
                    for m in subset:
                        info=z.getinfo(m["dwg"])
                        if info.file_size>=46_000_000:
                            raise ValueError(m["dwg"])
                        data=z.read(info)
                        if hashlib.sha256(data).hexdigest()!=m["sha"]:
                            raise ValueError("DWG changed "+m["dwg"])
                        source=Path(d)/"input.dwg"
                        source.write_bytes(data)
                        subprocess.run(["node","--max-old-space-size=1300","extract.mjs",source,
                                        folder/(m["stem"]+".gz")],cwd=work,timeout=90,check=True)
        (folder/(n+".json")).write_text(json.dumps(meta))


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("directory",type=Path)
    p.add_argument("--sample",action="store_true",help="Only extract the Broadway example")
    args=p.parse_args()
    fetch(args.directory.resolve(),{"001-0"} if args.sample else set(DRAWINGS) | set(ADDITIONAL) | set(WIRE_STEMS) | {"116-2","069-1","028-1"})
