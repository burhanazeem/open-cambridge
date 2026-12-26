// Additional window scenes for shops and civic buildings. These share the
// Avenue atlas and its two depths of parallax. All contents are imagined.
export function displays({ c, draw, box, oval, table, frame, pot, pendant, lightPool, rnd, pick, shelf }) {
  const brass = "#bc8c46",
    walnut = "#51382e",
    parchment = "#f1deb8",
    dark = "#232628",
    paper = ["#bf634a", "#d2bb74", "#295554", "#eaddc2", "#8898a3"];
  function backdrop(color, panel) {
    const g = c.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, "#312e2a");
    g.addColorStop(0.38, color);
    g.addColorStop(1, panel);
    box(0, 0, 256, 160, g);
    box(0, 100, 256, 60, panel);
    box(0, 99, 256, 5, walnut);
    for (let x = 1; x < 256; x += 18) box(x, 103, 2, 57, "#17161646");
    box(0, 152, 256, 8, dark);
  }
  function tableSet(x, y) {
    for (const d of [-1, 1]) {
      const l = x + d * 31;
      box(l - 3, y - 7, 6, 52, walnut);
      box(l - 9, y - 7, 18, 23, walnut);
      box(l - 10, y + 13, 20, 5, "#97603f");
    }
    box(x - 3, y, 6, 45, dark);
    box(x - 24, y, 48, 5, "#b5804d");
    for (const l of [x - 13, x + 7]) {
      box(l, y - 7, 7, 7, parchment);
      oval(l + 4, y - 7, 3.6, 1.1, "#493122");
      oval(l + 7, y - 4, 1.8, 2.1, parchment);
    }
  }
  // Retail counter. The painted grid reads as a pegboard from the curb.
  draw(36, () => {
    backdrop("#c3af87", "#625646");
    for (const l of [5, 89, 173]) {
      box(l, 26, 77, 97, walnut);
      box(l + 3, 29, 71, 90, "#967752");
      for (let x = l + 6; x < l + 74; x += 6)
        for (let y = 32; y < 119; y += 6) box(x, y, 1.4, 1.4, "#583d30");
      for (let x = l + 8; x < l + 69; x += 14) {
        const y = 39 + 9 * rnd();
        box(x, y, 4, 36, pick(paper));
        box(x - 2, y, 8, 19, "#3b4141");
        box(x, y + 27, 4, 9, "#e59242");
        oval(x + 1, y + 60, 5, 6, dark);
        oval(x + 1, y + 60, 3, 4, "#a58155");
      }
      lightPool(l + 39, 22, 45);
    }
  });
  draw(40, () => {
    table(23, 123, 210);
    for (let i = 0; i < 12; i++) {
      const x = 25 + 17 * i,
        h = i % 4 ? 21 : 29;
      box(x, 123 - h, 15, h, pick(paper));
      box(x + 2, 129 - h, 11, 5, parchment);
      box(x, 121 - h, 15, 3, dark);
    }
    pendant(42, 28);
  });

  // Market or craft shop with hanging textiles, baskets and plants.
  draw(37, () => {
    backdrop("#efdbc4", "#a78e6a");
    box(9, 24, 238, 4, dark);
    for (let i = 0; i < 13; i++) {
      const x = 11 + i * 18;
      box(x, 29, 15, 56 + 25 * rnd(), pick(paper));
      box(x + 1, 34, 2, 48, "#fff9e333");
      box(x + 13, 29, 2, 55, "#00000033");
      if (i % 2 === 0) for (let j = 0; j < 6; j++) box(x, 41 + j * 8, 14, 1.5, parchment);
    }
    lightPool(87, 17, 66);
    lightPool(194, 28, 51);
  });
  draw(41, () => {
    for (const x of [35, 132, 204]) {
      table(x - 25, 125, 51);
      pot(x, 124, 1 + rnd() * 0.65, true);
    }
    pendant(83, 44);
    pendant(169, 32);
  });

  // Coffee shop with a cooler, chalkboard and an espresso machine.
  draw(38, () => {
    backdrop("#d4a06b", "#795442");
    box(18, 34, 87, 62, walnut);
    box(22, 38, 79, 54, "#25302b");
    for (let i = 0; i < 6; i++) {
      box(27, 43 + i * 8, 20 + rnd() * 29, 1.32, parchment);
      box(83, 43 + i * 8, 10, 1.32, parchment);
    }
    for (let j = 0; j < 2; j++) {
      box(119, 46 + j * 22, 126, 4, walnut);
      for (let i = 0; i < 12; i++) {
        const y = 37 + j * 22;
        box(122 + i * 10, y, 6, 9, i % 4 ? parchment : brass);
        box(122 + i * 10, y - 2, 7, 2, dark);
      }
    }
    box(30, 107, 201, 47, "#915335");
    box(23, 101, 216, 7, "#b2936d");
    box(112, 78, 68, 23, "#969795");
    box(114, 82, 64, 13, "#414442");
    for (const x of [126, 142, 158]) oval(x, 85, 3, 3, brass);
    box(188, 91, 23, 10, dark);
    box(193, 73, 15, 18, "#642f24");
    for (const x of [59, 133, 206]) lightPool(x, 21, 58);
  });
  draw(42, () => {
    for (const x of [52, 140, 221]) {
      tableSet(x, 108);
      pendant(x, 30 + 9 * rnd());
    }
  });

  // Restaurant or pub, back bar, brass rail and bottle shelves.
  draw(39, () => {
    backdrop("#925434", "#49291b");
    for (const x of [14, 98, 182]) {
      box(x, 16, 60, 89, walnut);
      box(x + 4, 21, 52, 82, "#342421");
      for (let j = 0; j < 3; j++) {
        const y = 46 + j * 26;
        box(x + 4, y, 52, 2, brass);
        for (let i = 0; i < 7; i++) {
          const u = x + 7 + i * 7,
            height = 9 + rnd() * 8;
          const v = pick(["#744734", "#414b34", "#92742f", "#7f3524"]);
          box(u, y - height, 5, height, v);
          box(u + 1.5, y - height - 4, 2, 4, v);
          box(u, y - height + 3, 5, 5, parchment);
        }
      }
      lightPool(x + 32, 26, 27);
    }
    frame(75, 36, 22);
    box(0, 111, 256, 8, "#c29156");
    box(0, 119, 256, 36, walnut);
    box(0, 146, 256, 3, brass);
  });
  draw(43, () => {
    for (const x of [38, 125, 214]) {
      box(x - 3, 113, 6, 47, dark);
      oval(x, 113, 19, 6, "#772f25");
      box(x - 15, 84, 30, 14, walnut);
      box(x - 15, 94, 4, 20, walnut);
      box(x + 11, 94, 4, 20, walnut);
      pendant(x + 13, 49);
      oval(x + 13, 44, 17, 9, "#295643");
    }
  });

  // Reading room. Keep the tables nearer to the viewer than the stacks.
  draw(44, () => {
    backdrop("#c4b99e", "#988563");
    for (const x of [5, 88, 171]) {
      shelf(x, 42, 79, 5, false);
      box(x - 1, 35, 81, 6, "#ac7845");
      box(x + 14, 36, 36, 4, "#e8ddc9");
      lightPool(x + 35, 26, 30);
    }
    box(0, 144, 256, 9, "#6c4832");
  });
  draw(46, () => {
    table(16, 119, 217);
    for (const x of [48, 161]) {
      box(x, 127, 3, 33, dark);
      box(x + 33, 127, 3, 33, dark);
      box(x - 1, 111, 39, 27, "#376464");
      box(x, 112, 36, 17, "#588788");
      box(x + 33, 76, 3, 42, brass);
      box(x + 18, 75, 31, 7, dark);
      box(x + 20, 81, 27, 3, "#fff4c4");
      box(x + 47, 115, 21, 3, paper[1]);
      box(x + 48, 110, 25, 4, paper[2]);
      lightPool(x + 32, 89, 15);
    }
  });
  // Gallery and print displays.
  draw(45, () => {
    backdrop("#d1cbbd", "#c7bcab");
    for (const x of [16, 98, 187]) {
      frame(x, 50, 51);
      lightPool(x + 25, 38, 36);
    }
  });
  draw(47, () => {
    box(25, 108, 38, 52, parchment);
    box(55, 108, 8, 52, "#cabca7");
    oval(44, 94, 9, 15, "#99553b");
    oval(42, 74, 5, 12, "#bb754e");
    box(124, 125, 105, 5, dark);
    for (const x of [128, 222]) box(x, 130, 3, 30, dark);
    for (const x of [132, 166, 199]) {
      box(x, 100, 25, 25, paper[3]);
      box(x + 4, 104, 17, 15, pick(paper));
    }
  });
}
