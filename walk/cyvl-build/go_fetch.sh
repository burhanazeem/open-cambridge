#!/bin/zsh
# download everything for the folder this runs in
P=/path/to/work/cyvl; export PYTHONPATH=$P PYTHONWARNINGS=ignore; Y=$P/env/bin/python
$Y $P/fetch_area.py 0 & a=$!; $Y $P/fetch_area.py 1 & b=$!; $Y $P/getpics.py central360.json & c=$!
wait $a; x=$?; wait $b; y=$?; wait $c; z=$?; [[ $x$y == 00 ]] && touch area.done; echo "exit $x $y $z"; du -sh area pics; ls -d area/20* | wc -l; exit $((x+y+z))
