// Label connected streets in either direction, including branches too sharp
// for the turn menu. A geometric crossing alone does not make a junction.
export function nearbyJunction(nav, position, street, maxDistance) {
  let nearest = null;
  for (const dir of [1, -1]) {
    const branches = nav.junctions({ ...position, dir }, { maxAhead: maxDistance, includeSharpBranches: true });
    for (const turns of branches) {
      const other = turns.filter((turn) => turn.name && turn.name !== street);
      const turn = other.find((option) => option.major) ?? other[0];
      if (!turn) continue;
      if (!nearest || turn.distance < nearest.distance) nearest = turn;
      break;
    }
  }
  if (!nearest) return null;
  const { x, y } = nav.sample(nearest.pos);
  return { name: nearest.name, x, y };
}
