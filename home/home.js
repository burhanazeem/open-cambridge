const byId = id => document.getElementById(id);
const views = {
  'street-view': ['walk/layers-day.jpg', 'A Cambridge street lined with bay windows and trees',
    'Drag to see the street at dusk. We’re still adding details across the city.', 'Walk Cambridge', 'walk.html'],
  buildings: ['home/model.jpg', 'A miniature of Central Square with colorful rooftops and street trees',
    'Zoom in on Central Square. Can you find your favorite storefront?', 'Explore Central Square', 'Cambridge.html#central'],
  lots: ['home/lots.svg', 'Lots, sidewalks, trees and buildings on a Cambridge block',
    'Find lot boundaries, buildings, trees and sidewalks across Cambridge.', 'Open 2026 map', 'baseline.html']
};
const buttons = document.querySelectorAll('[data-view]');
const slider = byId('reveal');
function reveal() {
  byId('scene').style.setProperty('--split', slider.value + '%');
  slider.setAttribute('aria-valuetext', slider.value + '% daylight, ' + (100-slider.value) + '% dusk');
  document.querySelector('.start').hidden = slider.value < 25;
  document.querySelector('.end').hidden = slider.value > 75;
  byId('jump').href = slider.value < 48 ? 'walk.html?light=rain' : slider.value > 48 ? 'walk.html?light=day' : 'walk.html';
}
slider.addEventListener('input', reveal);
function display(hash) {
  const key = hash === 'streets' ? 'lots' : hash === 'rain' ? 'street-view' : hash;
  if (!Object.hasOwn(views, key)) return;
  const [src, alt, text, label, url] = views[key];
  byId('base').src = src;
  byId('base').alt = alt;
  byId('light').hidden = key !== 'street-view';
  byId('note').textContent = text;
  byId('jump').textContent = label + ' →';
  byId('jump').href = url;
  if (key === 'street-view') {
    if (hash === 'rain') slider.value = 0;
    reveal();
  }
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === key)));
}
buttons.forEach(b => b.addEventListener('click', () => {
  display(b.dataset.view);
  history.replaceState(null, '', '#' + b.dataset.view);
}));
const restore = () => display(location.hash.slice(1) || 'street-view');
restore();
window.addEventListener('hashchange', restore);
const copy = byId('copy');
let reset;
copy.addEventListener('click', async () => {
  clearTimeout(reset);
  const prompt = byId('prompt');
  try {
    await navigator.clipboard.writeText(prompt.value);
    copy.textContent = '✓ Copied';
    byId('status').textContent = 'Paste it into your assistant.';
  } catch {
    prompt.focus();
    prompt.select();
    prompt.setSelectionRange(0,prompt.value.length);
    copy.textContent = 'Copy prompt';
    byId('status').textContent = 'Prompt selected. Use Copy on your device or press ⌘C or Ctrl+C.';
    return;
  }
  reset = setTimeout(() => {
    copy.textContent = 'Copy prompt';
    byId('status').textContent = '';
  }, 4500);
});

const film = document.getElementById('film');
const poster = document.getElementById('poster');
const play = document.getElementById('play');
function showFilm(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  poster.hidden = true;
  film.hidden = false;
  film.focus({preventScroll:true});
  film.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  if (film.paused) film.play().catch(() => { film.controls = true; });
}
for (const trigger of [play,poster]) trigger.addEventListener('click',showFilm);
film.addEventListener('error',()=>{
  film.hidden = true;
  poster.hidden = false;
  poster.removeEventListener('click',showFilm);
  play.removeEventListener('click',showFilm);
});

// Keep both peak hours tied to the contributor's published scenario.
async function trafficComparison() {
  const response = await fetch('examples/car-free-harvard-square/flows.csv');
  if (!response.ok) return;
  // The current file has plain, unquoted fields. Fall back to the study links if that changes.
  const csv = await response.text();
  if (csv.includes('"')) return;
  const [head,...rows] = csv.trim().split(/\r?\n/).map(line => line.split(','));
  const roads = new Map();
  for (const row of rows) {
    const get = key => row[head.indexOf(key)];
    const street = get('street'), direction = get('direction'), peak = get('peak');
    if (!street || !direction || !['morning','evening'].includes(peak)) return;
    const pair = [get('today'),get('outline_buses_in_tunnel')];
    if (!pair.every(v => /^\d+$/.test(v))) return;
    const key = street + ' · ' + direction;
    if (!roads.has(key)) roads.set(key, {});
    roads.get(key)[peak] = pair.map(Number);
  }
  const select = byId('road');
  for (const [name,peaks] of roads) {
    if (!peaks.morning || !peaks.evening) return;
    select.add(new Option(name.replace('Turnaround by the Old Burying Ground','Garden St turnaround'), name, false, name === 'Mason St · eastbound'));
  }
  if (!select.length) return;
  function compare() {
    const peaks = roads.get(select.value);
    byId('units').textContent = select.value + ' · Modeled vehicles per hour';
    byId('estimates').replaceChildren();
    for (const [label,[today,plan]] of [['AM',peaks.morning],['PM',peaks.evening]]) {
      const row = byId('estimates').insertRow(), th = document.createElement('th');
      th.scope = 'row';
      th.textContent = label;
      row.append(th);
      for (const n of [today,plan,plan-today]) {
        const cell = row.insertCell();
        cell.textContent = (cell.cellIndex === 3 && n > 0 ? '+' : '') + n.toLocaleString('en-US');
      }
    }
  }
  select.addEventListener('change', compare);
  compare();
  byId('flows').hidden = false;
}
trafficComparison().catch(() => { byId('flows').hidden = true; });
