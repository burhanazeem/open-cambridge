// The front part of the fence around the Cooper-Frost-Austin House. The City
// maps the line. Photographs show white pickets there, so Walk's ordinary
// fence is cut away and the house drawing supplies them.
const path = [-26384, 23607, -26275, 23596, -26208, 23594, -26179, 23580, -26133, 23546, -25720, 23708, -26136, 24645, -26377, 25174, -27098, 24855];
export const cooperFrostFences = [0, 1, 2, 3, 4].map((segment) => ({ row: 11080, id: 16237, path, segment, from: 0, to: 1 }));
export const lines = [path.slice(0, 12)];
