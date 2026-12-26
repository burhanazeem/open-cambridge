#!/usr/bin/env python3
"""How a model was made: which version of these scripts, and which AI model or person read the photo. No AI.

  python made.py        table of every saved building, worst roof first, to choose what to improve

build.py writes made.json. apply.py writes reader.json. pack.py puts both in the shared file as "made_with".
"""

import hashlib, json, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
# Everything that can change a reading or the shape. Editing help text elsewhere does not make old models look outdated.
KIT = "gather survey draft sheet apply shorthand solve build panes paint check gate".split()
FILES = [f"{n}.py" for n in KIT] + ["READING.md", "requirements.txt"]
WHO = "Say who read the photo: --model ID --thinking LEVEL (write unknown if you cannot tell), or --by-hand."


def digest(b):
    return hashlib.sha256(b).hexdigest()[:12]


def spec_digest(d):
    return digest(json.dumps(json.load(open(d / "spec.json")), sort_keys=True).encode())


def git(*a):
    try:
        r = subprocess.run(["git", "-C", str(HERE), *a], capture_output=True, text=True)
    except OSError:
        return None
    return r.stdout.strip() if r.returncode == 0 else None


def kit():
    """The commit alone is not enough: it can be rewritten by a squash merge, or the scripts can have local edits."""
    dirty = git("status", "--porcelain", "--", *FILES)
    return dict(
        commit=git("rev-parse", "HEAD"),
        local_edits=None if dirty is None else bool(dirty),
        fingerprint=digest(b"".join(f.encode() + (HERE / f).read_bytes() for f in FILES)),
    )


def flags(args):
    """Take --model, --thinking and --by-hand out of a command line. Returns (reader or None, what is left)."""
    got, rest, args = {}, [], list(args)
    while args:
        a = args.pop(0)
        if a in ("--model", "--thinking"):
            if not args or args[0].startswith("--"):
                sys.exit(f"{a} needs a value. {WHO}")
            got[a[2:]] = args.pop(0)
        elif a == "--by-hand":
            got["by"] = "person"
        else:
            rest.append(a)
    if not got:
        return None, rest
    if ("by" in got) == ("model" in got) or ("model" in got) != ("thinking" in got):
        sys.exit(WHO)
    return dict(by=got.get("by", "model"), **{k: got[k] for k in ("model", "thinking") if k in got}, date=time.strftime("%Y-%m-%d")), rest


def load(f):
    return json.load(open(f)) if f.exists() else {}


def wrote(d, reader):
    """Called after a photo reading is merged into the spec."""
    json.dump(dict(reading=reader, spec=spec_digest(d)), open(d / "reader.json", "w"), indent=1)


def built(d):
    json.dump(dict(kit=kit(), built=time.strftime("%Y-%m-%d"), spec=spec_digest(d)), open(d / "made.json", "w"), indent=1)


def made_with(d):
    m, r = load(d / "made.json"), load(d / "reader.json")
    out = dict(kit=m.get("kit"), built=m.get("built"), reading=r.get("reading"))
    if r.get("edits"):
        out["edits"] = r["edits"]
    return out


def sign(d, reader):
    """Before saving: the built files must match the spec, and every change to the spec needs a name."""
    now = spec_digest(d)
    if load(d / "made.json").get("spec") != now:
        sys.exit("spec.json changed after the model was built. Run model.py finish again.")
    r = load(d / "reader.json")
    if not r:
        if not reader:
            sys.exit(WHO)
        wrote(d, reader)
    elif r["spec"] != now:
        if not reader:
            sys.exit("spec.json changed after the photo reading. Say who changed it: --model ID --thinking LEVEL, or --by-hand.")
        r["edits"], r["spec"] = r.get("edits", []) + [reader], now
        json.dump(r, open(d / "reader.json", "w"), indent=1)
    elif reader and {**reader, "date": 0} != {**r["reading"], "date": 0} and not r.get("edits"):
        sys.exit(f"The reading is already recorded as {name(r['reading'])}. Leave the flags off.")


def restore(d, made):
    """Rebuilding someone's file keeps their reading and takes the kit version of this computer."""
    r = dict(reading=made["reading"], spec=spec_digest(d))
    if made.get("edits"):
        r["edits"] = made["edits"]
    json.dump(r, open(d / "reader.json", "w"), indent=1)


def name(r):
    return "by hand" if r["by"] == "person" else f"{r['model']} ({r['thinking']})"


def problems(rec):
    """What is missing from a shared file's account of how it was made."""
    m = rec.get("made_with") or {}
    k, out = m.get("kit") or {}, []
    if not k.get("commit") or not k.get("fingerprint"):
        out.append("no kit commit")
    if k.get("local_edits") is not False:
        out.append("built with uncommitted changes to the scripts")
    for r in [m.get("reading") or {}] + m.get("edits", []):
        if r.get("by") != "person" and not (r.get("by") == "model" and r.get("model") and r.get("thinking")):
            out.append("no AI model and thinking level, or person, for the reading")
    return out


def table():
    now = kit()["fingerprint"]
    recs = [json.load(open(f)) for f in (HERE / "specs").glob("*.json")]
    for r in sorted(recs, key=lambda r: -r["check"]["model"]["median_ft"]):
        m = r["made_with"]
        k = m["kit"]
        who = " + ".join(name(q) for q in [m["reading"], *m.get("edits", [])])
        print(
            f"{r['row']:>6}  {r['address'][:28]:28}  roof {r['check']['model']['median_ft']:.2f} ft  "
            f"gate {'pass' if r['gate']['pass'] else 'STOP'}  kit {(k['commit'] or 'none')[:7]}"
            f"{' (older)' if k['fingerprint'] != now else ''}  {who}"
        )
    if not recs:
        print("No saved buildings yet.")


if __name__ == "__main__":
    table()
