import { sites } from "./traffic-sites.mjs";
import { geometry } from "./traffic-paths.mjs";

const $ = id => document.getElementById(id);
const count = n => n.toLocaleString("en-US");
const alphabetical = (a, b) => a.title.localeCompare(b.title, "en-US");

// The same local survey grid as the walk. Keep closely spaced East Cambridge
// controls separate and draw a leader to their actual junctions.
function map({streets, water}, pins) {
  const c = $("network").getContext("2d");
  const px = x => 730 + x / 20, py = y => 525 - y / 20;
  function line(points) {
    c.moveTo(px(points[0]/10), py(points[1]/10));
    for (let j = 2; j < points.length; j += 2) c.lineTo(px(points[j]/10), py(points[j+1]/10));
  }
  c.fillStyle = "#a4ccd2";
  for (const polygon of water) {
    c.beginPath();
    for (const ring of polygon) line(ring);
    c.fill("evenodd");
  }
  c.lineCap = "round";
  for (const major of [false,true]) {
    c.beginPath();
    for (const [street, points] of streets.paths) {
      if (/^(Massachusetts Ave|Mass Ave|Alewife Brook|Memorial Dr|Concord Ave|Mt Auburn|Mount Auburn|Cambridge St|Hampshire St|Broadway|Western Ave|Main St|Prospect St)/.test(street) === major) line(points);
    }
    c.lineWidth = major ? 7 : 3;
    c.strokeStyle = major ? "#fffdf0" : "#fefdf9";
    c.stroke();
  }
  const placed = [];
  for (const [site, pin] of pins) {
    const [x,y] = geometry(site.slug).center;
    const u = px(x), v = py(y);
    let a = u, b = v;
    search: for (let radius = 0; radius < 300; radius += 8) {
      for (let i = 0; i < 24; i++) {
        a = u + radius * Math.cos(i * Math.PI / 12);
        b = v + radius * Math.sin(i * Math.PI / 12);
        if (a > 44 && b > 44 && a < 1356 && b < 1006 &&
            placed.every(([l,t]) => Math.hypot(a-l,b-t) > 88)) break search;
      }
    }
    placed.push([a,b]);
    c.strokeStyle = c.fillStyle = "#1d4053";
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(u,v); c.lineTo(a,b); c.stroke();
    c.beginPath(); c.arc(u,v,6,0,2*Math.PI); c.fill();
    pin.style.left = (100*a/1400) + "%";
    pin.style.top = (100*b/1050) + "%";
  }
}

export function intersectionPicker(choose) {
  const dialog = $("picker"), pins = new Map(), rows = new Map();
  const order = [...sites].sort(alphabetical);
  let current, drawn = false;
  function highlight(site) {
    $("pin-title").textContent = site.title;
    $("pin-info").textContent = count(site.motor) + " motor vehicles · " + count(site.bicycle) +
      " bikes · " + site.bins + "/96 intervals";
    for (const [s, row] of rows) {
      row.classList.toggle("hot", site === s);
      pins.get(s).classList.toggle("hot", site === s);
    }
  }
  order.forEach((site,i) => {
    const row = document.createElement("button"), pin = document.createElement("button");
    pins.set(site,pin);
    rows.set(site,row);
    pin.textContent = i + 1;
    pin.title = site.title;
    pin.setAttribute("aria-label", (i+1) + ". " + site.title);
    $("pins").append(pin);
    for (const text of [site.title + (site.bins < 96 ? " *" : ""), count(site.total), count(site.bicycle)]) {
      const span = document.createElement("span");
      span.textContent = text;
      row.append(span);
    }
    const number = document.createElement("i");
    number.textContent = i + 1;
    row.firstChild.prepend(number);
    for (const button of [row,pin]) {
      button.dataset.site = site.slug;
      button.onpointerenter = button.onfocus = () => highlight(site);
      button.onclick = () => {
        dialog.close();
        if (site !== current) choose(site.slug);
      };
    }
  });
  const headings = dialog.querySelectorAll("[data-sort]");
  function sort(key) {
    for (const h of headings) h.setAttribute("aria-pressed", h.dataset.sort === key);
    order.sort(key === "title" ? alphabetical : (a,b) => b[key] - a[key] || alphabetical(a,b));
    $("locations").replaceChildren(...order.map(s => rows.get(s)));
    $("locations").scrollTop = 0;
    if (current) highlight(current);
  }
  for (const h of headings) h.onclick = () => sort(h.dataset.sort);
  sort("total");
  return (site, world) => {
    current = site;
    if (!drawn && world) {
      map(world,pins);
      drawn = true;
    }
    dialog.classList.toggle("no-map", !drawn);
    for (const [s, row] of rows) {
      row.setAttribute("aria-current", site === s);
      pins.get(s).setAttribute("aria-current", site === s);
    }
    highlight(site || order[0]);
    dialog.showModal();
    rows.get(site || order[0]).scrollIntoView({block: "nearest"});
  };
}
