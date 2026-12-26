const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
const date = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
function make(tag, text) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
}

function row(body, label, ...values) {
  const tr = make('tr'), heading = make('th', label);
  heading.scope = 'row';
  tr.append(heading, ...values.map(value => value instanceof Node ? value : make('td', value)));
  $(body).append(tr);
}

// A shared zero line keeps a net loss below zero. The full data table follows the plots.
function plot(id, years, key, partial) {
  const values = years.map(r => r[key]);
  const top = Math.max(0, ...values), bottom = Math.min(0, ...values);
  const scale = n => 100 * n / (top - bottom || 1) + '%';
  $(id).style.setProperty('--zero', scale(-bottom));
  for (const r of years) {
    const value = r[key], item = make('div'), bar = make('div');
    const full = r.year + (r.year === partial ? ' (partial)' : '');
    item.className = r.year === partial ? 'partial' : '';
    item.title = full + ' · ' + fmt(value);
    item.setAttribute('role', 'img');
    item.setAttribute('aria-label', item.title);
    bar.style.height = scale(Math.abs(value));
    bar.style.bottom = scale(Math.min(value, 0) - bottom);
    if (value < 0) bar.className = 'loss';
    bar.append(make('b', fmt(value)));
    item.append(bar, make('span', '’' + String(r.year).slice(-2)));
    $(id).append(item);
  }
}

function annual(data) {
  const {years, mid_projects: projects} = data;
  const last = years.at(-1), partial = data.partial_year;
  const yearLabel = year => year + (year === partial ? ' (partial)' : '');
  $('headline').textContent = 'In ' + yearLabel(last.year) + ', the City recorded ' + fmt(last.mid_size_projects)
    + ' projects with 4–49 new homes. Together they accounted for ' + fmt(last.mid_size_new_units)
    + ' new homes. Across all project sizes, the net change was ' + signed(last.net_units) + ' homes.';
  plot('mid', years, 'mid_size_projects', partial);
  plot('net', years, 'net_units', partial);
  $('partial').textContent = 'Striped bars show partial ' + partial
    + ' data. The City updated this file on August 26, 2026. It gives a permit year without an exact cutoff date.';
  for (const r of years) {
    row('years', yearLabel(r.year), r.mid_size_projects, r.mid_size_new_units, signed(r.net_units_large),
      signed(r.net_units - r.net_units_large), signed(r.net_units));
    $('year').add(new Option(yearLabel(r.year), r.year));
  }
  function update() {
    const year = Number($('year').value);
    const records = projects.filter(p => p.year === year);
    $('projectRows').replaceChildren();
    for (const p of records) row('projectRows', p.project_id, p.address, p.starts, signed(p.net_units));
    const count = records.length;
    $('selected').textContent = count + (count === 1 ? ' project' : ' projects') + ' · '
      + records.reduce((sum, r) => sum + r.starts, 0) + ' new homes';
  }
  $('year').value = last.year;
  $('year').addEventListener('change', update);
  update();
}

function sizes({coverage, sizes, nine_units: nine}) {
  const periods = ['before', 'after'];
  for (const period of periods) {
    const c = coverage[period], sample = make('div');
    const pct = c.permits ? Math.round(100 * c.with_area / c.permits) + '%' : '—';
    sample.append(make('b', period === 'before' ? 'Before the change' : 'Since the change'),
      make('span', date(c.applied_from) + ' – ' + date(c.applied_to)),
      make('strong', c.with_area + ' of ' + c.permits + ' (' + pct + ')'),
      make('span', 'reported positive floor area'),
      make('span', c.charted + ' in the range shown below'));
    $('coverage').append(sample);
  }
  const max = Math.max(1, ...sizes.flatMap(r => [r.before, r.after]));
  for (const bin of sizes) {
    const start = bin.thousand * 1000;
    row('bins', fmt(start) + '–<' + fmt(start + 1000), ...periods.map(period => {
      const cell = make('td'), bar = make('i');
      bar.style.width = (bin[period] / max * 100) + '%';
      cell.append(bar, make('b', bin[period]));
      return cell;
    }));
  }
  const {before, after} = coverage;
  $('outside').textContent = 'Outside this range, ' + before.below_range + ' permits before and ' + after.below_range
    + ' since reported positive areas under 4,000 sq ft. Another ' + before.above_range + ' before and ' + after.above_range
    + ' since reported at least 15,000 sq ft. Applicants can include nonresidential space, and some entries look like data errors.';
  $('nine').textContent = 'Across all included permits, even those missing floor area, ' + nine.before
    + ' before the change and ' + nine.after + ' since listed exactly nine proposed homes.';
}

async function load() {
  try {
    const response = await fetch('data.json', {cache: 'no-cache'});
    if (!response.ok) throw Error('Housing data returned HTTP ' + response.status);
    const data = await response.json();
    annual(data);
    sizes(data);
    $('charts').hidden = false;
    $('status').hidden = true;
  } catch (error) {
    console.error(error);
    const retry = make('button', 'Reload');
    retry.onclick = () => location.reload();
    $('status').replaceChildren('The charts could not load. Try again or download the tables below. ', retry);
  }
}
load();
