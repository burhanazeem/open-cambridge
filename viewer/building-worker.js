import { buildShells } from "./building-geometry.mjs";
import { buildPilot, pilotTransfers } from "./pilot.js";

self.onmessage = ({ data: { id, input } }) => {
  const shells = buildShells(input.houses);
  const pilot = buildPilot(input.sites);
  self.postMessage({ id, output: { shells, pilot } }, [
    shells.vertices.buffer, shells.surfaces.buffer, shells.eaves.buffer, ...pilotTransfers(pilot),
  ]);
};
