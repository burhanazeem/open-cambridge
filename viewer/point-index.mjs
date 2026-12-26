// Local east/north in feet. One lookup returns all bounds that might contain
// the point, in input order. The caller still performs the exact test.
export function pointIndex(step) {
  const bins = new Map(), empty = [];
  const cell = x => Math.floor(x / step);
  const key = (i, j) => i * 65536 + j;
  return {
    add(west, south, east, north, item) {
      const right = cell(east), top = cell(north);
      for (let i = cell(west); i <= right; i++)
        for (let j = cell(south); j <= top; j++) {
          const id = key(i, j);
          let list = bins.get(id);
          if (!list) bins.set(id, list = []);
          list.push(item);
        }
    },
    at(x, y) {
      return bins.get(key(cell(x), cell(y))) ?? empty;
    },
  };
}
