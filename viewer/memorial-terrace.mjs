// Surface studies for the Memorial Drive atlas. All geometry, registration,
// levels and assignment to a particular wall stay in the building renderer.
// See the Harvard Housing Peabody Terrace gallery, The Harvard Crimson's
// 30 Nov 2023 river elevation and the balcony detail in Life at Peabody
// (19 Aug 2018). Garage openings are deliberately matte, unlike windows.
export const terraceProfiles = {
  garage: [17.6, 9.5, 0.85, 0.54, "#4a413b", 1, 1],
  garageGray: [17.6, 9.5, 0.85, 0.54, "#888680", 1, 1],
  screen: [17.6, 9.5, 0.95, 0.29, "#3a3836", 1, 1],
  terrace: [13.7, 9, 0.78, 0.79, "#d5d7d1", 3, 2],
  terraceLow: [12.1, 9.2, 0.74, 0.61, "#5a6165", 3, 2],
  terraceEnd: [14.6, 9, 0.18, 0.49, "#696d6b", 1, 1],
};

export function paintTerrace(kind, ctx, glass, size) {
  if (!Object.hasOwn(terraceProfiles, kind)) return false;
  const k = size / 300; // Three bays and three stories, each 100 units.
  const rect = (x, y, w, h, color, reflect = 0) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * k, y * k, w * k, h * k);
    glass.fillStyle = reflect ? "rgb(" + reflect + "," + reflect + "," + reflect + ")" : "#000";
    glass.fillRect(x * k, y * k, w * k, h * k);
  };
  function shade(y, h, a, b) {
    const g = ctx.createLinearGradient(0, y * k, 0, (y + h) * k);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  rect(0, 0, 300, 300, "#bfb9ae");
  if (kind === "screen") {
    // Cambridge-side garage with pale running-bond masonry over long,
    // shaded vents. End bricks wrap at the atlas seam.
    const tones = ["#c4af91", "#d7bb9c", "#d0bb9f", "#c9b197", "#d5c1ab"];
    const step = 100 / 24;
    for (let i = 0; i < 3; i++) {
      const y = i * 100;
      rect(0, y, 300, 100, "#998c7c");
      for (let r = 0; r < 21; r++) {
        for (let j = -1; j < 72; j++) {
          const x = (j + 0.5 * (r % 2)) * step;
          rect(x, y + 36 + r * 2.75, step - 0.29, 2.46, tones[(r * 29 + (j + 1) * 11) % 5]);
        }
      }
      rect(0, y, 300, 10, shade(y, 10, "#dbd3c0", "#a49b8a"));
      rect(0, y + 10, 300, 26, shade(y + 10, 26, "#16171a", "#313033"));
      rect(0, y + 33, 300, 3, "#141516");
      rect(0, y + 36, 300, 2, "#ebd9b9");
      for (let j = 0; j < 3; j++) {
        rect(j * 100 + 4, y + 10, 2.4, 26, "#504a41");
        rect(j * 100 + 7, y + 10, 1.7, 26, "#171616");
      }
    }
    return true;
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const x = j * 100,
        y = i * 100;
      const paint = (a, b, w, h, c, g = 0) => rect(x + a, y + b, w, h, c, g);
      const fade = (a, b, w, h, c, d, g = 0) => paint(a, b, w, h, shade(y + b, h, c, d), g);
      const phase = (i + j) % 3;
      if (kind === "garage" || kind === "garageGray") {
        // Open parking decks. The slight color variation on each precast
        // rail helps distinguish landings from bands of reflective glass.
        const grey = kind === "garageGray";
        fade(0, 0, 100, 98, grey ? "#d7d4c8" : "#dfccb1", grey ? "#b9b6af" : "#b19c85");
        fade(0, 5, 100, 60, "#101319", "#393330");
        paint(0, 9, 100, 3, "#191a1a");
        paint(69, 11, 5, 54, "#464340");
        paint(74, 11, 1.4, 54, "#292829");
        if (phase === 1) paint(18, 15, 12, 1.5, "#b3ab90");
        paint(0, 44, 100, 2.9, "#101416");
        for (let bar = 0; bar < 20; bar++) paint(bar * 5, 46, 0.85, 19, "#151819");
        paint(0, 64, 100, 3, "#dbd0bc");
        fade(0, 67, 100, 26, grey ? "#b9b5ab" : "#d5c4aa", grey ? "#aba79e" : "#c2ae93");
        paint(0, 93, 100, 2, "#887f71");
        paint(0, 96, 100, 4, "#d4ccbc");
        paint(0, 0, 6, 100, grey ? "#9f9c91" : "#833e32");
        paint(6, 0, 1.3, 100, grey ? "#767269" : "#552925");
        paint(7.3, 5, 3.2, 60, "#161718");
        continue;
      }

      // Formwork joints and small tie holes on the blind concrete walls.
      const wall = ["#cdc9c1", "#d1cec6", "#c8c5bd"][phase];
      paint(0, 0, 100, 100, wall);
      for (let u = 0; u < 100; u += 50) {
        paint(u, 0, 0.67, 100, "#a6a299");
        paint(u + 0.72, 0, 0.66, 100, "#e0dcd1");
        for (const v of [16, 84]) for (const du of [8, 42]) paint(u + du, v, 1.3, 1.45, "#908d83");
      }
      paint(0, 0, 100, 1.05, "#a8a299");
      if (kind === "terraceEnd") {
        // Narrow stair windows alternate with blank concrete panels.
        if (j === 1 && i !== 1) {
          paint(11, 29, 23, 49, "#ede8de");
          paint(12, 30, 20.7, 45, "#686c6c");
          fade(13.5, 32, 17.7, 41, "#1f2d38", "#64707a", 131);
          paint(13.5, 60, 17.7, 1.45, "#424444");
        }
        continue;
      }

      const low = kind === "terraceLow";
      const recessed = phase === 1;
      const accent = phase === 2 && i !== 1;
      // The lower wings have narrow vertical ribs and grouped, recessed
      // window bands. A few oxblood infill panels sit under the glass.
      if (low) {
        for (let n = 0; n < 40; n++) {
          paint(n * 2.5, 1.2, 0.77, 98.8, "#a49f97");
          paint(n * 2.5 + 0.89, 1.2, 0.83, 98.8, "#e0ddd6");
        }
        if (accent) {
          paint(13, 74, 32, 24, "#80332d");
          paint(14, 75, 30, 21, "#a54a3e");
        }
        paint(10, 12, 80, 63, "#36393a");
        paint(11.3, 13.4, 77.4, 60.1, "#696d6b");
        fade(13, 15, 74, 57, "#1c282e", recessed ? "#454b51" : "#343d42", 177);
        for (const u of [37, 62]) {
          paint(u, 15, 1.6, 57, "#282d31");
          paint(u + 0.4, 15, 0.66, 57, "#9c9f9d");
        }
        paint(13, 54, 74, 1.8, "#676d72");
        paint(13, 15, 74, 5, "#24282b");
        paint(10, 75, 80, 1.7, "#ece9df");
        fade(10, 77, 80, 4, "#2d272558", "#28262200");
        continue;
      }
      // Recessed openings behind alternating screens, wire railings and
      // vertical sunscreens. Keep reflections subdued behind the screens.
      const side = recessed ? 12 : 3;
      const width = 100 - 2 * side;
      fade(side, 3, width, 90, "#242c32", "#605e57");
      fade(side + 3, 12, width - 6, 73, "#17242b", phase === 2 ? "#4b5663" : "#33393e", 127);
      paint(side + width * 0.67, 12, 2, 73, "#5a6064");
      if (accent) paint(side + 4, 12, 10, 73, "#984537");
      paint(side, 8, width, 8, "#22282c");
      if (recessed) {
        paint(8, 4, 4, 90, "#e7e4da");
        paint(88, 4, 4, 90, "#a49f96");
      } else {
        const start = phase === 0 ? 4 : 54;
        const fins = i === 1 ? 4 : 7;
        paint(start, 7, 42, 48, "#586670");
        for (let n = 0; n < fins; n++) {
          const u = start + (42 * n) / fins;
          paint(u, 7, 3.7, 48, "#a6b3bb");
          paint(u, 7, 1.75, 48, "#e3e7e6");
        }
      }
      paint(0, 55, 100, 3.1, "#d3d9d8");
      paint(0, 58, 100, 1.7, "#252e33");
      for (let n = 1; n < 24; n++) paint((100 * n) / 24, 59, 0.72, 33, "#727d83");
      for (let n = 0; n < 7; n++) paint(0, 60 + n * 4.6, 100, 0.64, "#616b70");
      for (let n = 0; n < 3; n++) {
        paint((n * 100) / 3, 56, 1.7, 38, "#d1d7d6");
        if (!recessed) paint((n * 100) / 3, 3, 1.7, 53, "#d4d8d6");
      }
      paint(0, 92, 100, 3, "#ecece5");
      paint(0, 95, 100, 5, "#b5b6b1");
      paint(0, 0, 100, 3, "#a4a7a8");
    }
  return true;
}
