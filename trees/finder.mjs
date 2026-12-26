import {
  records, palette, display, category, others, byLabel, nearStreet, nearestStreet,
  streetSearch, readHash, hashFor, reach, treeCircle, radius, recordsAt, shareURL
} from "./records.mjs";
import {createMap} from "./map.mjs";

const $ = id => document.getElementById(id);
const number = n => n.toLocaleString("en-US");
const count = n => number(n) + (n===1 ? " tree record" : " tree records");
const date = stamp => new Date(stamp+"T00:00Z").toLocaleDateString("en-US", {
  timeZone:"UTC", month:"short", day:"numeric", year:"numeric",
});

async function load() {
  const response = await fetch("map.json.gz");
  if (!response.ok) throw Error("Map request returned "+response.status);
  const content = new Uint8Array(await response.arrayBuffer());
  // Some hosts apply Content-Encoding to the already compressed artifact.
  const stream = new Response(content).body;
  const payload = content[0]===31 ? stream.pipeThrough(new DecompressionStream("gzip")) : stream;
  return records(await new Response(payload).json());
}

// Decorative icons are fixed local paths. Source data only appears as text.
const drawings = new Map([
  ["Maple",["M19 31 9 32 10 28 2 19 7 18 6 12 13 15 12 6 16 9 20 1 24 9 28 6 27 15 34 12 33 18 38 19 30 28 31 32 21 31Z","M20 38V10M20 26 10 19M20 26 30 19"]],
  ["Oak",["M20 34C16 29 7 32 10 26Q12 24 8 22C1 17 6 14 10 15Q14 17 11 12C7 4 14 5 16 9C15 1 25-1 25 8Q33 3 29 14C40 11 36 21 31 22C27 25 36 28 27 31Z","M20 38 21 7M21 22 13 17M21 26 29 19M21 16 26 11"]],
  ["Honeylocust",["M19 12C13 0 26-2 21 12Z M18 19C3 17 8 3 18 19Z M22 18C29 3 37 13 22 18Z M17 26C1 26 2 12 17 26Z M21 25C34 10 39 25 21 25Z M16 33C1 35 1 20 16 33Z M20 33C31 17 39 31 20 33Z","M17 38 21 10"]],
  ["Cherry",["M17 20C7 19 1 8 7 8L11 10 11 6C12 0 22 5 21 17C22 4 35 2 34 10L31 13 36 13C42 15 34 25 24 21C34 25 32 36 27 35L24 31 22 36C16 39 15 28 19 23C13 31 2 28 4 23L8 22 5 19Q6 15 17 20Z","M20 23V16M17 19 23 22M17 22 23 19"]],
  ["Ginkgo",["M19 32C15 24 6 23 2 17Q3 9 9 10Q13 3 18 6L20 15 22 5Q29 3 31 9Q37 7 38 17Q26 22 21 32Z","M20 38V20M20 31 10 14M20 31 30 13M20 29 16 9M20 28 25 10"]],
  [others,["M9 30Q1 10 33 4Q36 35 9 30Z","M5 37 28 10M15 25 14 15M20 20H28"]],
  ["",["M21 34Q0 26 11 11L20 3Q39 18 28 30Z","M21 38 20 11M20 26 14 20M20 22 26 15"]],
]);
function leaf(name) {
  const key = category(name);
  const [shape,veins] = drawings.get(key);
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 40 40");
  svg.setAttribute("aria-hidden","true");
  for (const [d, fill] of [[shape,palette.get(key)],[veins,"none"]]) {
    const piece = document.createElementNS(svg.namespaceURI,"path");
    piece.setAttribute("d",d);
    piece.setAttribute("stroke","#203e48");
    piece.setAttribute("stroke-width","1.5");
    piece.setAttribute("fill",fill);
    piece.setAttribute("stroke-linejoin","round");
    piece.setAttribute("stroke-linecap","round");
    svg.append(piece);
  }
  return svg;
}

function sources(data) {
  for (const [key,color] of palette) {
    const item=document.createElement("span");
    item.style.setProperty("--dot",color);
    item.textContent=display(key);
    $("key").append(item);
  }
  for (const source of data.sources) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href=source.url;
    a.textContent=source.label;
    li.append(a," · ",date(source.date));
    $("references").append(li);
  }
  $("snapshot").textContent="The street atlas was checked on "+date(data.date)+". Row numbers refer to that snapshot only.";
  const time = $("credit").querySelector("time");
  time.dateTime = data.sources[0].date;
  time.textContent = date(time.dateTime);
}

function searchStreets(names, choose, current) {
  const input = $("query"), list = $("matches");
  let items = [], index = -1;
  function reset() {
    list.hidden = true;
    input.setAttribute("aria-expanded","false");
    input.removeAttribute("aria-activedescendant");
    index = -1;
    items = [];
  }
  function highlight(i) {
    index = (i+items.length)%items.length;
    [...list.children].forEach((node,k) => node.setAttribute("aria-selected",String(index===k)));
    input.setAttribute("aria-activedescendant",list.children[index].id);
    const active = list.children[index];
    if (active.offsetTop < list.scrollTop) list.scrollTop = active.offsetTop;
    if (active.offsetTop + active.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = active.offsetTop + active.offsetHeight - list.clientHeight;
  }
  function accept(name) {
    reset();
    choose(name);
    input.blur();
  }
  function show() {
    reset();
    $("clear").hidden = !input.value && !current();
    if (!input.value.trim()) return;
    items = streetSearch(names,input.value).slice(0,25);
    list.replaceChildren();
    for (const [i,name] of items.entries()) {
      const li = document.createElement("li");
      li.id="street-"+i;
      li.setAttribute("role","option");
      li.textContent = name;
      li.onmousedown = e=>e.preventDefault();
      li.onclick = ()=>accept(name);
      list.append(li);
    }
    if (!items.length) {
      const li = document.createElement("li");
      li.textContent = "No match. Try a street name.";
      li.setAttribute("aria-disabled","true");
      li.setAttribute("role","option");
      list.append(li);
    }
    list.hidden=false;
    input.setAttribute("aria-expanded","true");
    $("status").textContent = items.length ? items.length+" streets suggested" : "No street found.";
  }
  function sync() {
    reset();
    input.value = current();
    $("clear").hidden = !input.value;
    input.parentNode.classList.toggle("filtered",!!current());
  }
  input.disabled=false;
  input.oninput=show;
  input.onkeydown=e=>{
    if (e.key==="Escape") {sync();e.stopPropagation();}
    if (!["ArrowDown","ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    if (list.hidden) show();
    if (items.length) highlight(e.key==="ArrowDown" ? index+1 : index<0 ? -1 : index-1);
  };
  input.onfocus=()=>input.select();
  input.onblur=sync;
  $("clear").onmousedown=e=>e.preventDefault();
  $("clear").onclick=()=>{accept("");input.focus();};
  $("search").onsubmit=e=>{
    e.preventDefault();
    if (!input.value.trim()) return accept("");
    const result = items[index] || streetSearch(names,input.value)[0];
    if (result) accept(result);
    else show();
  };
  return sync;
}

function finder(data) {
  const map = createMap(data,select);
  sources(data);
  const picker = $("label");
  const options = [null,...[...data.labels.keys()].filter(Boolean).sort(),others,""];
  picker.replaceChildren();
  for (const name of options) picker.add(new Option(name===null ? "All trees" : display(name),name??"all"));
  picker.disabled=false;
  picker.onchange=()=>filter(street,options[picker.selectedIndex]);
  let selected, street, label, nearby, results;
  const buttons = new Map();
  for (const name of palette.keys()) {
    const button = document.createElement("button");
    button.classList.toggle("wideOnly",!["Maple","Oak","Cherry","Ginkgo"].includes(name));
    button.append(leaf(name),display(name),document.createElement("span"));
    button.onclick=()=>filter(street,label===name ? null : name);
    $("legend").append(button);
    buttons.set(name,button);
  }
  const syncSearch = searchStreets(data.names,name=>filter(name,label),()=>street);
  const state = () => ({street,label,selected,date:data.date});

  function detail(tree) {
    $("treeName").textContent = display(tree.name);
    $("drawing").replaceChildren(leaf(tree.name));
    const nearest = nearestStreet(data.streets,tree);
    const near = nearest.distance<180 ? "Near "+nearest.name :
      "About "+number(Math.round(nearest.distance/10)*10)+" ft from "+nearest.name;
    $("near").textContent = near;
    const n = data.labels.get(tree.name);
    $("fact").textContent = !tree.name ? "The City left the name blank for this record." :
      n===1 ? "The only tree record with this label on the map." :
      "One of "+number(n)+" tree records labeled “"+tree.name+"” on the map.";
    if (results===data.trees && n>1) {
      const {total,same} = treeCircle(data.trees,tree);
      const within = "within "+radius+" ft";
      $("fact").textContent = total===1 ? "No other tree records "+within+"." :
        "Of "+count(total)+" "+within+", "+number(same)+" "+
        (same===1 ? "has " : "have ")+(tree.name ? "this label." : "no label.");
    }
    const group = recordsAt(results,tree);
    $("shared").hidden = group.length===1;
    $("identifier").hidden = group.length>1;
    const wireNote = t => t.wire ? " · Overhead wires noted" : "";
    $("identifier").textContent = "City tree file · row "+tree.row+wireNote(tree);
    const rows = $("atPoint");
    rows.replaceChildren();
    rows.onchange = null;
    if (group.length>1) {
      $("sharedCount").textContent = group.length+" records at this point";
      rows.append(...group.map(t=>new Option("Row "+t.row+" · "+display(t.name)+wireNote(t),t.row)));
      rows.value = String(tree.row);
      rows.onchange = () => select(group[rows.selectedIndex]);
    }
    $("walk").href="../walk.html#point="+Math.round(tree.x)+","+Math.round(tree.y);
    $("share").textContent="Copy link";
    $("status").textContent=display(tree.name)+". "+near+". Row "+tree.row+"."+
      (group.length>1 ? " "+$("sharedCount").textContent+"." : "");
  }
  function show({street:name,label:type,selected:tree}, save = true) {
    const resetView = street!==name || label!==type || !save;
    if (street!==name) nearby = nearStreet(data,name);
    if (resetView) results = byLabel(nearby,type);
    street=name; label=type; selected=tree;
    syncSearch();
    picker.selectedIndex = options.indexOf(label);
    picker.parentNode.classList.toggle("filtered",label!==null);
    $("total").textContent = count(results.length);
    if (street) {
      const distance = document.createElement("span");
      distance.textContent=" within "+reach+" ft";
      $("total").append(distance);
    }
    $("reset").hidden = !street && label===null;
    const leaveBrowse = results.length===1 && selected &&
      [$("random"),$("next")].includes(document.activeElement);
    $("random").disabled = !results.length;
    $("random").hidden = results.length===1 && !!selected;
    $("next").disabled = !results.length || (results.length===1 && !!selected);
    $("next").textContent = selected ? "Next record →" : "Browse →";
    $("legend").hidden = !!selected;
    $("detail").hidden = !selected;
    if (selected) detail(selected);
    else {
      for (const [key,button] of buttons) {
        button.setAttribute("aria-pressed",String(key===label));
        const length=byLabel(nearby,key).length;
        button.querySelector("span").textContent=number(length);
        button.setAttribute("aria-label",display(key)+", "+count(length));
      }
    }
    if (leaveBrowse) $("close").focus({preventScroll:true});
    map.update(results,street,tree,resetView);
    if (save) {
      const hash = hashFor(state());
      if (hash!==location.hash) history.pushState(null,"",location.pathname+location.search+hash);
    }
  }
  function filter(street,label) {show({street,label,selected:null});}
  function select(tree) {show({...state(),selected:tree});}
  function restore() {
    const valid = readHash(data,location.hash);
    show(valid || {street:"",label:null,selected:null},false);
    if (!valid) $("total").textContent="Link unavailable · Showing all trees";
  }
  $("random").onclick=()=>{
    let index = Math.floor(Math.random()*results.length);
    if (results[index]===selected) index=(index+1)%results.length;
    select(results[index]);
  };
  $("next").onclick=()=>select(results[(results.indexOf(selected)+1)%results.length]);
  $("reset").onclick=()=>filter("",null);
  $("close").onclick=()=>{filter(street,label); $("random").focus({preventScroll:true});};
  $("share").onclick=async()=>{
    const url = shareURL(location,state());
    try {
      await navigator.clipboard.writeText(url);
      if (url===shareURL(location,state())) $("share").textContent="Copied!";
    } catch {
      prompt("Copy this tree link",url);
    }
  };
  window.addEventListener("keydown",e=>{
    if (e.key==="Escape" && !$("sources").open && selected && e.target!==picker && e.target!==$("atPoint")) $("close").click();
  });
  window.addEventListener("hashchange",restore);
  restore();
}

$("about").onclick = ()=>$("sources").showModal();
load().then(finder).catch(error=>{
  console.error(error);
  $("problem").hidden=false;
  $("total").textContent="Map unavailable";
});
