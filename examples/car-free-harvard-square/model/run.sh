#!/usr/bin/env bash
set -euo pipefail
mkdir -p data2 data3 data5; export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NP=1
for p in am pm; do for s in 0 1; do echo $p $s fit data2 run2; echo $p $s fit3 data3 run3; done; done | xargs -P4 -L1 sh -c 'PER=$0 python3 $2.py $1 > $3/fit_$0$1.log 2>&1 && PER=$0 python3 $4.py $1 base'
echo fits done
for k in base gate plan max church pilot gate15; do for p in am pm; do for d in data2 data3; do for s in 0 1; do echo $p $d $s $k; done; done; done; done | xargs -P4 -L1 sh -c 'PER=$0 python3 cfw.py $1 $2 $3'
for f in 0 1 2 3; do echo $f; done | PER=am xargs -P4 -L1 sh -c 'python3 cv.py $0'
python3 collect.py
python3 flowcsv.py
echo done
