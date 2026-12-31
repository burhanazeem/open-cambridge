#!/bin/zsh
# after go_fetch.sh and poses.py: line up the drives, build walls and pavement, and put the result in Walk
set -e; P=/path/to/work/cyvl; export PYTHONPATH=$P PYTHONWARNINGS=ignore; Y=$P/env/bin/python
name=$(python3 -c "import json;print(json.load(open('area.json'))['name'])"); W=/path/to/open-cambridge/walk/cyvl/$name
step() { echo "== $1 $(date +%H:%M)"; }
step register; $Y $P/register.py; $Y $P/fixes.py
step walls; $Y $P/geo.py | head -1; $Y $P/cache.py; step base; $Y $P/base.py
step export; mkdir -p raw $W; $Y $P/export.py raw full
step tone; rm -rf toned; cp -r raw toned; $Y $P/retone.py raw toned; step curbs; $Y $P/curbs.py toned $W; cp toned/*.webp toned/replaced.png $W/
step done; ls $W | wc -l; du -sh $W
