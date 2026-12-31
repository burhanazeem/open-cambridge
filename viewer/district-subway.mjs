// Station shells use the same wall ownership and snapshot guards as the
// other district studies. Platforms and boarding are separate layers.
// See walk/SUBWAY-ENTRANCES.md for the measured and interpreted parts.
const silver = 0xadb8bf,
  trim = 0xd0d8da,
  seam = 0x71808a,
  steel = 0x515e63,
  glass = 0x34484e,
  concrete = 0xaba79e;

export const studies = {
  13373: {
    use: "civic", name: "Alewife · Russell Field", id: "38-2",
    kind: "metal", tone: silver, roof: 0x909ea5, trim, blank: true, bearing: 90,
    sourceHeight: 22, sourceDate: "2010-04-14", sourcePeak: 22.002,
    ring: "[[[-75681,65548,-75848,65548,-75850,66242,-75728,66247,-74608,66255,-74791,66068,-74786,65550]]]",
    sourceParcels: "[[2186,100]]",
  },
};

function alewife(f, p) {
  const { w, h, bearing, fine } = f;
  const east = Math.abs(bearing - 90) < 1, south = Math.abs(bearing - 180) < 1;
  // The concrete plinth and broad metal panels turn the corner above
  // the glass. Keep the high portion of the 2010 sloping roof intact.
  const head = east ? 10.84 : south ? 14.41 : 10.76;
  p.box(w / 2, -0.7, 0.02, w, 2.02, 0.31, concrete);
  p.box(w / 2, head, 0.03, w, h - head - 0.15, 0.17, silver);
  p.box(w / 2, head, 0.14, w, 0.14, 0.21, seam);
  p.box(w / 2, h - 0.28, 0.12, w + 0.12, 0.22, 0.41, trim);
  const panels = Math.ceil(w / 5.2);
  if (fine)
    for (let i = 1; i < panels; i++)
      p.box((w * i) / panels, head + 0.17, 0.13, 0.055, h - head - 0.53, 0.059, seam);
  if (south || east) {
    const left = east ? 10.45 : 0, right = south ? w - 10.34 : w;
    const count = Math.round((right - left) / 4.36), span = (right - left) / count;
    for (let i = 0; i < count; i++) {
      const x = left + (i + 0.5) * span;
      if (east && i >= 5) {
        p.box(x, 1.31, 0.12, span - 0.04, head - 1.33, 0.2, concrete);
      } else {
        p.box(x, 1.31, 0.12, span, head - 1.33, 0.18, glass);
        p.glass(x, 1.38, 0.28, span - 0.19, head - 1.62, 1, 0.29);
        p.box(x - span / 2, 1.31, 0.3, 0.13, head - 1.33, 0.26, steel);
        if (south) p.box(x, 9.54, 0.34, span, 0.15, 0.23, steel);
      }
    }
  }
}

export function draw(f, p, study) {
  if (study !== studies[13373]) return false;
  alewife(f, p);
  return true;
}
