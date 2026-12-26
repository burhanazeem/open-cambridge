// OC171 matched split comparison for journey/central (three r180 WebGLRenderer).
// 1916 ('then') draws left of the cut and Now ('now') right of it, through one shared camera
// and one full-frame viewport, so both halves line up exactly. Each year has its own scene, with
// its own fog, background, lights and shadow map. Renderer state is restored, also when rendering throws.
const ORDER = ['then', 'now'];
const vec4 = () => ({ x: 0, y: 0, z: 0, w: 0, copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; this.w = v.w; return this; } });
const vec2 = () => ({ x: 0, y: 0, set(x, y) { this.x = x; this.y = y; return this; }, floor() { this.x = Math.floor(this.x); this.y = Math.floor(this.y); return this; } });

// Draws one year. Its shadows never move, so they are drawn once and again only when marked stale.
export function drawWorld(renderer, camera, world) {
  const u = world.userData, visible = world.visible, tone = renderer.toneMapping;
  try {
    world.visible = true;
    if (u.toneMapping !== undefined) renderer.toneMapping = u.toneMapping;
    renderer.shadowMap.needsUpdate = u.shadowStale === true;
    renderer.render(u.scene, camera);
    u.shadowStale = false;
  } finally {
    world.visible = visible;
    renderer.toneMapping = tone;
    renderer.shadowMap.needsUpdate = false;
  }
}

// Returns true when it drew a split, false when it drew one era full frame.
export function drawSplit(renderer, camera, worlds, ratio) {
  const left = worlds && worlds[ORDER[0]], right = worlds && worlds[ORDER[1]];
  const r = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0.5;
  const saved = {
    scissorTest: renderer.getScissorTest(),
    viewport: renderer.getViewport(vec4()), scissor: renderer.getScissor(vec4())
  };
  // Work in drawing-buffer pixels so the two halves meet on one pixel column at any pixel ratio.
  const pr = renderer.getPixelRatio();
  const buf = renderer.getDrawingBufferSize(vec2());
  const cut = Math.round(buf.x * r);
  let parts = [[left, 0, cut], [right, cut, buf.x - cut]].filter(([w, , width]) => w && width > 0);
  const split = parts.length === 2;
  if (!split) {                                           // one era missing, or ratio 0 or 1
    const only = parts[0]?.[0] || left || right;
    parts = only ? [[only, 0, buf.x]] : [];
  }
  const v = saved.viewport;
  try {
    for (const [world, x, width] of parts) {
      renderer.setViewport(v.x, v.y, v.z, v.w);           // same frame for both: matched halves
      if (split) {
        renderer.setScissorTest(true);
        renderer.setScissor(x / pr, 0, width / pr, buf.y / pr);
      }
      drawWorld(renderer, camera, world);
    }
  } finally {
    renderer.setScissorTest(saved.scissorTest);
    renderer.setViewport(v.x, v.y, v.z, v.w);
    renderer.setScissor(saved.scissor.x, saved.scissor.y, saved.scissor.z, saved.scissor.w);
  }
  return split;
}

// Mobile limit: a split draws two scenes, so cap the pixel ratio at 1
// on narrow screens while comparing. Outside a split the page's own cap (1.65) applies.
export function splitPixelRatio(dpr, width, comparing) {
  const base = Math.min(dpr || 1, 1.65);
  return comparing && width < 700 ? Math.min(base, 1) : base;
}

// Spoken slider position: percent of the frame showing 1916, then the rest as Now.
export function splitValueText(percent) {
  const n = Math.round(Number(percent));
  const v = Number.isFinite(n) ? n : 50;
  return v + '% 1916, ' + (100 - v) + '% now';
}
