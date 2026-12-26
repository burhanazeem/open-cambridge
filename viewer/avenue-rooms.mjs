// Illustrative interiors only. This artwork is generated locally, with no
// photos or information about the occupants of a particular address.
// The atlas contains 16 distant walls, 16 displays, 4 sill cards and six
// additional scenes in two layers.
import { displays } from "./district-displays.mjs";
const pages = new Map();

export function roomAtlas(T, mobile) {
  const scale = mobile ? 0.5 : 1;
  let page = pages.get(scale);
  if (!page) {
    const image = document.createElement("canvas");
    image.width = 1024 * scale;
    image.height = 1920 * scale;
    const ctx = image.getContext("2d");
    ctx.scale(scale, scale);
    drawRooms(ctx);
    const map = new T.CanvasTexture(image);
    map.flipY = false;
    map.colorSpace = T.SRGBColorSpace;
    map.name = "Mass Ave • illustrative room elevations";
    page = { map, users: 0 };
    pages.set(scale, page);
  }
  page.users++;
  let released = false;
  return {
    map: page.map,
    release() {
      if (released) return;
      released = true;
      if (!--page.users) {
        pages.delete(scale);
        page.map.dispose();
      }
    },
  };
}

function drawRooms(c) {
  let seed = 1521;
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (items) => items[Math.floor(rnd() * items.length)];
  const ink = "#232529",
    wood = "#684436",
    light = "#fae2ae",
    brass = "#c1934d";
  const pigments = ["#913a2e", "#8aa991", "#ebc774", "#30595f", "#cdc7b4", "#df7958", "#6a6d7f"];
  function box(x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function oval(x, y, w, h, fill, angle = 0) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, 2 * Math.PI);
    c.fill();
  }
  function lightPool(x, y, radius) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, "#fff6cacc");
    g.addColorStop(0.4, "#ffd28b44");
    g.addColorStop(1, "#f6b96800");
    box(x - radius, y - radius, 2 * radius, 2 * radius, g);
  }
  function pendant(x, y) {
    box(x - 0.8, 0, 1.6, y, ink);
    lightPool(x, y + 3, 29);
    oval(x, y, 8, 8, "#fff7d7");
    box(x - 4, y - 11, 8, 5, brass);
  }
  function pot(x, y, size, flowers = false) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    for (let j = 0; j < 11; j++) {
      const a = (j - 5) * 0.19 + rnd() * 0.12;
      const height = 12 + 24 * rnd();
      c.save();
      c.translate(0, -11);
      c.rotate(a);
      box(-0.65, -height, 1.3, height, "#354537");
      oval(0, -height, 3.5, 10, pick(["#809348", "#1a473c", "#37785a"]));
      if (flowers && j % 2) {
        oval(0, -height - 6, 5, 5, pick(["#ce5086", "#fc8061", "#ffeac6"]));
        oval(0, -height - 6, 1.8, 1.8, "#fcb65b");
      }
      c.restore();
    }
    box(-9, -14, 18, 14, "#ae583c");
    box(-10, -15, 20, 4, "#e28d61");
    box(5, -11, 4, 11, "#733e31");
    c.restore();
  }
  function shelf(x, y, w, rows, stock) {
    box(x, y, w, rows * 21 + 3, ink);
    for (let j = 0; j < rows; j++) {
      const bottom = y + 21 * (j + 1);
      for (let i = x + 4; i < x + w - 9; i += stock ? 11 : 5) {
        const height = 8 + rnd() * 10;
        box(i, bottom - height, stock ? 8 : 4, height, pick(pigments));
        box(i, bottom - height + 1.5, stock ? 8 : 4, stock ? 4 : 1, light);
      }
      box(x + 2, bottom, w - 4, 3, wood);
      box(x + 2, bottom, w - 4, 1, brass);
    }
  }
  function frame(x, y, w) {
    box(x + 2, y + 3, w, 53, "#00000040");
    box(x, y, w, 53, ink);
    box(x + 2, y + 2, w - 4, 49, "#f2e9d8");
    box(x + 6, y + 6, w - 12, 41, pick(pigments));
    oval(x + w / 2, y + 22, 11, 11, light);
    for (let i = 0; i < 3; i++) box(x + 6, y + 30 + i * 5, w - 12, 5, pick(pigments));
  }
  function table(x, y, w) {
    box(x, y, w, 6, wood);
    box(x, y, w, 2, "#b1794d");
    for (const offset of [5, w - 9]) box(x + offset, y + 6, 4, 160 - y, ink);
  }
  function lobby() {
    // A recessed passage beyond a partly frosted partition. Leave the middle
    // open, so the entrance can read through several panes at street level.
    box(0, 1, 256, 10, "#554f48");
    box(0, 10, 256, 2, "#ece7d7");
    box(35, 15, 169, 145, "#2b3034");
    for (const x of [38, 79, 120, 161]) {
      box(x, 18, 39, 136, "#556269");
      box(x, 18, 3, 136, "#768185");
      box(x + 4, 23, 35, 1, "#fff3d7");
      box(x, 69, 39, 57, "#b2bcbd77");
      for (const y of [61, 65, 131]) box(x, y, 39, 2, "#e9ede774");
    }
    box(82, 35, 76, 121, "#27292b");
    box(89, 40, 62, 116, "#4c4a44");
    box(105, 53, 34, 99, "#363c40");
    box(108, 55, 28, 95, "#626c72");
    box(114, 43, 17, 2, light);
    box(0, 151, 256, 9, "#5e5b56");
    lightPool(20, 37, 49);
    lightPool(233, 41, 57);
    pot(225, 156, 1.58);
  }
  function draw(id, paint) {
    c.save();
    c.translate((id % 4) * 256, Math.floor(id / 4) * 160);
    c.beginPath();
    c.rect(0, 0, 256, 160);
    c.clip();
    paint();
    c.restore();
  }
  for (let i = 0; i < 16; i++) {
    const office = i >= 8 && i < 12,
      shop = i >= 12;
    draw(i, () => {
      const wall = c.createLinearGradient(0, 0, 0, 160);
      wall.addColorStop(0, "#817261");
      wall.addColorStop(0.23, office ? "#e6e8eb" : "#f4deb8");
      wall.addColorStop(1, pick(["#897965", "#878878", "#968882"]));
      box(0, 0, 256, 160, wall);
      box(0, 151, 256, 9, wood);
      if (i === 15) {
        lobby();
      } else if (shop) {
        // A shallow run of generic merchandise, a service desk and transoms.
        for (const x of [8, 177]) shelf(x, 29, 71, 6, i % 2);
        box(85, 31, 86, 66, "#263733");
        for (let j = 0; j < 6; j++) {
          box(90, 38 + j * 9, 20 + 30 * rnd(), 2, light);
          box(151, 38 + j * 9, 12, 2, light);
        }
        table(77, 116, 101);
        box(102, 101, 34, 16, ink);
        for (const x of [42, 128, 212]) lightPool(x, 29, 57);
      } else {
        if (office && i % 2) lobby();
        else {
          if (i % 2) shelf(10, 20, 59, 6, false);
          else frame(16, 31, 48);
          if (office) {
            box(95, 36, 138, 56, "#707579");
            box(97, 38, 134, 52, "#ced3d4");
            box(107, 87, 10, 3, wood);
          } else {
            frame(80, 26, 86);
            if (i % 3) frame(182, 31, 55);
            else shelf(181, 25, 62, 6, false);
          }
        }
        if (!office) {
          box(75, 103, 89, 43, pick(pigments));
          box(69, 125, 103, 21, wood);
          box(75, 122, 89, 17, "#be9369");
          oval(92, 115, 13, 12, light);
          pot(200, 159, 1.6);
        }
        lightPool(110, 25, 75);
      }
      const edges = c.createLinearGradient(0, 0, 256, 0);
      edges.addColorStop(0, "#2319138a");
      edges.addColorStop(0.4, "#47362900");
      edges.addColorStop(1, "#23191363");
      box(0, 0, 256, 160, edges);
    });
    draw(16 + i, () => {
      if (shop) {
        if (i !== 15) for (const x of [50, 206]) pendant(x, 23 + 10 * (i % 2));
        if (i === 12) shelf(27, 99, 205, 3, true);
        if (i === 13) {
          table(17, 114, 222);
          for (const x of [39, 101, 159, 211]) pot(x, 114, 0.95, true);
        }
        if (i === 14) {
          table(35, 107, 184);
          for (const x of [56, 108, 160, 192]) {
            box(x - 6, 91, 12, 16, light);
            box(x - 7, 89, 14, 3, wood);
            box(x - 6, 97, 12, 7, "#246351");
          }
        }
        if (i === 15) {
          // Low reception bench and literature rack off to one side.
          box(35, 150, 4, 10, ink);
          box(101, 150, 4, 10, ink);
          box(31, 133, 79, 18, "#55423a");
          box(32, 124, 77, 14, "#71625c");
          box(30, 138, 81, 5, "#85726b");
          box(177, 154, 26, 6, ink);
          box(189, 100, 3, 57, "#898580");
          for (let j = 0; j < 3; j++) {
            const y = 91 + j * 14;
            box(180, y, 19, 14, "#cccbc6");
            box(181, y + 1, 9, 5, "#752b31");
            box(180, y + 10, 19, 4, "#817d78");
          }
        }
      } else {
        if (office ? i % 2 === 0 : i % 2) {
          table(26, 112, 193);
          for (const x of [59, 137]) {
            box(x, 74, 52, 31, ink);
            box(x + 21, 104, 8, 8, ink);
            box(x + 3, 77, 46, 25, pick(["#56737e", "#b8dde1", "#283238"]));
          }
        }
        pot(i % 2 ? 224 : 51, 159, 1.2 + 0.5 * rnd());
        if (!office) pendant(176, 48);
      }
    });
  }
  for (let i = 0; i < 4; i++) {
    draw(32 + i, () => {
      pot(132, 160, 2 + rnd() * 0.75, i % 2);
      if (i > 1) pot(60, 160, 1.3, true);
    });
  }
  displays({ c, draw, box, oval, table, frame, pot, pendant, lightPool, rnd, pick, shelf });
}
