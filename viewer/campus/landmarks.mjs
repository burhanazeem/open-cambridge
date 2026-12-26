// Illustrated layer only. Match by snapshot row AND city ID so a change in
// the crosswalk cannot quietly put a model on another campus.
import { createWidener, widenerSite } from "./widener.mjs";
import { createStata, stataSite } from "./stata.mjs";
import { environment } from "./skyline.mjs";

export const landmarks = [
  {
    site: widenerSite,
    build: createWidener,
    id: "318-24",
    title: "Widener Library",
    place: "Harvard Yard",
    url: "campus/?site=harvard",
    search: "harvardyard widenerlibrary harvarduniversity",
  },
  {
    site: stataSite,
    build: createStata,
    id: "668-32",
    title: "Stata Center",
    place: "MIT",
    url: "campus/?site=mit",
    search: "mit statacenter 32vassarst mitstata building32 rayandmariastata",
  },
];
export const landmarkFor = (b) =>
  landmarks.find((l) => l.site.row === b[4] && l.id === b[0] && b[2] === "BLDG");

let reflection;
export function addLandmarks(group, rows, plain, previous) {
  if (plain) return rows;
  const found = rows.filter(landmarkFor);
  if (!found.length) return rows;
  for (const b of found) {
    const { site, build } = landmarkFor(b);
    // A landmark spans several consecutive walking blocks. Stage just
    // its transform for terrain seating until the new block is published.
    // The live meshes keep rendering in the old group, even on cancellation.
    const existing = previous?.children.find(child => child.userData.landmarkRow === site.row);
    const model = existing ? existing.clone(false) : build();
    model.userData.landmarkRow = site.row;
    if (existing) model.userData.reuse = existing;
    model.scale.setScalar(3937 / 1200);
    model.rotation.y = site.yaw;
    model.position.set(site.origin[0] - 761000, 0.35, 2963000 - site.origin[1]);
    model.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.userData.landmarkRow = site.row;
      if (mesh.material.isMeshStandardMaterial) {
        mesh.material.envMap = reflection ??= environment();
        mesh.material.envMapIntensity = 0.74;
      }
    });
    group.add(model);
  }
  return rows.filter((b) => !found.includes(b));
}

export function publishLandmarks(group) {
  for (const staged of group.children.slice()) {
    const model = staged.userData.reuse;
    if (!model) continue;
    model.position.copy(staged.position);
    group.remove(staged);
    group.add(model);
  }
}
