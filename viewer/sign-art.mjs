// Packs measured signs onto shared textures at an even scale, so a tall sign is as sharp as a wide one.
import * as T from "three";
import { paintArt } from "./measured-fronts.mjs";

const live = new Map();

// Tallest first, in rows. Sizes are pixels.
export function pack(items, size) {
  const pages = [];
  for (const item of [...items].sort((a, b) => b.H - a.H)) {
    let spot;
    for (const page of pages) {
      const row = page.rows.find((r) => r.h >= item.H && r.x + item.W <= size);
      if (row) spot = { page, row };
      else if (page.y + item.H <= size) page.rows.push((spot = { page, row: { x: 0, y: page.y, h: item.H } }).row), (page.y += item.H);
      if (spot) break;
    }
    if (!spot) {
      const page = { items: [], rows: [{ x: 0, y: 0, h: item.H }], y: item.H };
      pages.push(page);
      spot = { page, row: page.rows[0] };
    }
    item.X = spot.row.x; item.Y = spot.row.y; item.page = pages.indexOf(spot.page);
    spot.row.x += item.W;
    spot.page.items.push(item);
  }
  return pages;
}

export function artSheets(mobile) {
  const items = new Map(), placed = [], size = mobile ? 1024 : 2048, detail = mobile ? 26 : 44, gap = 3;
  function add(steps, w, h, place) {
    const key = JSON.stringify([steps, w, h]);
    if (!items.has(key)) {
      const scale = Math.min(detail, (size - 2 * gap) / w, (size - 2 * gap) / h);
      items.set(key, { key, steps, w, h, scale, W: Math.ceil(w * scale) + 2 * gap, H: Math.ceil(h * scale) + 2 * gap });
    }
    placed.push([items.get(key), place]);
  }
  function material(page, reuse) {
    const key = JSON.stringify([size, page.items.map((i) => i.key)]);
    let sheet = reuse && live.get(key);
    if (!sheet) {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = Math.min(size, 2 ** Math.ceil(Math.log2(Math.max(64, page.y))));
      const ctx = canvas.getContext("2d");
      for (const { steps, w, h, X, Y, H, scale } of page.items) {
        ctx.save();
        ctx.translate(X + gap, Y + H - gap); ctx.scale(scale, -scale);
        ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
        paintArt(ctx, steps, w, h);
        ctx.restore();
      }
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      sheet = { map, users: 0 };
      if (reuse) live.set(key, sheet);
    }
    const mat = new T.MeshBasicMaterial({ map: sheet.map, transparent: true, alphaTest: 0.3 });
    if (reuse) {
      sheet.users++;
      mat.userData.sharedMap = true;
      mat.addEventListener("dispose", function release() {
        mat.removeEventListener("dispose", release);
        if (--sheet.users) return;
        live.delete(key);
        sheet.map.dispose();
      });
    }
    return mat;
  }
  function* mount(group, Panels, name, reuse) {
    const maps = [];
    if (!items.size) return maps;
    const pages = pack(items.values(), size);
    for (const [index, page] of pages.entries()) {
      yield;
      const mat = material(page, reuse), { width, height } = mat.map.image, batch = new Panels();
      for (const [i, place] of placed) if (i.page === index)
        place(batch, [(i.X + gap) / width, 1 - (i.Y + i.H - gap) / height, (i.X + gap + i.w * i.scale) / width, 1 - (i.Y + i.H - gap - i.h * i.scale) / height]);
      batch.mount(group, mat, name);
      maps.push(mat.map);
    }
    return maps;
  }
  return { add, mount };
}
