import { scenarios, projectChecks, volumes } from "./envelope.mjs";

export function scenarioPanel(data, loc, area, baseOnly) {
  const model = scenarios(data, loc, area);
  if (!model) return "";
  const { base, top, aho, required, tall } = model;
  const parts = data.lots[loc][0];
  // On a split parcel the highest conditional floor can be lower than a
  // different district's base. The checkbox must still control that floor.
  const conditional = Math.max(0, ...volumes(parts).filter(v => v.conditional).map(v => v.top));
  const width = Math.max(top, aho?.[1] || 0);
  const row = (label, feet, color) => '<div class="scenarioRow"><span>' + label + '</span><span><i style="width:' +
    (100 * feet / width) + '%;background:' + color + '"></i></span><b>' + feet + ' ft</b></div>';
  const ft = n => n.toLocaleString("en-US") + " ft²";
  // §§17.705.3 and 17.805.3 differ at 7–8 stories. The public portion
  // starts at 9 stories in both and counts toward the total.
  const from = parts[0][0].startsWith("CAM-") ? 7 : 9;
  return (conditional ? '<label class="extraHeight"><input type="checkbox" id="extraHeight"' +
    (baseOnly ? "" : " checked") + '> Show conditional height</label>' : "") +
    (required ? '<p>Estimated open space needed on this lot is ' + ft(required) + '.</p>' : "") +
    (tall ? '<p>Estimated open space needed at ' + from + '+ stories is ' + ft(tall[0]) +
      '. At 9+ stories, that includes ' + ft(tall[1]) + ' for public or publicly beneficial use.</p>' : "") +
    '<details class="scenario"><summary>Compare housing scenarios</summary>' +
    (parts.length > 1 ? '<p>Each bar shows the highest drawn floor in that category. They may be in different districts.</p>' : "") +
    row("Base", base, "#2a8a98") + (conditional ? row("Conditional", conditional, "#ad6509") : "") +
    (aho ? row("100% affordable", aho[1], "#775999") +
      '<p>The reference limits under the Affordable Housing Overlay (§11.207) are ' + aho[0] + ' stories and ' + aho[1] +
      ' ft for qualifying projects. This compares heights only. Check separate yards, corridor, square and existing-building rules.</p>' :
      '<p>Affordable Housing Overlay height needs review because district limits vary across this site or by condition.</p>') +
    '<a target="_blank" rel="noopener" href="https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART11.000SPRE_11.200INZOINHO">Article 11 ↗</a>' +
    '<p>Check common inclusionary housing thresholds for your proposal. Enter building height and stories above grade. ' +
    'Use project totals from lines 5d and 6d of the City form. Check conversions, existing units and phasing.</p>' +
    '<a target="_blank" rel="noopener" href="https://www.cambridgema.gov/-/media/files/cdd/housing/inclusionary/ihpplanform.pdf#page=2">City inclusionary housing form ↗</a>' +
    '<div class="proposal">' +
    [["stories","Stories"],["height","Height (ft)"],["units","Units (5d)"],["residential","Gross residential ft² (6d)"]].map(([key,label]) =>
      '<label>' + label + '<input type="number" min="0" step="' + (key === "height" || key === "residential" ? "any" : "1") +
      '" name="' + key + '"></label>').join("") + '</div><output aria-live="polite"></output></details>';
}

export function wireProposal(el, data, loc) {
  const fields = [...el.querySelectorAll(".proposal input")];
  const out = el.querySelector(".scenario output");
  if (!out) return;
  const parts = data.lots[loc][0];
  function update() {
    if (fields.some(f => !f.validity.valid)) {
      out.textContent = "Use nonnegative values and whole numbers for units and stories.";
      return;
    }
    const values = Object.fromEntries(fields.map(f => [f.name, f.valueAsNumber]));
    const reasons = new Set();
    for (const [code, , , , tiers = []] of parts) {
      const rule = data.rules[code];
      for (const reason of projectChecks(rule, values)) reasons.add(reason);
      // Outside the corridors, C-1 and districts following it have an
      // inclusionary tier only on eligible lots. Use the packed schedule,
      // which already screens both area sources, never the display area.
      if (rule[10]) continue;
      const first = tiers.findIndex(([, , flags]) => flags & 2);
      if (first > 0) {
        const [stories, feet] = tiers[first - 1];
        if (values.stories > stories || values.height > feet) reasons.add(code + " conditional height");
      }
    }
    const partial = fields.some(f => f.value === "");
    const result = reasons.size ? "Review inclusionary housing for " + [...reasons].join(", ") + "." :
      partial ? "" : "No modeled inclusionary threshold met. This does not establish that the proposal is allowed.";
    out.textContent = [result, partial && "Complete all four fields to finish the check.",
      parts.length > 1 && "Check which district covers the proposed work."].filter(Boolean).join(" ");
  }
  fields.forEach(f => f.addEventListener("input", update));
  update();
}
