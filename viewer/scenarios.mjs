import { scenarios, projectChecks } from "./envelope.mjs";

export function scenarioPanel(data, loc, area, baseOnly) {
  const model = scenarios(data, loc, area);
  if (!model) return "";
  const { base, top, aho, required, tall } = model;
  const width = Math.max(top, aho?.[1] || 0);
  const row = (label, feet, color) => '<div class="scenarioRow"><span>' + label + '</span><span><i style="width:' +
    (100 * feet / width) + '%;background:' + color + '"></i></span><b>' + feet + ' ft</b></div>';
  const ft = n => n.toLocaleString("en-US") + " ft²";
  return (top > base ? '<label class="extraHeight"><input type="checkbox" id="extraHeight" ' +
    (baseOnly ? "" : "checked") + '> Show conditional height</label>' : "") +
    (required ? '<p>Estimated open space needed on this lot: ' + ft(required) + '.</p>' : "") +
    (tall ? '<p>At 9+ stories, reserve about ' + ft(tall[0]) + ' of open space, including ' + ft(tall[1]) + ' for public or publicly beneficial use.</p>' : "") +
    '<details class="scenario"><summary>Compare housing scenarios</summary>' +
    row("Base", base, "#2a8a98") + (top > base ? row("Conditional", top, "#ad6509") : "") +
    (aho ? row("100% affordable", aho[1], "#775999") +
      '<p>Affordable Housing Overlay (§11.207): ' + aho[0] + ' stories, ' + aho[1] +
      ' ft as a starting point for qualifying projects. Height only. Confirm separate yards, corridor, square and existing-building rules.</p>' :
      '<p>Affordable Housing Overlay height needs review because district limits vary across this site or by condition.</p>') +
    '<a target="_blank" rel="noopener" href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART11.000SPRE_11.200INZOINHO">Article 11 ↗</a>' +
    '<p>Screen common inclusionary triggers. Enter your proposed building, not the entire envelope.</p>' +
    '<div class="proposal">' +
    [["stories","Stories"],["height","Height (ft)"],["units","New units"],["residential","New housing (ft²)"]].map(([key,label]) =>
      '<label>' + label + '<input type="number" min="0" step="' + (key === "height" || key === "residential" ? "any" : "1") +
      '" name="' + key + '"></label>').join("") + '</div><output aria-live="polite"></output></details>';
}

export function wireProposal(el, data, loc) {
  const fields = [...el.querySelectorAll(".proposal input")];
  const out = el.querySelector("output");
  if (!out) return;
  function update() {
    const values = Object.fromEntries(fields.map(f => [f.name, f.valueAsNumber]));
    const reasons = new Set(data.lots[loc][0].flatMap(([code]) => projectChecks(data.rules[code], values)));
    out.textContent = fields.some(f => !f.validity.valid) ? "Check the entered values." :
      reasons.size ? "Review inclusionary housing for " + [...reasons].join(", ") + "." :
      fields.some(f => !f.value) ? "Complete all four fields to check size and corridor height." :
      "No size or corridor trigger found. Conditional tiers may still require inclusionary housing.";
  }
  fields.forEach(f => f.addEventListener("input", update));
  update();
}
