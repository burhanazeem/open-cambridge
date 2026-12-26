"""Draw the small pictures of permitted buildings, or check that none are missing or out of date."""
import argparse
import hashlib
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
MODELS = ROOT / "data/permit-models"
PICTURES = ROOT / "walk/permit-pictures"
INDEX = PICTURES / "index.json"
LIMIT = 200_000


def fingerprint(model):
    """Changes with anything that is drawn. Titles, sources and notes don't show in a picture."""
    drawn = {k: v for k, v in model.items() if k not in ("title", "source", "notes")}
    return hashlib.sha256(json.dumps(drawn, sort_keys=True).encode()).hexdigest()[:16]


def expected():
    """Tie each picture to the building that it shows."""
    return {p.stem: fingerprint(json.loads(p.read_text())) for p in sorted(MODELS.glob("*.json"))}


def problems():
    drawn = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    models = expected()
    found = [f"{i} needs a picture" for i in models if not (PICTURES / f"{i}.webp").exists()]
    found += [f"{i} changed after its picture was drawn" for i in models if i in drawn and drawn[i] != models[i]]
    found += [f"{i} is missing from index.json" for i in models if i not in drawn]
    return found + [f"{p.name} has no model" for p in PICTURES.glob("*.webp") if p.stem not in models]


def draw(port):
    PICTURES.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        script = Path(folder) / "pictures.js"
        subprocess.run([str(ROOT / "viewer/node_modules/.bin/esbuild"), "permit-pictures.mjs", "--bundle", "--format=esm",
                        "--log-level=warning", f"--outfile={script}"], cwd=ROOT / "viewer", check=True)
        code = script.read_bytes()
    models, saved, state = expected(), set(), {"done": False}

    class Handler(BaseHTTPRequestHandler):
        def reply(self, body=b"", kind="application/json", status=200):
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            model = re.fullmatch(r"/models/(\d+)", self.path)
            if self.path == "/":
                self.reply(b'<!doctype html><meta charset="utf-8"><title>Pictures</title><script type="module" src="pictures.js"></script>', "text/html")
            elif self.path == "/pictures.js":
                self.reply(code, "text/javascript")
            elif self.path == "/ids":
                self.reply(json.dumps(list(models)).encode())
            elif model and model[1] in models:
                self.reply((MODELS / f"{model[1]}.json").read_bytes())
            else:
                self.reply(status=404)

        def do_POST(self):
            size, picture = int(self.headers.get("Content-Length", 0)), re.fullmatch(r"/pictures/(\d+)", self.path)
            if self.headers.get("Origin") != f"http://127.0.0.1:{port}" or size > LIMIT:
                return self.reply(status=403)
            body = self.rfile.read(size)
            if picture and picture[1] in models and body[:4] == b"RIFF" and body[8:12] == b"WEBP":
                (PICTURES / f"{picture[1]}.webp").write_bytes(body)
                saved.add(picture[1])
                self.reply()
            elif self.path == "/done" and saved == set(models):
                state["done"] = True
                self.reply()
            else:
                self.reply(status=400)

        def log_message(self, *args):
            pass

    print(f"Open http://127.0.0.1:{port}/ in Chrome. This stops when all {len(models)} pictures are saved.", flush=True)
    with HTTPServer(("127.0.0.1", port), Handler) as server:
        while not state["done"]:
            server.handle_request()
    INDEX.write_text(json.dumps(models, indent=1) + "\n")
    print(f"Saved {len(saved)} pictures.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Report missing or old pictures without drawing any")
    parser.add_argument("--port", type=int, default=8020)
    args = parser.parse_args()
    if not args.check:
        draw(args.port)
    found = problems()
    if found:
        raise SystemExit("\n".join(found))
    print(f"{len(expected())} pictures match their models.")


if __name__ == "__main__":
    main()
