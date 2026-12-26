import { printScene } from "./ink.mjs";

export const artWidth = 2304, artHeight = 1184, margin = 48, width = 2400, height = 1600;

export function paint(city, view, palette) {
  const art = document.createElement("canvas");
  art.width = artWidth;
  art.height = artHeight;
  printScene(art, city, view, palette);
  return art;
}

export function postmark(canvas, palette) {
  const g = canvas.getContext("2d");
  g.clearRect(0,0,canvas.width,canvas.height);
  g.save();
  g.translate(-1700,-1230);
  mark(g, palette);
  g.restore();
}

function mark(g, p) {
  // A perforated stamp with a little view across the Charles.
  g.save();
  g.translate(2125, 1409);
  g.rotate(.085);
  const ink = p.ink;
  function path(d, fill, stroke = ink, size = 4) {
    const path = new Path2D(d);
    if (fill) { g.fillStyle = fill; g.fill(path); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = size; g.stroke(path); }
  }
  g.fillStyle = "#fffdfa";
  g.fillRect(-133,-140,266,280);
  for (let i=-120; i<=120; i+=20) {
    for (const [x,y] of [[i,-140],[i,140],[-133,i],[133,i]]) {
      g.beginPath(); g.arc(x,y,5.5,0,2*Math.PI);g.fillStyle=p.paper;g.fill();
    }
  }
  path("M-114-122H114V122H-114Z", p.night ? "#405584" : "#9fdcde");
  g.beginPath();g.arc(41,-61,36,0,Math.PI*2);g.fillStyle=p.night ? "#ffedb8" : "#ffba37";g.fill();
  path("M-112 6V-26H-77V-12H-53V-48H-30V-25H-4V-6H32V-28H58V-14H74V-34H112V32H-112Z",p.roofs[3]);
  path("M-76 20V-30H-61V-68L-54-109L-46-68V-40L-26-21H-38V20Z",p.walls[0]);
  path("M-60-48H-48M-58-32H-52M-58-21H-52M-58-10H-52",null);
  path("M-112 18H112V85H-112Z",p.water);
  path("M-112 6H112V52H94C90 15 36 15 32 52H15C11 15-43 15-47 52H-64Q-69 22-112 27Z",p.walls[3]);
  path("M-107 69H-62M-8 59H52M78 71H100M-31 72H4",null,"#fff4c9",5);
  path("M-112 85H112V120H-112Z",ink);
  g.fillStyle = p.paper;
  g.font = "700 20px Unbounded, Arial";
  g.textAlign = "center";
  g.fillText("CAMBRIDGE",0,111);
  g.restore();

  g.save();
  g.translate(1860,1416);
  g.rotate(-.10);
  g.strokeStyle = ink;
  g.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const y = i*23-48;
    g.beginPath(); g.moveTo(-122,y); g.bezierCurveTo(-64,y-51,17,y+43,88,y);
    g.bezierCurveTo(116,y-15,131,y-14,171,y-5); g.stroke();
  }
  g.restore();
}

export function printCard(canvas, art, title, p, dx = 0, dy = 0) {
  const g = canvas.getContext("2d");
  g.save();
  g.fillStyle = p.paper;
  g.fillRect(0, 0, width, height);
  g.save();
  g.beginPath(); g.rect(margin, margin, artWidth, artHeight); g.clip();
  g.fillStyle = p.land;
  g.fillRect(margin, margin, artWidth, artHeight);
  g.drawImage(art, margin + dx, margin + dy);
  g.restore();
  g.strokeStyle = p.ink;
  g.lineWidth = 4;
  g.strokeRect(margin, margin, artWidth, artHeight);
  g.fillStyle = p.ink;
  g.font = "600 31px Instrument, Arial";
  g.letterSpacing = "6px";
  g.fillText("CAMBRIDGE  /  MASSACHUSETTS", 57, 1310);
  g.font = "700 151px Unbounded, Arial";
  g.letterSpacing = "-5px";
  const label = title.trim() || "Cambridge";
  const size = Math.min(151, Math.floor(151 * 1560 / Math.max(g.measureText(label).width, 1)));
  g.font = "700 " + size + "px Unbounded, Arial";
  g.letterSpacing = -size*.035 + "px";
  const y = 1410 + size*.32;
  g.fillStyle = p.night ? "#e2a279" : "#feb84b";
  g.fillText(label, 57, y+8, 1570);
  g.fillStyle = p.ink;
  g.fillText(label, 53, y, 1570);
  g.font = "500 26px Instrument, Arial";
  g.letterSpacing = "0px";
  g.fillText("Open Cambridge   •   Illustrated from City of Cambridge GIS", 58, 1551);
  g.lineJoin = "round";
  mark(g, p);
  g.restore();
}
