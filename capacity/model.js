/* A proposal replaces today's buildings. Keep countable lots and paired comparisons separate. */
(function (root) {
  'use strict';
  const sum = a => a.reduce((n,x) => n+x, 0);
  function estimate(plan, size, efficiency) {
    if (!Number.isFinite(size) || size <= 0 || !(efficiency > 0 && efficiency <= 100)) throw RangeError('Invalid assumptions');
    const gross = sum(plan.floors);
    const residential = gross - plan.active;
    const net = residential * efficiency / 100;
    const homes = Math.floor((net + 1e-7) / size);
    const threshold = homes >= 10 || residential >= 10000 - 1e-7;
    const inclusionary = !!(plan.flags & 2) || threshold;
    return {gross, residential, net, homes, threshold, inclusionary, affordable:inclusionary ? net * .2 : 0};
  }

  function evaluate(lot, settings, pick) {
    const options = lot.plans.map(p => estimate(p, settings.size, settings.efficiency));
    if (!options.length) return {options, status:'hold', included:false, delta:null};
    // When a taller design loses space to a plaza or an active-use reservation,
    // keep the lower design if it yields as many whole homes.
    let index = 0;
    if (Number.isInteger(pick) && options[pick]) index = pick;
    else if (settings.conditional) {
      for (let i=1; i<options.length; i++) if (options[i].homes > options[index].homes) index = i;
    }
    const value = options[index], plan = lot.plans[index];
    // Hold the cohort fixed when comparing heights. If any design meets the
    // residential review threshold, make the whole site opt-in for both.
    const large = options.some(o => o.residential >= 75000);
    const excluded = [];
    if (large && !settings.large) excluded.push('Large project');
    if (lot.crossing && !settings.crossing) excluded.push('Footprint crosses boundary');
    const included = !excluded.length;
    const delta = lot.units == null ? null : value.homes - lot.units;
    const status = !included ? 'separate' : delta == null ? 'unknown' : delta <= 0 ? 'none'
      : delta <= 4 ? 'few' : delta <= 12 ? 'some' : 'many';
    return {...value, index, plan, options, large, excluded, included, delta, status};
  }

  function total(rows) {
    const result = {count:0, paired:0, homes:0, listed:0, delta:0, additions:0, losses:0,
      conditional:0, active:0, inclusionary:0, skipped:0, held:0};
    for (const p of rows) {
      const v = p.value;
      if (!v.included) {
        if (v.status === 'separate') result.skipped++;
        else result.held++;
        continue;
      }
      result.count++;
      result.homes += v.homes;
      if (v.plan.flags) result.conditional++;
      if (v.plan.flags & 1) result.active++;
      if (v.inclusionary) result.inclusionary++;
      if (v.delta == null) continue;
      result.paired++;
      result.listed += p.units;
      result.delta += v.delta;
      if (v.delta > 0) result.additions += v.delta;
      else result.losses -= v.delta;
    }
    return result;
  }
  const exported = {estimate, evaluate, total};
  if (typeof module !== 'undefined') module.exports = exported;
  else root.ZonedCapacity = exported;
})(globalThis);
