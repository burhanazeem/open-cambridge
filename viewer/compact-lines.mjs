// A run of whole-number x, y pairs. Steps between whole numbers are whole too,
// so a line still reads as a line once it is packed.
export function isLine(v) {
  if (v.length < 6 || v.length % 2) return false;
  for (let i = 0; i < v.length; i++) if (!Number.isInteger(v[i])) return false;
  return true;
}
// Add the steps up again, in place.
function addUp(v) {
  if (Array.isArray(v)) {
    if (isLine(v)) for (let i = 2; i < v.length; i++) v[i] += v[i - 2];
    else for (let i = 0; i < v.length; i++) if (v[i] !== null && typeof v[i] === "object") addUp(v[i]);
  } else for (const k in v) if (v[k] !== null && typeof v[k] === "object") addUp(v[k]);
  return v;
}
// The originals have no such wrapper and pass through.
export const unpackLines = (file) => file?.steps === 1 ? addUp(file.data) : file;
