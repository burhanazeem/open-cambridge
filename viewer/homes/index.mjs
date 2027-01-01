import { binSites, drawBins } from "./bins.mjs";
import links from "./links.json" with { type:"json" };
import { current, sameHouse } from "./identity.mjs";
import { roofDetails } from "./roofs.mjs";
import { roofFinishes } from "./finishes.mjs";
import { seatedRoof, signature } from "./roof-levels.mjs";
import { windowMask } from "./overlap.mjs";
import { readings } from "./openings.mjs";
import { chimney, fanPanel } from "./masonry.mjs";
import { crossLanding, flatEntry } from "./entrance.mjs";
import { paths } from "./paths.mjs";
import rows from "./rows.json" with { type:"json" };
import { studies } from "./studies.mjs";
import { houseBatch } from "./batch.mjs";
import { planes, point, wallFrame, supported } from "./frame.mjs";
import { elevations, gambrel } from "./elevations.mjs";
import { porch } from "./porch.mjs";
import { reservoir } from "./reservoir.mjs";
import { fittedSunroom, sunroom, windowSeat, driveGarage, drivePanels } from "./sunroom.mjs";
import { huron } from "./huron.mjs";
import { meacham } from "./meacham.mjs";
import { windowGroup } from "./joinery.mjs";
import { cantedBay } from "./bay.mjs";
import { dormers } from "./dormers.mjs";
import { steepRoof } from "./mansards.mjs";
import { fishScaleShingles } from "./shingles.mjs";
import { homeEntrance, homeEntranceSteps } from "./streets.mjs";
import { groundAt } from "./grade.mjs";
import { neighborRange, neighbors } from "./neighbors.mjs";
import { residentialShell, residentialWing, separateWing } from "./scope.mjs";
import { exteriorSource } from "./evidence.mjs";
import { terrace } from "./terrace.mjs";
import { sherman } from "./sherman.mjs";
import { brattle } from "./brattle.mjs";
import { circle } from "./circle.mjs";
import { cottage } from "./cottage.mjs";
import { holworthy } from "./holworthy.mjs";
import { homer } from "./homer.mjs";
import { elmwood } from "./elmwood.mjs";
import { dana } from "./dana.mjs";
import { glassLobby, slider } from "./apartment.mjs";
import { unionHouse, fixedLight, unionGate } from "./union-house.mjs";
import { bolton } from "./bolton.mjs";
import { mainStreet } from "./main-street.mjs";
import { outbuilding, finishOutbuilding, roofColor } from "../outbuildings/index.mjs";
import { yardFences } from "../outbuildings/fences.mjs";

const eligible = new Set(rows);

function paint(spec) {
  const [wall,trim,accent,sash=trim] = spec.paint.split(" ").map(s => "#"+s);
  return spec.masonry ? {wall,trim,accent,sash,masonry:spec.masonry} : {wall,trim,accent,sash};
}

export function match(b, lots, adjusted=true, model) {
  if (!current || !eligible.has(b[4]) || !residentialShell(b)) return;
  const spec = studies[b[4]];
  if (spec?.mesh && model!==undefined && (!model || signature(model)!==spec.mesh)) return;
  // These openings were read against the adjusted eave. An altered
  // tile must also retire the facade until both can be checked again.
  if (spec?.adjusted && !adjusted) return;
  if (spec?.elmwood && (!residentialWing(b,lots) || lots[719]?.main?.[4]!==7965)) return;
  if (!b.residential) {
    if (!residentialWing(b,lots) || !b[5].every(([i])=>
      eligible.has(lots[i].main[4]) || separateWing(b,lots[i].main))) return;
    // The photographed Elmwood garage has no assigned front door.
    // Other unaddressed wings retain the usual doorless treatment.
    if (!spec?.addresses && !(b[4]===8045 && spec?.elmwood))
      return { wing:true, steep:steepRoof(b) };
  }
  if (!spec) return { ordinary:true, steep:steepRoof(b) };
  if (spec.id !== b[0] || !links[b[4]] || !sameHouse(b,lots,links[b[4]])) return;
  return { spec, source:exteriorSource(b[4]), paint:paint(spec), steep:steepRoof(b) };
}

export function houseOpenings(group,lots,modelFor,frontages,other) {
  const fences=yardFences(group,lots,modelFor,frontages,other);
  const b=group.find(b=>b[4]===15473);
  if (!b || frontages?.has(b[4]) || !modelFor(b[4]) || !match(b,lots)?.spec?.unionHouse) return fences;
  return (...run)=>unionGate(...run) ?? fences?.(...run);
}

function front(b, faces, style, spec, batch, streets, fine, riseAt, panels) {
  const walls = planes(faces), taken = new Set(), frames = new Map(), row = b[4];
  const { bearing, floors, porch:deck } = spec;
  function use(i, angle = bearing) {
    const f = wallFrame(b, walls[i], angle);
    if (f) {
      taken.add(f.reg);
      frames.set(i,f);
    }
    return f;
  }
  function brush(f) {
    return { ...style, row, fine, ...batch.at(row,f), pattern:spec.pattern,
      ground:riseAt && groundAt(riseAt,b,f),
      trim:deck && f.reg===walls[deck.face]?.reg ? deck.trim ?? style.trim : style.trim,
      enclosed:deck?.enclosedPattern, rail:deck?.railColor ?? style.trim,
      stair:deck?.stairColor ?? deck?.railColor ?? style.trim, iron:deck?.iron, turned:deck?.turned,
      riser:deck?.riser ?? 0xc2bcae, tread:deck?.tread ?? 0x877e72 };
  }
  const seen = readings[row] ?? [];
  const main = use(spec.main);
  if (!main) return;
  if (spec.gambrel && !gambrel(main,brush(main))) return;
  const ctx = { walls, use, taken, faces, floors, bearing, brush, streets, seen, caps:[], finishes:new Map() };
  if (spec.sunroom) return sunroom(ctx,main);
  if (spec.circle) return circle(b,ctx,main);
  if (spec.cottage) return cottage(b,ctx,main);
  if (spec.holworthy) return holworthy(b,ctx,main);
  if (spec.homer) return homer(b,ctx,main);
  if (spec.elmwood) return elmwood(b,ctx,main);
  if (spec.balconies) return mainStreet(ctx,main,spec.balconies,panels);
  if (spec.huron) return huron(b,ctx,main,spec.porch,panels);
  if (deck?.meacham) return meacham(b,ctx,main,spec,panels);
  if (spec.bolton) return bolton(ctx,main,spec);
  if (spec.terrace) return terrace(b,ctx,spec);
  const entry = spec.unionHouse ? unionHouse(b,ctx,main,spec.unionHouse) :
    deck?.reservoir ? reservoir(b,ctx,main,deck) :
    deck?.crossLanding ? crossLanding(b,ctx,main,deck) :
    spec.arch ? brattle(b,ctx,main,spec.arch,spec.garden) :
    spec.dana ? dana(ctx,main,spec.dana) :
    spec.lobby ? glassLobby(b,ctx,main,spec.lobby) :
    spec.sherman ? sherman(b,ctx,main) : deck ? porch(b,deck,ctx,main) : spec.noVisibleEntry ?
    {frame:main,shell:faces} : flatEntry(b,spec.entry,ctx,main);
  if (!entry || (deck?.walk && !entry.stair?.mapped)) return;
  for (const stack of spec.chimneys ?? []) chimney(brush(main),...stack);
  const { stair } = entry, { caps } = ctx;
  const bays=spec.bays ?? (spec.bay ? [spec.bay] : []);
  let shell = bays.length ? entry.shell.slice() : entry.shell;
  const entrances=stair ? [{stair,frame:entry.frame}] : [];
  if (entry.second) entrances.push({stair:entry.second,frame:entry.secondFrame ?? entry.frame});
  for (const opt of spec.moreEntries ?? []) {
    const wall=opt.wall==null ? main : use(opt.wall,opt.bearing);
    if (!wall) return;
    const next=flatEntry(b,opt,{...ctx,faces:shell},wall);
    if (!next) return;
    shell=next.shell;
    entrances.push({stair:next.stair,frame:next.frame});
  }
  for (const bay of bays) {
    const f=bay.wall==null ? main : use(bay.wall,bay.bearing);
    if (!f || !cantedBay(ctx,shell,caps,f,bay)) return;
  }
  const frontBrush = brush(entry.frame);
  for (const [x, width, count] of deck?.lower ?? [])
    windowGroup(frontBrush,x,floors[0],width,count,{sill:1.81,h:5.52});
  for (const [i, x, w, count, opt = {}] of spec.windows) {
    const f = use(i,opt.bearing);
    if (!f) return;
    const p = brush(f);
    for (const [j,floor] of (opt.floors ?? floors).entries()) {
      if (opt.levels && !opt.levels.includes(j)) continue;
      const sill = opt.sill ?? 2.02;
      const h = opt.h ?? Math.min(5.34,((opt.floors ?? floors)[j+1] ?? opt.top ?? f.reg.cut)-floor-sill-.915);
      if (!supported(f,x,w+.13,floor+sill-.18,floor+sill+h+.17)) return;
      if (!windowGroup(p,x,floor,w,count,{...opt,h,sill})) return;
    }
  }
  if (spec.attic) {
    const x = spec.peak ?? main.width/2, w = spec.attic === 1 ? 3.12 : 5.45;
    const floor = spec.atticFloor ?? main.reg.cut, h = Math.min(4.33, main.reg.hi-floor-3.58);
    if (h>2.25 && supported(main,x,w+.2,floor+.9,floor+1.28+h))
      windowGroup(brush(main),x,floor,w,spec.attic,{sill:1.1,h});
  }
  for (const [i, angle, openings, opt={}] of seen) {
    const f = use(i, angle);
    if (!f) return;
    const p = brush(f);
    if (opt.fan) {
      const [x,y,w,h]=opt.fan;
      if (!(h>0 && h<=w/2 && w>1.8) || !supported(f,x,w+1.2,y-.1,y+h+.54)) return;
      fanPanel(p,x,y,w,h);
    }
    if (opt.cornice) {
      const w=f.width,h=f.reg.cut;
      const c=opt.cornice===true ? p.trim : opt.cornice;
      p.box(w/2,h-.93,.13,w+.09,.75,.29,c);
      p.box(w/2,h-.33,.217,w+.21,.26,.536,c);
      if (opt.brackets) {
        p.box(w/2,h-1.49,.102,w,.66,.279,c);
        p.box(w/2,h-1.52,.209,w+.18,.112,.438,c);
        p.box(w/2,h-.36,.419,w+.26,.21,.875,c);
        const pitch=(w-1.36)/(opt.brackets-1);
        for (let i=0; i<opt.brackets; i++) {
          const x=.68+i*pitch;
          p.box(x,h-1.41,.254,.275,1.16,.474,c);
          p.box(x,h-.76,.465,.414,.388,.724,c);
          if (fine) p.box(x,h-1.14,.483,.278,.271,.501,c,0,1.05);
        }
      } else if (fine) {
        for (let a=.23; a<w-.09; a+=.42) p.box(a,h-.65,.278,.19,.4,.272,c);
      }
    }
    for (const h of opt.bands ?? (opt.band ? [opt.band] : [])) {
      p.box(f.width/2,h-.49,.101,f.width+.068,.415,.262,p.trim);
      p.box(f.width/2,h-.11,.17,f.width+.11,.143,.402,p.trim);
    }
    for (const [bottom,height,color] of opt.panels ?? []) {
      const w=opt.panelWidth ?? f.width;
      if (!supported(f,w/2,w-.2,bottom,bottom+height)) return;
      p.box(w/2,bottom,.046,w-.06,height,.136,p.trim);
      p.box(w/2,bottom+.42,.118,w-1.23,height-.84,.067,color);
      for (const y of [bottom,bottom+height-.13]) p.box(w/2,y,.14,w+.03,.141,.256,p.trim);
    }
    if (opt.base != null) {
      const openings=[spec.entry,...(spec.moreEntries ?? [])]
        .filter(e=>e?.inset && (e.wall??spec.main)===i)
        .map(({steps,span,x=steps[0]})=>[x-span/2-.26,x+span/2+.26]).sort(([a],[b])=>a-b);
      let start=0;
      for (const [end,next] of [...openings,[f.width,f.width]]) {
        const w=end-start, x=(start+end)/2;
        if (w>.19) {
          if (opt.stone) p.box(x,-.12,.024,w,opt.base+.09,.112,opt.stone);
          else p.footing(x,w,opt.base);
          p.box(x,opt.base-.12,.083,w,.136,.22,p.trim);
        }
        start=next;
      }
    }
    for (const [x,y,w,h,round] of opt.vents ?? []) {
      if (!supported(f,x,w,y,y+h)) return;
      if (round) {
        // Keep louver blades inside the rim, including at the two
        // narrow ends. These are solid vents, with no lit glass.
        p.disk(x,y,.144,w,h,p.trim);
        p.disk(x,y+.144,.169,w-.288,h-.288,0x272628);
        if (fine) {
          for (let j=-3;j<=3;j++) {
            const span=(w-.31)*Math.sqrt(1-(Math.abs(j)/4+.047)**2);
            p.box(x,y+h/2+j*(h-.31)/8,.19,span,.05,.066,p.sash,0,-.31);
          }
          for (const s of [-1,1]) {
            p.box(x+s*w/2,y+h/2-.085,.17,.454,.17,.138,p.trim);
            p.box(x,y+h/2+s*h/2-.191,.17,.179,.382,.133,p.trim);
          }
        }
        continue;
      }
      p.box(x,y,.091,w,h,.101,0x6c6159);
      p.box(x,y+.072,.15,w-.162,h-.149,.042,0x2a2826);
      if (fine) for (let a=.21; a<h-.11; a+=.172)
        p.box(x,y+a,.186,w-.19,.051,.061,0x403937,0,-.34);
    }
    if (opt.leader != null) {
      const height = f.reg.cut;
      p.box(opt.leader,.07,.196,.218,height-.12,.238,p.trim);
      for (let y=2; y<height-.5; y+=8) p.box(opt.leader,y,.194,.277,.112,.269,0xada494);
    }
    if (opt.screen) {
      const [bottom,top,bays]=opt.screen, w=f.width-.53, h=top-bottom;
      if (bays<1 || w/bays<1.2 || !supported(f,f.width/2,w,bottom-.31,top+.34)) return;
      // A fine screen looks into a dark porch. It should not glow
      // like a room at dusk or carry a second set of ordinary sash.
      p.box(f.width/2,bottom,.086,w,h,.21,0x383636);
      for (let j=0;j<=bays;j++) {
        const x=.265+j*w/bays, edge=j===0 || j===bays;
        p.box(x,bottom-.27,.189,edge ? .38 : .152,h+.55,.224,edge ? p.trim : 0x242329);
      }
      for (const y of [bottom-.21,top]) p.box(f.width/2,y,.117,w+.45,.24,.38,p.trim);
      p.box(f.width/2,bottom+.51*h,.201,w,.115,.138,0x212023);
      if (fine) for (let i=0;i<5;i++) p.box(f.width/2,bottom-1.21+i*.186,.093,w-.21,.114,.189,0x514d48);
    }
    for (const [x,y,w,h,count=1,pattern=opt.pattern??p.pattern] of openings) {
      if (!supported(f,x,w+.16,y-.18,y+h+.16)) return;
      if (pattern==="transom") {
        if (!fixedLight(p,x,y,w,h,count,opt.out)) return;
        continue;
      }
      if (pattern==="slider") {
        if (!slider(p,x,y,w,h,count)) return;
        continue;
      }
      const shutters=opt.shutters && (opt.shutterTop==null || y<opt.shutterTop) && opt.shutters;
      if (shutters && !supported(f,x,w+2.27,y+.09,y+h-.08)) return;
      if (!windowGroup(p,x,y,w,count,{ h,pattern,sill:0,z:opt.out??0,shutters,
        trim:opt.trim })) return;
    }
  }
  // The default trim was removed with these frontages. Rejoin the
  // water table and corner boards to the standard detailing on the
  // adjoining walls, keeping open porches and low lights unobstructed.
  for (const [i,f] of frames) {
    if (i===deck?.face || deck?.returns?.includes(i) || f.width<1.42) continue;
    const run=seen.find(([idx])=>idx===i);
    const stop=Math.min(1.75,floors[0]-.43,...(run?.[2] ?? []).map(w=>w[1]-.45));
    const w=f.width, h=f.reg.cut, p=brush(f);
    if (spec.dana || deck?.reservoir && i>=38 && i<=47) continue;
    if (run?.[3]?.base == null && !spec.masonry && !spec.entry?.inset &&
        stop>.58 && supported(f,w/2,w-.09,.45,stop)) {
      p.footing(w/2,w,stop);
      p.box(w/2,stop-.04,.086,w,.16,.195,p.trim);
    }
    if (spec.masonry || spec.stucco || spec.unionHouse || w<4.5 || f.reg.lo>1.4 || h<8) continue;
    const base=run?.[3]?.base ?? Math.max(.24,stop);
    const width=run?.[3]?.corner ?? .365, a=width/2+.0015;
    for (const x of [a,w-a]) {
      if (supported(f,x,width-.056,base,h-.34)) {
        p.box(x,base,.065,width,h-base-.22,.176,p.trim);
        if (width>.8) {
          p.box(x,h-2.52,.136,width+.22,.31,.346,p.trim);
          p.box(x,h-2.21,.167,width+.39,.15,.433,p.trim);
          p.box(x,h-2.06,.105,width,1.57,.31,p.trim);
        }
      }
    }
  }
  const relief = faces.filter(f => !taken.has(f[2]));
  if (ctx.returnFaces) relief.push(...ctx.returnFaces);
  const { finishes }=ctx;
  if (spec.colors) {
    for (const [ids,...finish] of spec.colors) for (const i of ids) {
      if (!walls[i]) return;
      finishes.set(walls[i].reg,finish);
    }
  }
  const walk=deck?.walk && stair ? {x:stair.x,run:stair.run,...deck.walk} : entry.walk;
  return { shell, caps, stair, frame:entry.frame, entrances, relief, finishes, walk };
}

export function drawStudy(b, faces, style, spec, batch, streets, fine = true, riseAt, panels) {
  const trim = batch.trim.length, glass = batch.panes.length, lamps = batch.lamps.length;
  const footings = batch.footings.length;
  const made = front(b, faces, style, spec, batch, streets, fine, riseAt, panels);
  if (!made) {
    // Keep the standard wall, entrance and windows together if a measured
    // attachment ceases to fit after an update to the source geometry.
    batch.trim.length = trim;
    batch.panes.length = glass;
    batch.lamps.length = lamps;
    batch.footings.length = footings;
    return;
  }
  return { ...made, windows:batch.panes.length - glass, boxes:batch.trim.length - trim };
}

export function residentialFronts(group, mats, streets, detail, lots, ground, x, y, riseAt, buildings, terrain) {
  const paving = paths(streets,lots,ground,mats.walk,x,y,Math.max(detail.windows,detail.entry),mats.grass);
  const batch = houseBatch(detail.facadeCell);
  const shrubs=[], bins=[];
  let nearby;
  return {
    shrubs,
    fitted: fittedSunroom,
    bins(b, faces, site) {
      if (!terrain || !buildings || studies[b[4]]) return;
      const lot=lots[b[5][0]?.[0]];
      const carts=binSites(b, faces, site, lot, streets, buildings, paving.nearby);
      if (carts.length) {
        (group.userData.illustratedBins ??= new Set()).add(b[4]);
        bins.push(...carts);
      }
    },
    match: (b,adjusted,model) => match(b,lots,adjusted,model ?? null),
    upperRoof: (b,model) => eligible.has(b[4]) && seatedRoof(b,lots,model,riseAt),
    windowMask: (b,model,faces) => windowMask(b,lots,model,faces),
    outbuilding: (b,model)=>outbuilding(b,lots,model) ?? driveGarage(b,model),
    roofColor,
    finishOutbuilding(b,faces,yard,distance,next) {
      if (yard.driveGarage) return drivePanels(b,faces,batch,distance<detail.trim,riseAt,next,paving.nearby());
      if (yard.apron) paving.add(b,faces,null,yard,next);
      return finishOutbuilding(b,faces,yard,batch,distance<detail.trim,riseAt,next,paving.nearby());
    },
    roofFinishes,
    fishScaleShingles,
    footings:batch.footings,
    entry:batch.entry,
    adjacent(b,models) {
      if (buildings) return (nearby ??= neighbors(buildings,models,riseAt))(b,neighborRange(studies[b[4]]));
    },
    plan: (params,next) => homeEntrance(params,paving.nearby(),riseAt,next),
    planSteps: (params,next) => homeEntranceSteps(params,paving.nearby(),riseAt,next),
    draw(b, faces, style, spec, distance, panels) {
      const study=drawStudy(b,faces,style,spec,batch,streets,distance<detail.trim,riseAt,panels);
      if (study?.windowSeat && distance < detail.windows) windowSeat(group,b,study.windowSeat,distance<detail.trim);
      if (study?.shrubs) for (const [x,d,w,h] of study.shrubs) {
        const [e,n]=point(study.frame,x,d);
        shrubs.push([e,-n,w,h]);
      }
      return study;
    },
    paving,
    dormers: (b, faces, style, slopes, distance, next) =>
      dormers(b,faces,style,slopes,batch,distance<detail.trim,next),
    elevations(b, faces, style, site, distance, spec, next, upper, mask) {
      const fine = distance < detail.trim;
      const roof=roofDetails(b,batch,fine,upper);
      const more=elevations(b,faces,style,site,streets,batch,fine,spec,next,mask);
      return roof ? { ...more, roof } : more;
    },
    flush() { drawBins(ground,bins,terrain); return batch.flush(group,mats); },
  };
}
