"use strict";

const settings = [
  // key, label, icon, unit, min, max, step, default
  ["speed0", "Initial speed", "speed", "m/s", 1, 50, .1, 25],
  ["theta", "Launch angle", "angle", "°", 0, 90, .1, 55],
  ["y0", "Initial height", "height", "m", 0, 30, .1, 0],
  ["g", "Gravity", "globe", "m/s²", 1, 25, .01, 9.81]
];

function paintTrack(input) {
  const pct = (input.valueAsNumber - Number(input.min)) / (input.max - input.min);
  input.style.setProperty("--value", (pct * 100 || 0) + "%");
}

for (const [key, label, icon, unit, min, max, step, initial] of settings) {
  const attrs = `min="${min}" max="${max}" step="${step}" value="${initial}"`;
  $("controls").insertAdjacentHTML("beforeend", `
    <div class="field">
      <div class="row">
        <label for="${key}"><svg class="icon" aria-hidden="true"><use href="#${icon}"/></svg>${label}</label>
        <div class="number"><input id="${key}Value" aria-label="${label} in ${unit}" type="number" ${attrs}><span>${unit}</span></div>
      </div>
      <input id="${key}" type="range" ${attrs}>
    </div>`);
  const slider = $(key), number = $(key + "Value");
  slider.oninput = () => {
    number.value = slider.value;
    update();
  };
  number.oninput = () => {
    if (!number.validity.valid || !number.value) return;
    slider.value = number.value;
    update();
  };
  number.onblur = () => {
    const old = slider.value;
    if (number.value) slider.value = number.value;
    number.value = slider.value;
    if (slider.value !== old) update();
  };
  number.onkeydown = event => { if (event.key === "Enter") number.blur(); };
}

const plot = $("plot"), timeline = $("timeline");
let flight, time = 0, frame = null, previous, showGrid = true;
let x, y;

function update() {
  stop();
  flight = trajectory(...settings.map(([key,,,unit]) => {
    const slider = $(key);
    paintTrack(slider);
    slider.setAttribute("aria-valuetext", slider.value + " " + unit);
    return slider.valueAsNumber;
  }));
  $("range").textContent = flight.distance.toFixed(2);
  $("peak").textContent = flight.peak.toFixed(2);
  $("flight").textContent = $("duration").textContent = flight.duration.toFixed(2);
  timeline.max = flight.duration || 1;
  timeline.disabled = !flight.duration;
  $("launch").disabled = !flight.duration;
  time = 0;
  draw();
}

function tickStep(span, count) {
  const scale = 10 ** Math.floor(Math.log10(span / count));
  return [1, 2, 5, 10].find(n => n * scale >= span / count) * scale;
}

// A quadratic Bézier through the start, halfway time and end follows the exact parabola.
function arc(t) {
  const control = 2 * y(t/2) - (y(0) + y(t))/2;
  return `M${x(0)} ${y(0)} Q${x(t/2)} ${control} ${x(t)} ${y(t)}`;
}

function draw() {
  const w = plot.clientWidth, h = plot.clientHeight;
  if (!w || !h) return;
  const small = w < 550;
  const left = small ? 43 : 59, ground = h - 54;
  const width = w - left - (small ? 21 : 36);
  // Change scale in steps so nearby launches are easy to compare.
  const fit = Math.max(flight.distance * 1.05 / 65, flight.peak * 1.06 / 25, .01);
  const zoom = 1.5 ** Math.ceil(Math.log(fit) / Math.log(1.5));
  const xSpan = 65 * zoom, ySpan = 25 * zoom;
  const sx = width / xSpan, sy = Math.max(1, ground - (small ? 63 : 59)) / ySpan;
  x = t => left + sx * flight.x(t);
  y = t => ground - sy * flight.y(t);
  const end = x(flight.duration), top = y(flight.apex), mid = x(flight.apex);
  const dx = tickStep(xSpan, width / (small ? 43 : 78));
  const dy = tickStep(ySpan, (ground - 40) / 46);
  let lines = "", labels = "";
  for (let i = 0; left + i * sx < w - 15; i += dx) {
    const px = left + i * sx;
    lines += `M${px} 0V${ground}`;
    labels += `<text x="${px}" y="${ground+20}">${Number(i.toFixed(3))}</text>`;
  }
  for (let i = dy; ground - i * sy > 43; i += dy) {
    const py = ground - i * sy;
    lines += `M${left} ${py}H${w}`;
    labels += `<text x="${left-12}" y="${py+4}" text-anchor="end">${Number(i.toFixed(3))}</text>`;
  }
  const tagX = Math.min(w - 60, Math.max(left + 54, mid));
  const barrelAngle = Math.atan2(sy * flight.vy, sx * flight.vx) * 180 / Math.PI;
  plot.setAttribute("aria-label", `${durian ? "Durian" : "Mango"} flight path from ${flight.height} m to ground. Peak ${flight.peak.toFixed(2)} m, range ${flight.distance.toFixed(2)} m.`);
  plot.innerHTML = `
    <defs>
      <pattern id="checks" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="white"/><path d="M0 0h5v5H0zM5 5h5v5H5z" fill="#253640"/></pattern>
    </defs>
    ${showGrid ? `<path d="${lines}" stroke="#41677e" stroke-opacity=".19" stroke-dasharray="4 4" fill="none"/>` : ""}
    <path d="M${left} 41V${ground}H${w}" stroke="#465f53" stroke-width="1.2" stroke-opacity=".72" fill="none"/>
    <g text-anchor="middle" fill="currentColor" stroke="#ffffff80" stroke-width="2" paint-order="stroke">${labels}
      <g font-weight="600"><text x="${left-1}" y="27">Height (m)</text><text x="${w/2}" y="${h-10}">Distance (m)</text></g>
    </g>
    ${flight.height ? `<rect x="${left-13}" y="${y(0)}" width="26" height="${ground-y(0)}" fill="#648086" opacity=".7" rx="3"/>` : ""}
    <path d="M${mid} ${top}V${ground}" stroke="#e57739" stroke-opacity=".8" stroke-dasharray="5 5"/>
    <path d="${arc(flight.duration)}"
        stroke="#f76221" stroke-width="3.3" stroke-linecap="round" stroke-dasharray="7 8" fill="none"/>
    ${end-left > 23 ? `<g transform="translate(${end} ${ground})">
      <ellipse rx="12" ry="3" fill="#33452c" opacity=".22"/>
      <path d="M0 0V-39" stroke="#2a3943" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M0 0h25v15H0z" fill="url(#checks)" transform="translate(0 -38)"/>
    </g>` : ""}
    <g transform="translate(${left} ${y(0)})">
      <ellipse rx="21" ry="3.5" fill="#33452c" opacity=".22"/>
      <rect x="-18" y="-6" width="36" height="7" rx="3.5" fill="#263844"/>
      <g transform="rotate(${-barrelAngle})"><rect x="-4" y="-14" width="28" height="14" rx="3" fill="#334757"/><rect x="18" y="-16" width="7" height="18" rx="2" fill="#233445"/><rect x="1" y="-12" width="16" height="3" rx="1" fill="#67818c"/></g>
      <circle cy="-7" r="9" fill="#233443"/><circle cy="-7" r="4" fill="#758c99"/>
    </g>
    ${flight.peak > 0 && top < ground - 40 ? `<g transform="translate(${tagX} ${top-28})">
      <rect x="-52" y="-14" rx="9" width="104" height="29" fill="white" stroke="#33465718" style="filter:drop-shadow(0 2px 3px #304d6414)"/>
      <text text-anchor="middle" y="5" font-size="12" font-weight="600" fill="#263842">Peak · ${flight.peak.toFixed(1)} m</text>
    </g><circle cx="${mid}" cy="${top}" r="5.5" stroke="white" stroke-width="2" fill="#fc6323"/>` : ""}
    <path id="traveled" stroke="#f35b19" stroke-width="3.2" fill="none"/>
    <text id="instant" fill="#203748" font-weight="600" stroke="white" stroke-width="4" paint-order="stroke"></text>
    ${!flight.duration ? `<text x="${w/2}" y="${h/2}" text-anchor="middle" fill="#213646" stroke="white" stroke-width="5" paint-order="stroke">Raise the angle or height to launch.</text>` : ""}`;
  seek(time);
}

function seek(t) {
  time = Math.min(flight.duration, Math.max(0,t));
  timeline.value = time;
  paintTrack(timeline);
  $("elapsed").textContent = time.toFixed(2);
  timeline.setAttribute("aria-valuetext", time.toFixed(2) + " seconds");
  const px = x(time), py = y(time);
  $("ball").style.transform = `translate(${px}px,${py}px)`;
  $("traveled").setAttribute("d", arc(time));
  const instant = $("instant");
  instant.textContent = time > 0 && time < flight.duration ? `(${flight.x(time).toFixed(1)}, ${flight.y(time).toFixed(1)}) m` : "";
  instant.setAttribute("x", Math.max(6, Math.min(plot.clientWidth-106,px-40)));
  instant.setAttribute("y", py > plot.clientHeight - 90 ? py - 26 : py + 33);
  const vyNow = flight.vy - $("g").valueAsNumber * time;
  const speedNow = Math.hypot(flight.vx, vyNow);
  $("liveVelocity").textContent = `At t = ${time.toFixed(2)} s  ·  vₓ = ${flight.vx.toFixed(2)} m/s  ·  vᵧ = ${vyNow.toFixed(2)} m/s  ·  |v| = ${speedNow.toFixed(2)} m/s  ·  (${flight.x(time).toFixed(2)}, ${flight.y(time).toFixed(2)}) m`;
  const action = frame !== null ? "Pause" : !time ? "Launch" : time === flight.duration ? "Replay" : "Resume";
  if ($("launch").querySelector("span").textContent !== action) $("launch").querySelector("span").textContent = action;
}
function stop() {
  cancelAnimationFrame(frame);
  frame = null;
  $("launch").querySelector("use").setAttribute("href", "#play");
}
function animate(now) {
  const next = time + Math.max(0, now - previous) / 1000 * $("rate").value;
  previous = now;
  if (next >= flight.duration) stop();
  else frame = requestAnimationFrame(animate);
  seek(next);
}
$("launch").onclick = () => {
  if (frame !== null) stop();
  else {
    if (time === flight.duration) time = 0;
    previous = performance.now();
    frame = requestAnimationFrame(animate);
    $("launch").querySelector("use").setAttribute("href", "#pause");
  }
  seek(time);
};
timeline.oninput = () => { stop(); seek(timeline.valueAsNumber); };
$("rewind").onclick = () => { stop(); seek(0); };
$("resetAll").onclick = () => {
  for (const [key] of settings) $(key + "Value").value = $(key).value = $(key).defaultValue;
  $("rate").value = "1";
  update();
};
$("toggleGrid").onclick = () => {
  showGrid = !showGrid;
  $("toggleGrid").setAttribute("aria-pressed", showGrid);
  draw();
};
$("zoom").onclick = () => {
  const large = document.querySelector(".simulator").classList.toggle("expanded");
  $("zoom").querySelector("use").setAttribute("href", large ? "#shrink" : "#expand");
  $("zoom").title = large ? "Exit expanded view" : "Expand simulation";
  $("zoom").setAttribute("aria-label", $("zoom").title);
  for (const selector of ["header",".heading",".settings",".metrics"]) document.querySelector(selector).inert = large;
};
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.querySelector(".expanded")) $("zoom").click();
});
for (const button of document.querySelectorAll("[data-dialog]")) {
  button.onclick = () => {
    if (frame !== null) $("launch").click();
    $(button.dataset.dialog).showModal();
  };
}
wireDialogs();
for (const tab of document.querySelectorAll("nav button")) {
  tab.onclick = () => {
    if (frame !== null) $("launch").click();
    for (const item of document.querySelectorAll("nav button")) {
      item.setAttribute("aria-pressed", item === tab);
      $(item.getAttribute("aria-controls")).hidden = item !== tab;
    }
  };
}
const params = new URLSearchParams(location.search), durian = params.get("fruit") === "durian";
if (durian) $("ball").src = "durian.webp";
for (const [param, key, min, max] of [["speed","speed0",1,50],["angle","theta",0,90],["height","y0",0,30],["g","g",1,25]]) {
  const raw = params.get(param);
  if (raw !== null && raw.trim() !== "") {
    const val = Number(raw);
    if (Number.isFinite(val)) {
      const clamped = String(Math.max(min, Math.min(max, val)));
      $(key).value = $(key + "Value").value = clamped;
    }
  }
}
update();
new ResizeObserver(draw).observe(plot);

practice(projectileQuestions, score => saveScore("projectile", score, projectileQuestions.length));
