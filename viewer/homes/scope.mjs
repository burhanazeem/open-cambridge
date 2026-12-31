// Restrict the added illustrations to the range of mesh sizes handled by
// Walk's close residential detail. Keep estimates off superseded buildings.
const finishes = new Set(["brick", "stone", "concrete", "shingle", "siding", "clapboard", "stucco"]);
export const maxSpan=175;

// A 2014 solid shifted off its footprint normally rules out a drawing.
// Only this exact secondary cottage has an independently fitted shell.
// The selector still checks the lot, its primary building and all claims.
export function circleCottage(b) {
  return b[4]===8007 && b[0]==="316-26" && b[1]===20.2 && !b.residential &&
    b[5]?.length===1 && b[5][0].join()==="549,100" &&
    b[6]?.join()==="2014-04-12,65.4,id+overlap,D-3,22.655" &&
    b.box?.join()==="-7893.5,-902.7,-7857.4,-870.3";
}

export function residentialShell(b) {
  const model=b[6], record=b[7], material=record?.[0];
  if (b[2] !== "BLDG" || !b[1] || !b.housing || b.use !== "Residential" ||
      b.business || b.sharedSite || b[9] || !/^\d/.test(b.address) ||
      !model || (model[1]<70 && !circleCottage(b)) || model[4]<10 || model[4]>=93 ||
      record?.[3]>Number(model[0].slice(0,4))) return false;
  const [w,s,e,n]=b.box;
  return Math.max(e-w,n-s)<=maxSpan && (material ? finishes.has(material) : model[4]<=61);
}

// Most doorless wings clear the model on their parcel by at least eight feet.
// The narrower gaps at Elm and Winter improve on the City shapes.
// The Harding wing clears the fitted trim by over a foot. The Hampshire
// wing has 7.196 ft clear at the trim and 7.490 ft at the roof.
// select.mjs checks the exact neighbouring specs.
const wings = new Map([
  [782,[6574]], [820,[808]], [825,[6691]],
  [1295,[8576]], [3778,[3767]],
  [4917,[4924]], [5584,[5683]],
  [5634,[520]], [5955,[15880]], [6155,[6079]], [6248,[6366]], [6744,[6809]],
  [6888,[6868]], [8297,[8362]], [8527,[8525]], [8683,[17861]], [9490,[9499]], [11193,[11256]],
  [6279,[6250]], [7009,[6958]], // 5.185 and 3.084 ft, with no modeled trim
  [7167,[7128]],
  [7350,[7326]], // 2.054 ft between roofs and 1.255 ft including trim
  [14495,[14520]], [14571,[14555]],
  [15111,[15152]], [15148,[15113]], [15460,[15094]], [15726,[5678]], [16624,[5462,5627]],
]);
export function separateWing(b,main) {
  return !!main && !!wings.get(b[4])?.includes(main[4]);
}

// Do not infer a front door or reassign an address on a secondary solid.
// An explicit study can separately document an entrance with City points.
export function residentialWing(b,lots) {
  if (b.residential || !(b[5]?.[0]?.[1]>=85) || b[6][4]<19 || b[6][4]>55) return false;
  const [w,s,e,n]=b.box;
  if (Math.min(e-w,n-s)<14) return false;
  return b[5].every(([i]) => {
    const p=lots[i], main=p?.main;
    return p?.[7]==="Residential" && main!==b && main?.residential && residentialShell(main);
  });
}
