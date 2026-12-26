# Model code and inputs

This is the code behind [the scenario](../README.md), so others can rerun it, check it or change it.

```sh
pip install numpy scipy shapely pyarrow
cd examples/car-free-harvard-square/model
bash run.sh
```

Run in a fresh directory. A failed step stops the run. Check the fit logs in `data2/` and `data3/` if a fit fails.

It writes `flows.csv` in this folder, to compare with [the published one](../flows.csv). The script also writes each withheld morning count and its prediction to `data5/holdouts.csv` and prints the median absolute percentage error. It uses four processes and took about 15 minutes on a 4-core Linux machine.

- `model.py` has the road network, the traffic counts, the closures, the lane limits and every assumption about how many trips start where. Start there.
- `fit.py` and `fit3.py` fit the trips to the counts. `run2.py` and `run3.py` make the first traffic estimate from each fit.
- `cfw.py` runs each closure option until traffic settles. `cv.py` hides recent counts and tests the model on them.
- `collect.py` and `flowcsv.py` average the four versions and write the table.
- `roads.parquet` is the road network from [Overture Maps](https://overturemaps.org), December 2026, © OpenStreetMap contributors, cut to this area and to the fields the model uses. It is under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/), not this repository's license.
- [counts.csv](../counts.csv) has the source of every count.

**Limits.** This is research code and it is terse. We have loaded it from this folder, but have not rerun the whole model from a clean copy. The fitting steps stop after a set time, so a slower computer can give slightly different numbers. The code was written with Claude, an AI assistant, and no traffic engineer has reviewed it.
