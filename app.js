"use strict";
const catalog = [
  ["orbit","Physics","Circular orbits","Explore how altitude changes a satellite’s speed and period.","gravity earth satellite"],
  ["molecules","Chemistry","Molecular geometry","Compare bond angles and lone pairs in four molecules.","vsepr water ammonia methane CO2 carbon dioxide"],
  ["cell","Biology","Plant cell","Open a cell and inspect its organelles and membranes.","photosynthesis chloroplast mitochondria nucleus vacuole"],
  ["projectile","Physics","Projectile motion","Launch a ball and resolve its motion into components.","trajectory velocity acceleration kinematics vectors"],
  ["crystal","Chemistry","Ionic crystals","Slice a sodium chloride lattice to find nearest neighbors.","NaCl salt coordination ions"],
  ["dna","Biology","DNA double helix","Trace two strands and inspect complementary base pairs.","genetics nucleotide hydrogen bonds"]
];
const subjects = {"All subjects":"grid",Physics:"atom",Chemistry:"flask",Biology:"leaf"};
const labs = new Map(), files = new Map(), scores = new Map();
function registerLab(id, lab) { labs.set(id,lab); }
function loadLab(id) {
  const subject = catalog.find(row=>row[0]===id)[1].toLowerCase();
  if (!files.has(subject)) files.set(subject,new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src=subject+".js"; script.onload=resolve; script.onerror=reject;
    document.head.append(script);
  }));
  return files.get(subject).then(()=>labs.get(id));
}
const icon=name=>`<svg aria-hidden="true" class="icon"><use href="#${name}"/></svg>`;
const defaults=lab=>Object.fromEntries(lab.controls.map(c=>[c.key,c.value]));
$("browse").innerHTML=icon("cube")+"Labs";
$("history").innerHTML=icon("statsIcon")+"Progress";
$("guideButton").innerHTML=icon("help")+"<span>How to use</span>";
$("guideButton").setAttribute("aria-label","How to use");
$("guideButton").onclick=()=>{pause();$("guide").showModal();};
$("history").onclick=()=>{
  pause();
  $("scores").innerHTML=catalog.map(([id,,title])=>`<a class="row" href="#${id}"><span>${title}</span><b>${scores.get(id)?.text || "Not completed"}</b></a>`).join("");
  $("records").showModal();
};
$("scores").onclick=()=>$("records").close();
for(const button of document.querySelectorAll(".close")) button.onclick=()=>button.closest("dialog").close();

let filter="All subjects";
$("filters").innerHTML=Object.entries(subjects).map(([name,glyph])=>`<button data-name="${name}">${icon(glyph)}${name}</button>`).join("")+'<span id="count" aria-live="polite"></span>';
$("filters").onclick=e=>{
  const button=e.target.closest("button");
  if(button){filter=button.dataset.name;filterCards();}
};
$("clear").onclick=()=>{filter="All subjects";$("find").value="";filterCards();};
$("find").oninput=filterCards;
function filterCards() {
  const search=$("find").value.trim().toLowerCase();
  let count=0;
  for (const row of catalog) {
    const shown=(filter==="All subjects"||row[1]===filter) && row.join(" ").toLowerCase().includes(search);
    $("card-"+row[0]).hidden=!shown;
    if(shown) count++;
  }
  $("count").textContent=count+(count===1?" concept":" concepts");
  $("empty").hidden=!!count;
  for(const b of $("filters").querySelectorAll("button")) b.setAttribute("aria-pressed",b.dataset.name===filter);
}

// Only build previews that scroll into view. Full models are created on entering a lab.
const previews = new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries) if(isIntersecting) {
    previews.unobserve(target);
    const id=target.dataset.id;
    loadLab(id).then(lab=>{
      const s=defaults(lab);
      if(id==="molecules"){s.molecule="methane";s.pairs=false;}
      if(id==="orbit")s.vectors=false;
      const {shapes}=lab.build(s,id==="projectile"?.62:0);
      const [yaw,pitch,zoom,offset=0]={
        orbit:[.26,.28,1.39],molecules:[.6,-.26,1.65],cell:[.52,.36,1.37],
        projectile:[-.29,.39,1.59,.035],crystal:[.65,.44,1.32],dna:[.58,.07,1.32]
      }[id]||lab.view;
      const observer=new ResizeObserver(()=>{
        if(target.clientWidth) renderModel(target,shapes,{yaw,pitch,zoom:zoom||1,dx:0,dy:offset*target.clientHeight},null,false,true);
      });
      observer.observe(target);
    }).catch(()=>{target.replaceWith("Preview unavailable");});
  }
});
$("cards").innerHTML=catalog.map(([id,subject,title,description])=>`
  <a class="card lessonCard ${subject}" id="card-${id}" href="#${id}">
    <div class="art ${id}"><canvas aria-hidden="true" data-id="${id}"></canvas><span class="badge">${icon("cube")}3D</span></div>
    <div class="caption"><div class="subject">${icon(subjects[subject])}${subject}</div>
      <div class="row"><h2>${title}</h2>${icon("arrow")}</div><p>${description}</p></div>
  </a>`).join("");
for(const canvas of $("cards").querySelectorAll("canvas")) previews.observe(canvas);
filterCards();

let current,lab,values,scene,selected,solo=false,position=0,frame=null;
const viewer=modelViewer($("model"),id=>choose(id));
const tools=[
  ["moveMode","Move","move",()=>{const on=$("moveMode").getAttribute("aria-pressed")!=="true";$("moveMode").setAttribute("aria-pressed",on);viewer.pan(on);$("hint").textContent=on?"Drag to move":"Drag to rotate · Select a part";}],
  ["closer","Zoom in","+",()=>viewer.zoom(1.22)],
  ["farther","Zoom out","−",()=>viewer.zoom(1/1.22)],
  ["home","Reset view","reset",()=>viewer.reset()]
];
for(const [id,title,glyph,action] of tools){
  const b=document.createElement("button");
  b.id=id;b.title=title;b.setAttribute("aria-label",title);
  b.innerHTML=glyph.length===1?glyph:icon(glyph);
  b.onclick=action;$("tools").append(b);
}
function choose(id){
  if(!scene.parts[id])return;
  if(current==="dna" && id.startsWith("pair") && values.inspect!==Number(id.slice(4))){
    values.inspect=Number(id.slice(4));
    syncControls();
    scene=lab.build(values,position);
    updateStats();
  }
  selected=id;
  for(const b of $("parts").children){
    b.setAttribute("aria-pressed",b.dataset.part===id);
    b.lastChild.textContent=scene.parts[b.dataset.part].name;
  }
  const part=scene.parts[id];
  const list=$("parts"), entry=list.querySelector('[aria-pressed=true]');
  if(entry && (entry.offsetTop<list.scrollTop || entry.offsetTop+entry.offsetHeight>list.scrollTop+list.clientHeight)) list.scrollTop=entry.offsetTop-5;
  $("partTag").textContent=(solo?"Isolated · ":"")+part.name;
  $("detail").innerHTML=`<strong>${part.name}</strong><p>${part.description}</p>`;
  $("solo").textContent=solo?"Show all":"Isolate";
  $("solo").setAttribute("aria-pressed",solo);
  viewer.show(scene.shapes,selected,solo);
}
$("solo").onclick=()=>{solo=!solo;viewer.reset();choose(selected);};
$("parts").onclick=e=>{const b=e.target.closest("button");if(b)choose(b.dataset.part);};
function updateStats(){
  $("stats").innerHTML=scene.stats.map(([name,value])=>`<div>${name}<strong>${value}</strong></div>`).join("");
}
function updateTime(){
  if(!lab.rate) return;
  $("scrub").value=position;
  $("scrub").style.setProperty("--value",position*100+"%");
  const t=scene.duration*position;
  $("elapsed").textContent=!scene.duration?"Raise angle or height":lab.loop?(t/60).toFixed(1)+" min · "+lab.rate+"×":t.toFixed(2)+" s";
  $("scrub").setAttribute("aria-valuetext",$("elapsed").textContent);
  $("scrub").disabled=$("start").disabled=!scene.duration;
  $("start").textContent=frame!==null?"Pause":position===1?"Replay":position?"Resume":"Play";
  $("live").textContent=scene.live||"";
  $("live").hidden=!scene.live;
}
function pause(){cancelAnimationFrame(frame);frame=null;if(scene && lab?.rate) updateTime();}
function seek(p){
  position=p;
  scene=lab.build(values,position);
  updateTime();
  viewer.show(scene.shapes,selected,solo);
}
$("scrub").oninput=()=>{const p=$("scrub").valueAsNumber;pause();seek(p);};
$("start").onclick=()=>{
  if(frame!==null){pause();return;}
  if(position===1)seek(0);
  let last=performance.now();
  function tick(now){
    const next=position+Math.max(0,now-last)*lab.rate/(1000*scene.duration);
    last=now;
    frame=next>=1 && !lab.loop?null:requestAnimationFrame(tick);
    seek(lab.loop?next%1:Math.min(1,next));
  }
  frame=requestAnimationFrame(tick);
  updateTime();
};
function rebuild(){
  pause();position=0;
  scene=lab.build(values,position);
  updateStats();updateTime();
  $("parts").innerHTML=Object.entries(scene.parts).map(([key,part])=>
    `<button data-part="${key}"><i style="background:${part.color}"></i><span>${part.name}</span></button>`).join("");
  if(!selected && current==="dna")selected="pair"+values.inspect;
  if(!scene.parts[selected]) {selected=Object.keys(scene.parts)[0];solo=false;}
  choose(selected);
}
function syncControls(){
  for(const c of lab.controls){
    const el=$("input-"+c.key);
    if(c.type==="checkbox"){el.checked=values[c.key];continue;}
    if(c.maxKey){
      el.max=values[c.maxKey];
      values[c.key]=Math.min(values[c.key],Number(el.max));
    }
    el.value=values[c.key];
    if(c.type==="range"){
      $("read-"+c.key).textContent=values[c.key]+c.unit;
      el.style.setProperty("--value",(el.value-el.min)*100/(el.max-el.min)+"%");
    }
  }
}
function resetLab(){
  pause();values=defaults(lab);selected=null;solo=false;
  $("moveMode").setAttribute("aria-pressed","false");viewer.pan(false);
  $("hint").textContent="Drag to rotate · Select a part";
  viewer.setView(lab.view);
  syncControls();rebuild();
}
$("restore").onclick=resetLab;
function setup(){
  $("variables").innerHTML=lab.controls.map(c=>{
    const id="input-"+c.key;
    const field=c.type==="select"?`<select id="${id}">${c.options.map(([v,t])=>`<option value="${v}">${t}</option>`).join("")}</select>`:
      c.type==="range"?`<output id="read-${c.key}"></output><input id="${id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}">`:`<input id="${id}" type="checkbox">`;
    return `<label for="${id}">${c.label}${field}</label>`;
  }).join("");
  for(const c of lab.controls) {
    const el=$("input-"+c.key);
    el.oninput=()=>{
      values[c.key]=c.type==="range"?el.valueAsNumber:c.type==="checkbox"?el.checked:el.value;
      syncControls();
      if(c.key==="inspect"||c.key==="length")selected="pair"+values.inspect;
      if(c.type==="select") {selected=null;solo=false;}
      rebuild();
    };
  }
  $("playback").hidden=!lab.rate;
  $("live").hidden=true;
  $("graph").hidden=current!=="projectile";
  $("intro").textContent=lab.intro;
  $("challenge").textContent=lab.challenge;
  $("theory").textContent=lab.theory;
  $("limits").textContent=lab.assumptions;
  $("sources").innerHTML=lab.sources.map(([label,url])=>`<a target="_blank" rel="noopener" href="${url}">${label} ↗</a>`).join("");
  resetLab();
  practice(lab.questions,score=>{
    if(!scores.has(current)||score>scores.get(current).score)scores.set(current,{score,text:score+" / "+lab.questions.length});
  });
}
function showView(view){
  pause();
  for(const btn of document.querySelectorAll("nav button")){
    const name=btn.getAttribute("aria-controls");
    $(name).hidden=name!==view;
    btn.setAttribute("aria-pressed",name===view);
  }
}
for(const btn of document.querySelectorAll("nav button"))btn.onclick=()=>showView(btn.getAttribute("aria-controls"));
async function route(){
  pause();
  const row=catalog.find(r=>r[0]===location.hash.slice(1));
  $("library").hidden=!!row;$("lesson").hidden=!row;
  window.scrollTo(0,0);
  current=row?.[0];
  document.title=(row?row[2]:"Science labs")+" · Alamanac";
  if(!row)return;
  $("title").textContent=row[2];
  $("model").setAttribute("aria-label",row[2]+" 3D model. Drag or use arrows to rotate. Select parts below.");
  $("stage").className="card "+current;
  showView("explore");
  try {
    const loaded=await loadLab(row[0]);
    if(current!==row[0]) return;
    lab=loaded;scene=null;setup();
  } catch(error) {
    $("intro").textContent="This lab could not load. Keep the project files together and reload.";
    console.error(error);
  }
}
window.addEventListener("hashchange",route);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
route();
