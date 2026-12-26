// Draw a small picture of each approved building. permit_pictures.py bundles, serves and saves them.
import * as T from "three";
import { permitModel } from "./permit-model.mjs";

const size = [480, 256], warm = "#f6d691";
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(...size);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(renderer.domElement);

function scene(model) {
  const s = new T.Scene(), building = permitModel(model, null);
  s.background = new T.Color(warm);
  // Turn each building to its own drawing's axes, so every picture shows the front from the same side.
  building.position.set(0, 0, 0);
  building.rotation.set(0, 0, 0);
  building.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  s.add(building, new T.HemisphereLight("#fff", "#b9a27a", 2.3));
  const box = new T.Box3().setFromObject(building), c = box.getCenter(new T.Vector3());
  const sun = new T.DirectionalLight("#fff4e0", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.3;
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 1, far: 700 });
  sun.target.position.copy(c);
  sun.position.set(c.x - 46, c.y + 190, c.z + 128);
  const floor = new T.Mesh(new T.PlaneGeometry(2000, 2000), new T.ShadowMaterial({ color: "#7a5614", opacity: 0.38 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.02;
  floor.receiveShadow = true;
  s.add(sun, sun.target, floor);
  return { s, box, c };
}
// Step back until every corner of the building fits.
function frame(box, c) {
  const cam = new T.PerspectiveCamera(20, size[0] / size[1], 1, 5000), away = new T.Vector3(0.96, 0.62, 0.935).normalize();
  const corners = [box.min.x, box.max.x].flatMap((x) => [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => new T.Vector3(x, y, z))));
  for (let d = 80; d < 4000; d *= 1.02) {
    cam.position.copy(c).addScaledVector(away, d);
    cam.lookAt(c);
    cam.updateMatrixWorld();
    if (corners.every((p) => { const q = p.clone().project(cam); return Math.abs(q.x) < 1 && Math.abs(q.y) < 0.98; })) break;
  }
  return cam;
}
const ids = await (await fetch("ids")).json();
for (const [i, id] of ids.entries()) {
  const model = await (await fetch("models/" + id)).json(), { s, box, c } = scene(model);
  renderer.render(s, frame(box, c));
  const picture = await new Promise((done) => renderer.domElement.toBlob(done, "image/webp", 0.82));
  if (picture.type !== "image/webp") throw Error("This browser can't save WebP pictures. Try Chrome.");
  const saved = await fetch("pictures/" + id, { method: "POST", body: picture });
  if (!saved.ok) throw Error("Could not save " + id);
  document.title = i + 1 + " of " + ids.length + " pictures";
}
await fetch("done", { method: "POST" });
document.title = "Pictures saved";
