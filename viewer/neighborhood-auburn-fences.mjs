// The two short iron fences that curve from the lodges to the drives. The
// City's lines place them. Walk's ordinary fence is cut away for the drawing.
export const fences = [
  [6358, [-89536, -10365, -89478, -10363, -89471, -10407, -89437, -10456, -89400, -10473, -89368, -10478, -89277, -10466]],
  [8631, [-88364, -10290, -88375, -10357, -88388, -10380, -88405, -10399, -88426, -10415, -88450, -10425, -88475, -10431, -88525, -10432, -88518, -10468, -88563, -10464]],
];
export const auburnFences = fences.flatMap(([id, path]) =>
  Array.from({ length: path.length / 2 - 1 }, (_, segment) => ({ row: 1052, id, path, segment, from: 0, to: 1 })));
