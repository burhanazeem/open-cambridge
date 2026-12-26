// Derived approaches only. The archive locates a traffic control, not its
// pole. Keep the entire symbol out of the surveyed and proposal views.
import * as T from "three";
import controls from "../walk/approach-signs.json" with { type: "json" };

const half = 1.25, center = .39 + 7 + half, corner = half * (Math.SQRT2 - 1);
const face = [[corner, half], [-corner, half], [-half, corner], [-half, -corner],
  [-corner, -half], [corner, -half], [half, -corner], [half, corner]];

let enamel;
function signMaterial() {
  if (enamel) return enamel;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  // Leave plain white in the atlas corners for the vertex-tinted steel.
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, 512, 512);
  c.translate(256, 256);
  c.lineJoin = "round";
  c.beginPath();
  for (const [x, y] of face) c.lineTo(x*188, y*188);
  c.closePath();
  c.fillStyle = c.strokeStyle = "#c51720";
  c.lineWidth = 32;
  c.fill();
  c.stroke();
  c.strokeStyle = "#fffaf1";
  c.lineWidth = 14;
  c.stroke();
  c.font = "bold 178px Arial, sans-serif";
  c.textAlign = "center";
  c.fillStyle = "#fffaf1";
  c.fillText("STOP", 0, 63, 414);
  for (const y of [-182, 182]) {
    c.beginPath();
    c.arc(0, y, 5, 0, Math.PI*2);
    c.fillStyle = "#858884";
    c.fill();
    c.strokeStyle = "#d1ccc1";
    c.lineWidth = 2;
    c.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  enamel = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide });
  enamel.userData.shared = true;
  return enamel;
}

// +Z is the lettered face. Separate vertices preserve the sharp folded
// edges and keep the face, aluminum back and post in one instanced draw.
export function signGeometry() {
  const pos = [], rgb = [], uv = [], ix = [];
  function panel(points, color, lettered = false) {
    const i = pos.length / 3, tone = new T.Color(color);
    for (const [x, y, z] of points) {
      pos.push(x, y, z);
      rgb.push(tone.r, tone.g, tone.b);
      if (lettered) uv.push(.5+x*.375, .5+(y-center)*.375);
      else uv.push(.04, .04);
    }
    for (let j = 2; j < points.length; ++j) ix.push(i, i+j-1, i+j);
  }
  const front = face.map(([x,y]) => [x, y+center, .114]);
  const rear = face.map(([x,y]) => [x, y+center, .086]);
  panel(front, 0xffffff, true);
  panel(rear.slice().reverse(), 0xa2a7a7);
  for (let i = 0; i < 8; i++) {
    const j = (i+1) % 8;
    panel([rear[i], rear[j], front[j], front[i]], 0xb2b8b8);
  }
  // Rolled steel channel with flanges, darker center and two rear clamps.
  const channel = [[-.12,.08],[-.072,.08],[-.052,-.049],[.052,-.049],[.072,.08],[.12,.08]];
  for (let i=1; i<channel.length; ++i) {
    const [x,z] = channel[i-1], [u,v] = channel[i];
    panel([[x,.27,z],[u,.27,v],[u,center+1,v],[x,center+1,z]], i===3 ? 0x546463 : 0x919d98);
  }
  for (const h of [center-.95,center+.95,.48])
    panel([[-.13,h-.05,-.055],[.13,h-.05,-.055],[.13,h+.05,-.055],[-.13,h+.05,-.055]],0x59625e);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv,2));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb,3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export function stopTransforms(x,y) {
  const result = [];
  for (const [kind,e,n,angle] of controls.signs) {
    if (kind !== "stop" || (e/10-x)**2 + (n/10-y)**2 > 435**2) continue;
    result.push(new T.Matrix4().makeRotationY(Math.PI/2+angle).setPosition(e/10,0,-n/10));
  }
  return result;
}

export function drawApproachSigns(group,x,y) {
  const transforms = stopTransforms(x,y);
  if (!transforms.length) return;
  const mesh = new T.InstancedMesh(signGeometry(), signMaterial(), transforms.length);
  transforms.forEach((matrix,i) => mesh.setMatrixAt(i,matrix));
  mesh.name = "Illustrative STOP signs";
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}
