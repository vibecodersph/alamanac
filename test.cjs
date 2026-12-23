'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const labs = {}, context = vm.createContext({ registerLab: (id, lab) => {
  assert(!labs[id], `Duplicate lab: ${id}`); labs[id] = lab;
}, console: { assert: (ok, message) => assert(ok, message) } });
for (const file of ['physics.js', 'chemistry.js', 'biology.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
assert.equal(Object.keys(labs).length, 6);
const near = (actual, expected, tolerance = 1e-9) => assert(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`);
const defaults = lab => Object.fromEntries(lab.controls.map(c => [c.key, c.value]));
let builds = 0, questions = 0, trajectories = 0;
function build(id, values = {}, fraction = 0) {
  const result = labs[id].build({ ...defaults(labs[id]), ...values }, fraction); builds++;
  assert(result.shapes.length && Object.keys(result.parts).length && result.stats.length === 3);
  for (const shape of result.shapes) {
    assert(['sphere', 'rod', 'ellipsoid', 'face'].includes(shape.type));
    if (shape.part) assert(result.parts[shape.part], `${id}: unknown part ${shape.part}`);
    const points = shape.points || (shape.a ? [shape.a, shape.b] : [shape.p]);
    for (const point of points) assert(point.length === 3 && point.every(Number.isFinite));
    if (shape.r !== undefined) assert(shape.r > 0 && Number.isFinite(shape.r));
    if (shape.radii) assert(shape.radii.length === 3 && shape.radii.every(r => r > 0 && Number.isFinite(r)));
  }
  return result;
}
for (const [id, lab] of Object.entries(labs)) {
  for (const field of ['intro', 'challenge', 'theory', 'assumptions']) assert(lab[field]?.trim());
  assert([2, 3].includes(lab.view.length) && lab.view.every(Number.isFinite));
  assert(lab.sources.length && lab.sources.every(([title, url]) => title && /^https:\/\//.test(url)));
  const base = JSON.stringify(build(id));
  for (const control of lab.controls) {
    const values = control.type === 'range' ? [control.min, control.max] : control.type === 'select' ? control.options.map(o => o[0]) : [false, true];
    assert(values.length && values.some(value => JSON.stringify(build(id, { [control.key]: value })) !== base), `${id}: inert ${control.key}`);
    for (const value of values) build(id, { [control.key]: value }, .5);
  }
  assert(lab.questions.length >= 3);
  for (const q of lab.questions) {
    assert(q.prompt?.trim() && q.why?.trim() && q.options.length >= 2);
    assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
    assert(q.options.every(o => typeof o === 'string' && o.trim()) && new Set(q.options).size === q.options.length); questions++;
  }
}
for (const speed of [1, 10, 25, 50]) for (const angle of [0, .1, 20, 45, 55, 89.9, 90])
for (const height of [0, .1, 15, 30]) for (const gravity of [1, 9.81, 25]) {
  const f = context.trajectory(speed, angle, height, gravity), vy = speed * Math.sin(angle * Math.PI / 180);
  const vx = angle === 90 ? 0 : speed * Math.cos(angle * Math.PI / 180), peak = height + vy * vy / (2 * gravity);
  const landing = vy / gravity + Math.sqrt(2 * peak / gravity);
  near(f.duration, landing); near(f.distance, vx * landing); near(f.peak, peak); near(f.y(landing), 0);
  for (const fraction of [0, .25, .5, .75, 1]) {
    const t = landing * fraction, vertical = vy - gravity * t;
    near(f.x(t), vx * t); near(f.y(t), height + vy * t - gravity * t * t / 2);
    near((vx * vx + vertical * vertical) / 2 + gravity * f.y(t), speed * speed / 2 + gravity * height);
  }
  build('projectile', { speed, angle, height, g: gravity }, .5); trajectories++;
}
const raised = context.trajectory(20, 30, 15, 10);
near(raised.duration, 3); near(raised.distance, 30 * Math.sqrt(3)); near(raised.peak, 20);
const orbit = build('orbit', { altitude: 400, inclination: 0 }), radius = 6371.0084 + 400, mu = 398600.435507;
near(orbit.duration, 2 * Math.PI * Math.sqrt(radius ** 3 / mu));
near(parseFloat(orbit.stats[0][1]), Math.sqrt(mu / radius), .0001);
near(parseFloat(orbit.stats[2][1]), 1000 * mu / radius ** 2, .0001);
for (const inclination of [0, 90, 180]) near(build('orbit', { altitude: 400, inclination }, .5).duration, orbit.duration);
const satellite = scene => scene.shapes.find(s => s.type === 'sphere' && s.part === 'satellite').p;
near(satellite(orbit)[1], 0); assert(Math.abs(satellite(build('orbit', { altitude: 400, inclination: 90 }))[1]) > .1);
const ball = scene => scene.shapes.filter(s => s.type === 'sphere' && s.part === 'ball').sort((a, b) => b.r - a.r)[0].p;
const p0 = ball(build('projectile', { heading: 0 }, .25)), p90 = ball(build('projectile', { heading: 90 }, .25));
near(p0[1], p90[1]); near(p0[0], -p90[2]); near(p0[2], 0); near(p90[0], 0);
for (const [molecule, expected] of Object.entries({ water: 104.5, ammonia: 107, methane: Math.acos(-1 / 3) * 180 / Math.PI, co2: 180 })) {
  const atoms = build('molecules', { molecule }).shapes.filter(s => /^atom/.test(s.part));
  assert.equal(atoms.length, { water: 2, ammonia: 3, methane: 4, co2: 2 }[molecule]);
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
    const a = atoms[i].p, b = atoms[j].p, cosine = a.reduce((sum, v, k) => sum + v * b[k], 0) / Math.hypot(...a) / Math.hypot(...b);
    near(Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI, expected);
  }
}
for (const center of ['sodium', 'chloride']) for (const layers of [1, 2, 3]) {
  const scene = build('crystal', { center, layers, shell: true }), ions = scene.shapes.filter(s => s.type === 'sphere');
  assert.equal(ions.length, layers * 9); assert.equal(scene.stats[2][1], `${[1, 5, 6][layers - 1]} / 6`);
  const shell = ions.filter(s => s.part === 'shell');
  for (const ion of shell) { near(Math.hypot(...ion.p), 1.05); assert.equal(ion.label, center === 'sodium' ? 'Cl⁻' : 'Na⁺'); }
}
const cell = build('cell');
for (const part of ['nucleus', 'chloroplast', 'vacuole', 'mitochondria', 'er', 'golgi', 'ribosomes', 'membrane', 'wall']) assert(cell.shapes.some(s => s.part === part));
for (const length of [8, 14, 20]) for (const bonds of [false, true]) {
  const dna = build('dna', { length, bonds, inspect: 20 }), pairs = dna.shapes.filter(s => /^[ATGC]$/.test(s.label));
  assert.equal(pairs.length, length * 2);
  for (let i = 0; i < pairs.length; i += 2) assert.equal(pairs[i + 1].label, { A: 'T', T: 'A', G: 'C', C: 'G' }[pairs[i].label]);
  assert.equal(dna.shapes.some(s => s.part === 'hydrogen'), bonds);
  assert(dna.stats[1][1].startsWith(`${length}:`));
  const sugar = dna.shapes.filter(s => s.part === 'strand1' && s.r === .105);
  const a = sugar[0].p, b = sugar[1].p; assert(b[1] > a[1]); near(Math.atan2(-b[2], b[0]) - Math.atan2(-a[2], a[0]), 2 * Math.PI / 10.5);
}
console.log(`PASS: ${Object.keys(labs).length} labs, ${questions} quiz questions, ${trajectories} projectile cases, ${builds} scene builds; numerical science and 3D controls verified.`);
