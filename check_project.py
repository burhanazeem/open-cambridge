"""Check the shipped project from a fresh checkout. Never rewrite release files."""
import argparse
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent


def run(*argv):
    print("+", *argv, flush=True)
    subprocess.run(argv, cwd=ROOT, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--viewer", action="store_true", help="Also check the Node viewers and coverage CSVs")
    args = parser.parse_args()
    if not __debug__:
        parser.error("Use Python without -O so validation assertions are enabled.")
    python = sys.executable
    for folder in (".", "layers", "examples/amendment-bridge", "evidence", "lots", "housing", "parking"):
        run(python, "-m", "unittest", "discover", "-s", folder, "-q")
    run(python, "evidence/check.py")
    run(python, "layers/check.py")
    run(python, "baseline.py", "--check")
    run(python, "envelopes.py", "--check")
    run(python, "site_checks.py", "--check")
    run(python, "capacity/build_capacity.py", "--check")
    run(python, "verify/build.py", "--check")
    run(python, "housing/build.py", "--check")
    run(python, "check_tasks.py")
    run(python, "check_review.py", "CAM-01", "examples/112-berkshire-area.json")
    if args.viewer:
        for script in ("examples/berkshire/block.js", "verify/review.js", "housing/app.js",
                       "postcards/studio.mjs", "trees/finder.mjs"):
            run("node", "--check", script)
        run("node", "postcards/build.mjs", "--check")
        run(python, "trees/build.py", "--check")
        folders = ("viewer", "parking", "journey/central", "tour", "tour/people", "tour/then", "tour/stata",
                   "postcards", "trees")
        tests = sorted(p.relative_to(ROOT) for folder in folders for p in (ROOT / folder).glob("*.test.mjs"))
        for script in ("lots/app.js", "lots/map.js", "capacity/app.js", "parking/app.js"):
            run("node", "--check", script)
        workbooks = sorted(p.relative_to(ROOT) for p in (ROOT / "lots").glob("test_*.cjs"))
        run("node", "--test", *map(str, workbooks), "capacity/model.test.cjs")
        run("node", "--test", *map(str, tests), "viewer/test-streetlinks.mjs")
        run("node", "--test", "shadow/engine.test.cjs", "shadow/neighbors.test.cjs")
        run("node", "viewer/coverage.cjs", "--check")
    print("Open Cambridge checks passed.")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        sys.exit(exc.returncode)
