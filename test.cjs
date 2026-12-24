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
assert.equal(Object.keys(labs).length, 7);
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
// Verify solar wings lie perpendicular to both orbital radius and velocity vectors.
const orbitInc = build('orbit', { altitude: 5200, inclination: 28 }, .23);
const satPos = satellite(orbitInc);
const wingRod = orbitInc.shapes.find(s => s.type === 'rod' && s.part === 'satellite' && s.r === .022);
const wingDir = wingRod.b.map((v, i) => v - wingRod.a[i]);
near(wingDir.reduce((sum, v, i) => sum + v * satPos[i], 0), 0);
const velTip = orbitInc.shapes.find(s => s.type === 'rod' && s.part === 'velocity');
const velDir = velTip.b.map((v, i) => v - velTip.a[i]);
near(wingDir.reduce((sum, v, i) => sum + v * velDir[i], 0), 0);
const geo = build('orbit', { altitude: 35800, inclination: 0 });
near(geo.duration / 3600, 23.95, 0.01);
assert(geo.stats[1][1].includes('h'));

// Infer physical motion from scene positions and elapsed time, independently of the readouts.
{
  const earthRadius = 6371.0084, step = 1e-5;
  const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  for (const altitude of [200, 400, 5200, 10000, 35800, 36000])
  for (const inclination of [0, 28, 90, 120, 180]) {
    const values = { altitude, inclination, vectors: true }, r = earthRadius + altitude;
    const start = satellite(build('orbit', values, 0)), end = satellite(build('orbit', values, 1));
    start.forEach((value, i) => near(end[i], value));
    const normal = [0, Math.cos(inclination * Math.PI / 180), Math.sin(inclination * Math.PI / 180)];
    for (const phase of [0, .125, .37, .75, 1]) {
      const scene = build('orbit', values, phase), p = satellite(scene), displayRadius = Math.hypot(...p);
      const earth = scene.shapes.find(s => s.type === 'sphere' && s.part === 'earth');
      near(displayRadius / earth.r, r / earthRadius);
      near(dot(p, normal), 0);
      const scale = earthRadius / earth.r, position = p.map(value => value * scale);
      const before = satellite(build('orbit', values, phase - step));
      const after = satellite(build('orbit', values, phase + step));
      const dt = step * scene.duration;
      const velocity = after.map((value, i) => (value - before[i]) * scale / (2 * dt));
      const acceleration = after.map((value, i) => (value - 2*p[i] + before[i]) * scale / dt**2);
      const speed = Math.hypot(...velocity), momentum = cross(position, velocity);
      near(speed * scene.duration, 2 * Math.PI * r, 1e-8);
      near(speed**2 / 2 - mu / r, -mu / (2*r), 1e-8);
      near(Math.hypot(...momentum), Math.sqrt(mu*r), 1e-8);
      momentum.forEach((value, i) => near(value / Math.hypot(...momentum), normal[i], 1e-8));
      // The y component distinguishes prograde, polar and retrograde motion.
      if (inclination < 90) assert(momentum[1] > 0);
      if (inclination === 90) near(momentum[1], 0, 1e-8);
      if (inclination > 90) assert(momentum[1] < 0);
      if (inclination === 0 || inclination === 180) near(position[1], 0);
      if (inclination === 90) near(position[2], 0);
      acceleration.forEach((value, i) => near(value / (mu/r**2), -position[i]/r, 1e-6));
      for (const part of ['velocity', 'gravity']) {
        const arrow = scene.shapes.find(s => s.type === 'rod' && s.part === part);
        arrow.a.forEach((value, i) => near(value, p[i]));
        const direction = arrow.b.map((value, i) => value - arrow.a[i]);
        assert(Math.hypot(...direction) > 0);
        const target = part === 'velocity' ? velocity : acceleration;
        near(dot(direction, target) / (Math.hypot(...direction) * Math.hypot(...target)), 1, 1e-8);
        if (part === 'velocity') near(dot(direction, p), 0);
      }
    }
    const hidden = build('orbit', { ...values, vectors: false }, .37);
    assert(!hidden.shapes.some(s => s.part === 'velocity' || s.part === 'gravity'));
  }
}

const ball = scene => scene.shapes.filter(s => s.type === 'sphere' && s.part === 'ball').sort((a, b) => b.r - a.r)[0].p;
const p0 = ball(build('projectile', { heading: 0 }, .25)), p90 = ball(build('projectile', { heading: 90 }, .25));
near(p0[1], p90[1]); near(p0[0], -p90[2]); near(p0[2], 0); near(p90[0], 0);
assert(build('projectile', { components: true }, 0).parts.displacement.description.includes('Press Play'));
assert(build('projectile', { components: true }, 1).live.includes('just before impact'));
// Mass must never change the motion: only the fruit's shapes, name and weight differ.
for (const fraction of [0, .4, 1]) {
  const [mango, durian] = ['mango', 'durian'].map(fruit => build('projectile', { fruit, height: 3 }, fraction));
  assert.equal(JSON.stringify(durian.stats), JSON.stringify(mango.stats)); assert.equal(durian.duration, mango.duration);
  assert.equal(durian.live.replace('durian', 'mango'), mango.live); assert.deepEqual([...ball(durian)], [...ball(mango)]);
  const rest = scene => JSON.stringify(scene.shapes.filter(s => ['path', 'target', 'displacement'].includes(s.part)));
  assert.equal(rest(durian), rest(mango));
  assert(mango.parts.ball.description.includes('mg = 2.9 N') && durian.parts.ball.description.includes('mg = 19.6 N'));
}

// PhilSA's orbital shift study (p. 2) gives Diwata-2 a 96.5 minute period at 590 to 600 km.
assert(Math.abs(parseFloat(build('orbit', { altitude: 600, inclination: 97.9 }).stats[1][1]) - 96.5) < .1);

for (const [molecule, expected, eGeom, polarity] of [
  ['water', 104.5, 'Tetrahedral', 'Polar'],
  ['ammonia', 107, 'Tetrahedral', 'Polar'],
  ['methane', Math.acos(-1 / 3) * 180 / Math.PI, 'Tetrahedral', 'Nonpolar'],
  ['co2', 180, 'Linear', 'Nonpolar']
]) {
  const mScene = build('molecules', { molecule, pairs: true });
  const atoms = mScene.shapes.filter(s => /^atom/.test(s.part));
  assert.equal(atoms.length, { water: 2, ammonia: 3, methane: 4, co2: 2 }[molecule]);
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
    const a = atoms[i].p, b = atoms[j].p, cosine = a.reduce((sum, v, k) => sum + v * b[k], 0) / Math.hypot(...a) / Math.hypot(...b);
    near(Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI, expected);
  }
  assert(mScene.live.includes(`Electron-pair geometry: ${eGeom}`), `${molecule}: missing electron-pair geometry`);
  assert(mScene.live.includes(`Molecular polarity: ${polarity}`), `${molecule}: missing polarity`);
  if (molecule === 'methane' || molecule === 'co2') assert(mScene.live.includes('No central lone pairs'));
  if (molecule === 'water') {
    const lp = mScene.shapes.filter(s => s.part === 'pairs');
    for (const s of lp) assert(Math.abs(s.p[2]) > 0.5, 'Water lone pairs should sit out of the H-O-H plane');
  }
}
// Quantum states: the ground states in NIST's table for hydrogen to krypton, copied as a list and not worked out.
{
  const core = { He: '1s2', Ne: '1s2 2s2 2p6', Ar: '1s2 2s2 2p6 3s2 3p6' };
  const nist = ('1s1,1s2,He 2s1,He 2s2,He 2s2 2p1,He 2s2 2p2,He 2s2 2p3,He 2s2 2p4,He 2s2 2p5,He 2s2 2p6,' +
    'Ne 3s1,Ne 3s2,Ne 3s2 3p1,Ne 3s2 3p2,Ne 3s2 3p3,Ne 3s2 3p4,Ne 3s2 3p5,Ne 3s2 3p6,Ar 4s1,Ar 4s2,Ar 3d1 4s2,Ar 3d2 4s2,' +
    'Ar 3d3 4s2,Ar 3d5 4s1,Ar 3d5 4s2,Ar 3d6 4s2,Ar 3d7 4s2,Ar 3d8 4s2,Ar 3d10 4s1,Ar 3d10 4s2,Ar 3d10 4s2 4p1,' +
    'Ar 3d10 4s2 4p2,Ar 3d10 4s2 4p3,Ar 3d10 4s2 4p4,Ar 3d10 4s2 4p5,Ar 3d10 4s2 4p6').split(',');
  const alone = [1,0, 1,0,1,2,3,2,1,0, 1,0,1,2,3,2,1,0, 1,0,1,2,3,6,5,4,3,2,1,0,1,2,3,2,1,0];
  assert.equal(nist.length, 36); assert.equal(alone.length, 36);
  const sorted = text => text.split(' ').sort().join(' ');
  const dots = (scene, part) => {
    const mine = scene.shapes.filter(s => s.part === part && s.type === 'sphere'), nucleus = mine.find(s => s.color === '#d5402b').p;
    return mine.filter(s => s.outline === false).map(s => ({ d: s.p.map((v, i) => v - nucleus[i]), at: nucleus, color: s.color }));
  };
  nist.forEach((text, i) => {
    const scene = build('quantum', { electrons: i + 1, snapshots: 1 }), marks = scene.shapes.filter(s => '↑↓'.includes(s.label || '?'));
    const live = scene.live.split('\n')[0].split(': ')[1].replace(/[⁰¹²³⁴-⁹]/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c));
    assert.equal(sorted(live), sorted(text.replace(/^[A-Z]\w/, gas => core[gas])), `Z = ${i + 1}`);
    assert.equal(marks.length, i + 1, 'One arrow per electron');
    assert.equal(marks.filter(s => s.label === '↓').length, (i + 1 - alone[i]) / 2, 'A pair has one spin up and one spin down');
    assert.equal(scene.stats[2][1], `${alone[i]}`); assert(scene.parts[scene.start], 'The newest electron has a cloud');
    const filled = Object.keys(scene.parts).filter(part => marks.some(s => s.part === part));
    assert.equal(filled.reduce((sum, part) => sum + dots(scene, part).length, 0), i + 1, 'One snapshot is one dot per electron');
  });
  assert.equal([5, 6, 7, 8, 24, 25].map(electrons => build('quantum', { electrons }).start).join(), '2px,2py,2pz,2px,3dz²,4s');
  assert.equal(dots(build('quantum'), '2pz').length, 200, 'An empty cloud still shows its shape');
  for (const electrons of [10, 18, 36]) {
    const scene = build('quantum', { electrons }), clouds = Object.keys(scene.parts).map(part => dots(scene, part)).map(all => ({ at: all[0].at, r: Math.max(...all.map(s => Math.hypot(...s.d))) }));
    clouds.forEach((a, i) => clouds.slice(i + 1).forEach(b => assert(Math.hypot(...a.at.map((v, j) => v - b.at[j])) > a.r + b.r, `Two clouds overlap on the map of ${electrons} electrons`)));
  }

  // A slice is flat, so its normal is an exact axis: x from p y (the y–z plane), y from p x, z from d xy.
  const krypton = build('quantum', { electrons: 36 }), sliced = build('quantum', { electrons: 36, slice: true });
  const length = v => Math.hypot(...v), dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const normal = part => {
    const flat = dots(sliced, part).map(s => s.d), a = flat[0], b = flat.find(v => Math.abs(dot(v, a)) < .9 * length(v) * length(a));
    const across = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], up = across.map(v => v / length(across));
    assert(flat.every(v => Math.abs(dot(v, up)) < 1e-9), `${part}: the slice is not flat`);
    return up;
  };
  const axes = ['2py', '2px', '3dxy'].map(normal);
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) near(dot(axes[a], axes[b]), 0);
  for (const [part, axis] of [['1s', 0], ['2pz', 1], ['3dxz', 1], ['3dyz', 0], ['3dx²−y²', 2], ['3dz²', 0]]) near(Math.abs(dot(normal(part), axes[axis])), 1);

  // Every cloud against textbook waves. Radial part without its factor e^(−r/n), with r in Bohr radii,
  // then the angular part and the mean squares of its direction along x, y and z.
  const waves = {
    '1s': r => 1, '2s': r => 2 - r, '2p': r => r, '3s': r => 27 - 18 * r + 2 * r * r, '3p': r => r * (6 - r), '3d': r => r * r,
    '4s': r => 192 - 144 * r + 24 * r * r - r ** 3, '4p': r => r * (80 - 20 * r + r * r)
  }, angles = {
    s: [() => 1, 1 / 3, 1 / 3, 1 / 3], px: [u => u[0], 3 / 5, 1 / 5, 1 / 5], py: [u => u[1], 1 / 5, 3 / 5, 1 / 5], pz: [u => u[2], 1 / 5, 1 / 5, 3 / 5],
    dxy: [u => u[0] * u[1], 3 / 7, 3 / 7, 1 / 7], dxz: [u => u[0] * u[2], 3 / 7, 1 / 7, 3 / 7], dyz: [u => u[1] * u[2], 1 / 7, 3 / 7, 3 / 7],
    'dx²−y²': [u => u[0] ** 2 - u[1] ** 2, 3 / 7, 3 / 7, 1 / 7], 'dz²': [u => 3 * u[2] ** 2 - 1, 5 / 21, 5 / 21, 11 / 21]
  }, edges = {};
  assert.equal(Object.keys(krypton.parts).length, 18);
  for (const part of Object.keys(krypton.parts)) {
    const n = Number(part[0]), wave = waves[part.slice(0, 2)], [angle, ...squares] = angles[part.slice(1)], step = n * n / 500;
    const held = power => { const sum = [0]; for (let r = step / 2; r < 14 * n * n; r += step) sum.push(sum.at(-1) + r ** power * (wave(r) * Math.exp(-r / n)) ** 2); return sum; };
    const share = held(2), last = share.findIndex(v => v > .9 * share.at(-1)), edge = edges[part.slice(0, 2)] = last * step;
    const cloud = dots(krypton, part), size = Math.max(...cloud.map(s => length(s.d)));
    assert.equal(cloud.length, 400);
    const seen = cloud.map(({ d, color }) => ({ r: length(d) / size * edge, u: axes.map(axis => dot(d, axis) / length(d)), dark: ['#ef8f22', '#2a6cea', '#a03ad0'].includes(color) }));
    // Around the nucleus, room grows as r² in space and as r in a slice.
    for (const [scene, sum] of [[krypton, share], [sliced, held(1)]]) dots(scene, part).map(s => sum[Math.round(length(s.d) / size * last)] / sum[last]).sort((a, b) => a - b).forEach((v, i) =>
      assert(Math.abs(v - (i + .5) / 400) < .012, `${part}: ${v.toFixed(3)} of the dots lie inside dot ${i}`));
    squares.forEach((expected, i) => near(seen.reduce((sum, { u }) => sum + u[i] ** 2, 0) / 400, expected, .05));
    // Dark and light follow the sign of the wave. Skip dots within 2% of a round gap, where rounding decides.
    const clear = seen.filter(({ r }) => wave(.98 * r) * wave(1.02 * r) > 0);
    const signs = new Set(clear.map(({ r, u, dark }) => (dark ? 1 : -1) * Math.sign(wave(r) * angle(u))));
    assert(clear.length > 350 && signs.size === 1, `${part}: dark and light do not follow the wave`);
    assert(part[1] !== 's' || signs.has(Math.sign(wave(edge))), `${part}: the outer part of a round cloud must be dark`);
    assert(part[1] !== 'd' || krypton.parts[part].description.includes(angle([1, 0, 0]) ? 'along' : 'between'), `${part}: wrong place for the lobes`);
    const gaps = Array.from({ length: 2000 }, (_, i) => (i + .5) / 2000 * edge).filter((r, i, all) => i && wave(r) * wave(all[i - 1]) < 0).length;
    assert(krypton.parts[part].description.includes(gaps ? `It has ${gaps} round gap` : `Shell ${n}`) && (gaps || !krypton.parts[part].description.includes('gap')), `${part}: wrong number of round gaps`);
  }
  near(edges['1s'], 2.661, .002); near(edges['2p'], 7.99, .002);

  // Together, the clouds share one scale. The pulls are the published Slater values for iron.
  const iron = build('quantum', { electrons: 26, apart: 0 }), size = part => Math.max(...dots(iron, part).map(s => length(s.d)));
  for (const [part, pull] of Object.entries({ '1s': 25.7, '2s': 21.85, '2px': 21.85, '3s': 14.75, '3px': 14.75, '3dxy': 6.25 }))
    near(size(part) / size('4s') / (edges[part.slice(0, 2)] / pull) * (edges['4s'] / 3.75), 1, .01);
  assert(!iron.shapes.some(s => s.label), 'Labels would pile up on one atom');
  assert.equal(Object.keys(iron.parts).length, 15, 'Empty clouds hide when the atom is whole');
}
for (const center of ['sodium', 'chloride']) for (const layers of [1, 2, 3]) {
  const scene = build('crystal', { center, layers, shell: true }), ions = scene.shapes.filter(s => s.type === 'sphere');
  assert.equal(ions.length, layers * 9); assert.equal(scene.stats[2][1], `${[1, 5, 6][layers - 1]} / 6`);
  const shell = ions.filter(s => s.part === 'shell');
  for (const ion of shell) { near(Math.hypot(...ion.p), 1.05); assert.equal(ion.label, center === 'sodium' ? 'Cl⁻' : 'Na⁺'); }
  assert(scene.live.includes(layers === 1 ? 'back layer only' : layers === 2 ? 'back + middle layers' : 'all 3 layers'));
}
const cell = build('cell');
for (const part of ['nucleus', 'chloroplast', 'vacuole', 'mitochondria', 'er', 'golgi', 'ribosomes', 'cytoplasm', 'membrane', 'wall']) assert(cell.shapes.some(s => s.part === part));
const cellExploded = build('cell', { explode: 100 });
const maxX = (s, part) => Math.max(...s.shapes.filter(x => x.part === part && x.type === 'rod').flatMap(r => [Math.abs(r.a[0]), Math.abs(r.b[0])]));
assert(maxX(cellExploded, 'wall') > maxX(cell, 'wall') + 0.35);
near(maxX(cellExploded, 'membrane'), maxX(cell, 'membrane'));
assert(cellExploded.live.includes('100%'));

for (const length of [8, 14, 20]) for (const bonds of [false, true]) {
  const dna = build('dna', { length, bonds, inspect: 20 }), pairs = dna.shapes.filter(s => /^[ATGC]$/.test(s.label));
  assert.equal(pairs.length, length * 2);
  for (let i = 0; i < pairs.length; i += 2) assert.equal(pairs[i + 1].label, { A: 'T', T: 'A', G: 'C', C: 'G' }[pairs[i].label]);
  assert.equal(dna.shapes.some(s => s.part === 'hydrogen'), bonds);
  assert(dna.stats[1][1].startsWith(`${length}:`));
  const sugar = dna.shapes.filter(s => s.part === 'strand1' && s.r === .105);
  const a = sugar[0].p, b = sugar[1].p; assert(b[1] > a[1]); near(Math.atan2(-b[2], b[0]) - Math.atan2(-a[2], a[0]), 2 * Math.PI / 10.5);
  const s1_5 = dna.shapes.find(s => s.part === 'strand1' && s.label === '5′');
  const s1_3 = dna.shapes.find(s => s.part === 'strand1' && s.label === '3′');
  const s2_5 = dna.shapes.find(s => s.part === 'strand2' && s.label === '5′');
  const s2_3 = dna.shapes.find(s => s.part === 'strand2' && s.label === '3′');
  assert(s1_5 && s1_3 && s2_5 && s2_3, 'DNA missing antiparallel 5′/3′ markers');
  assert(s1_5.p[1] < s1_3.p[1] && s2_3.p[1] < s2_5.p[1], 'DNA strands must run antiparallel');
  assert(dna.live.includes('Strand 1: 5′–') && dna.live.includes('Strand 2: 3′–'));
}

// Shared quiz & session score persistence checks
{
  const store = new Map();
  const makeClassList = () => {
    const set = new Set();
    return { add: c => set.add(c), remove: c => set.delete(c), toggle: (c, on) => on ? set.add(c) : set.delete(c), contains: c => set.has(c) };
  };
  const makeEl = () => ({
    textContent: '', innerHTML: '', attrs: {}, classList: makeClassList(),
    setAttribute(k, v) { this.attrs[k] = v; },
    focus() {}
  });
  const els = { progress: makeEl(), score: makeEl(), question: makeEl(), answers: makeEl(), feedback: makeEl(), check: makeEl(), quiz: makeEl() };
  let labels = [], inputs = [], checkedRadio = null;
  els.answers.querySelectorAll = sel => sel === 'label' ? labels : inputs;
  els.quiz.querySelector = () => checkedRadio;
  let closed = 0;
  const dialog = { close() { closed++; }, getBoundingClientRect: () => ({ left: 100, top: 100, right: 300, bottom: 300 }) };
  const sharedCtx = vm.createContext({
    document: { getElementById: id => els[id], querySelectorAll: selector => selector === 'dialog' ? [dialog] : [] },
    sessionStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'shared.js'), 'utf8'), sharedCtx, { filename: 'shared.js' });
  let savedFinal = null;
  const sampleQ = [
    { prompt: 'Q1', options: ['A', 'B'], answer: 1, why: 'Because B.' },
    { prompt: 'Q2', options: ['C', 'D'], answer: 0, why: 'Because C.' }
  ];
  const resetOpts = n => {
    labels = Array.from({ length: n }, () => ({ classList: makeClassList() }));
    inputs = Array.from({ length: n }, () => ({ disabled: false }));
    checkedRadio = null;
  };
  sharedCtx.practice(sampleQ, s => { savedFinal = s; });
  assert('novalidate' in els.quiz.attrs);
  resetOpts(2);
  els.quiz.onsubmit({ preventDefault() {} });
  assert(els.feedback.innerHTML.includes('Choose an answer first.'));
  assert.equal(els.progress.textContent, 'Question 1 of 2');
  checkedRadio = { value: '0' }; // wrong
  els.quiz.onsubmit({ preventDefault() {} });
  assert(labels[0].classList.contains('is-wrong') && labels[1].classList.contains('is-correct'));
  assert(els.feedback.innerHTML.includes('Not quite'));
  els.quiz.onsubmit({ preventDefault() {} }); // advance to Q2
  resetOpts(2);
  checkedRadio = { value: '0' }; // right
  els.quiz.onsubmit({ preventDefault() {} });
  assert(labels[0].classList.contains('is-correct') && !labels[0].classList.contains('is-wrong'));
  assert.equal(savedFinal, 1);
  sharedCtx.saveScore('orbit', 2, 3);
  sharedCtx.saveScore('orbit', 1, 3); // lower score must not overwrite
  assert.equal(sharedCtx.readScores().get('orbit').text, '2 / 3');
  sharedCtx.saveScore('orbit', 3, 3);
  assert.equal(sharedCtx.readScores().get('orbit').text, '3 / 3');
  // Its padding also reports the dialog as the target. A button pressed by keyboard reports position 0, 0.
  sharedCtx.wireDialogs();
  const click = (clientX, clientY, target = dialog) => dialog.onclick({ clientX, clientY, target });
  click(110, 200); click(0, 0, {});
  assert.equal(closed, 0, 'A click inside a dialog must not close it');
  click(90, 200); click(310, 200); click(200, 90); click(200, 310);
  assert.equal(closed, 4, 'A click on any side of a dialog must close it');
}

// Viewer geometry, highlight, pitch clamp, zoom clamp, and touch picking checks
{
  const strokeWidths = [];
  const makeCtx = () => ({
    lineWidth: 1, globalAlpha: 1, fillStyle: '', strokeStyle: '', font: '', textAlign: '', textBaseline: '',
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, arc() {}, clip() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {},
    stroke() { strokeWidths.push(this.lineWidth); }, strokeText() {}, fillText() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    isPointInPath: () => false, isPointInStroke: () => false
  });
  class MockPath2D { moveTo() {} lineTo() {} closePath() {} ellipse() {} arc() {} }
  const ctx = makeCtx();
  const canvas = {
    clientWidth: 400, clientHeight: 400, width: 400, height: 400,
    getContext: () => ctx,
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0 })
  };
  const viewerCtx = vm.createContext({
    window: { devicePixelRatio: 1 },
    Path2D: MockPath2D,
    ResizeObserver: class { observe() {} }
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'viewer.js'), 'utf8'), viewerCtx, { filename: 'viewer.js' });
  // Rod highlight draws halo wider than base stroke
  strokeWidths.length = 0;
  viewerCtx.renderModel(canvas, [{ type: 'rod', a: [0, 0, 0], b: [1, 0, 0], r: 0.05, color: '#111', part: 'bond' }], { yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0 }, 'bond', false);
  assert(strokeWidths.length >= 3 && strokeWidths[0] > strokeWidths[2], 'Selected rod should draw highlight halo');
  let picked = null;
  const v = viewerCtx.modelViewer(canvas, id => { picked = id; });
  v.setView([0, 0, 1]);
  // Isolating any part must hand finite numbers to the renderer.
  let seen;
  v.setRenderer((camera, shapes) => { seen = { ...camera, shapes }; });
  const finite = value => typeof value === 'number' ? Number.isFinite(value) : !value || typeof value !== 'object' || Object.values(value).every(finite);
  for (const id of Object.keys(labs)) {
    const { shapes, parts } = build(id);
    for (const part of Object.keys(parts)) {
      v.show(shapes, part, true);
      assert(seen.shapes.length && seen.shapes.every(finite), `${id}: isolating ${part} breaks its shapes`);
    }
  }
  // Two-pass touch fallback picks nearby small sphere
  v.show([{ type: 'sphere', p: [0, 0, 0], r: 0.04, color: '#f00', part: 'tiny' }], null, false);
  canvas.onpointerdown({ pointerId: 1, clientX: 215, clientY: 200, pointerType: 'touch' });
  canvas.onpointerup({ pointerId: 1, clientX: 215, clientY: 200, pointerType: 'touch' });
  assert.equal(picked, 'tiny', 'Touch fallback should pick small sphere within 26px');
  // Tilt stops at straight up and straight down. Zoom stops at its limits.
  const press = (key, times) => { for (let i = 0; i < times; i++) canvas.onkeydown({ key, shiftKey: false, preventDefault() {} }); };
  press('ArrowUp', 41); near(seen.pitch, -Math.PI / 2);
  press('ArrowDown', 41); near(seen.pitch, Math.PI / 2);
  press('+', 20); near(seen.zoom, 4);
  press('-', 20); near(seen.zoom, .4);
  // Pinch then lift one finger must not trigger pick
  picked = null;
  canvas.onpointerdown({ pointerId: 1, clientX: 180, clientY: 200, pointerType: 'touch' });
  canvas.onpointerdown({ pointerId: 2, clientX: 220, clientY: 200, pointerType: 'touch' });
  canvas.onpointermove({ pointerId: 2, clientX: 260, clientY: 200, pointerType: 'touch' });
  canvas.onpointerup({ pointerId: 2, clientX: 260, clientY: 200, pointerType: 'touch' });
  canvas.onpointermove({ pointerId: 1, clientX: 200, clientY: 200, pointerType: 'touch' });
  canvas.onpointerup({ pointerId: 1, clientX: 200, clientY: 200, pointerType: 'touch' });
  assert.equal(picked, null, 'Pinch release must not pick a part');

  // The canvas view paints the ground first and in the order given, whatever the distances.
  const field = viewerCtx.renderModel(canvas, [
    { type: 'sphere', p: [0, 0, -3], r: .1, color: '#111', part: 'far' },
    { type: 'face', points: [[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]], color: '#111', part: 'grass', ground: true },
    { type: 'rod', a: [-2, 0, -1], b: [2, 0, -1], r: .01, color: '#111', part: 'line', ground: true },
    { type: 'rod', a: [0, 0, 1], b: [0, 1, 1], r: .1, color: '#111', part: 'cone', cone: true }
  ], { yaw: 0, pitch: .4, zoom: 1, dx: 0, dy: 0 }, null, false);
  assert.equal(field.map(hit => hit.id).join(), 'grass,line,far,cone');

  // The WebGL orbit view: same camera as the canvas view, and exact part IDs when picking.
  // A recording stub stands in for the GPU, so this checks our calls, not pixels on real hardware.
  let target = null, idAt = () => [0, 0];
  const uniforms = {}, draws = [], set = (name, ...value) => { uniforms[name] = value.at(-1); };
  const gl = new Proxy({
    getShaderParameter: () => true, getProgramParameter: () => true, isContextLost: () => false,
    getUniformLocation: (program, name) => name,
    uniform1i: set, uniform1f: set, uniform3fv: set, uniformMatrix3fv: set,
    uniform4f: (name, ...value) => { uniforms[name] = value; },
    bindFramebuffer: (slot, buffer) => { target = buffer; },
    renderbufferStorageMultisample: () => assert.fail('Antialiased part IDs blend into other parts'),
    drawArrays: () => draws.push({ ...uniforms, target }),
    readPixels(left, bottom, w, h, format, type, out) {
      assert(target, 'Part IDs must not be read from the antialiased visible buffer');
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.set(idAt(left + i, bottom + j), 4 * (j * w + i));
    }
  }, { get: (stub, key) => key in stub ? stub[key] : /^[A-Z]/.test(key) ? key : () => ({}) });
  const orbitCtx = vm.createContext({ devicePixelRatio: 2 });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'orbit.js'), 'utf8'), orbitCtx, { filename: 'orbit.js' });
  const surface = { clientWidth: 400, clientHeight: 400, getContext: () => gl };
  const layer = orbitCtx.orbitalRenderer(surface, [{}, {}]);
  const centers = [];
  MockPath2D.prototype.ellipse = (x, y) => centers.push([x, y]);
  for (const camera of [{ yaw: -.09, pitch: .24, zoom: 1.08, dx: 0, dy: 0 }, { yaw: 2.3, pitch: -.7, zoom: 1.6, dx: 31, dy: -17 }])
  for (const [altitude, inclination, phase] of [[600, 97.9, 0], [5200, 28, .37], [36000, 180, .8]]) {
    const scene = build('orbit', { altitude, inclination }, phase);
    draws.length = centers.length = 0;
    assert(layer.draw({ camera, orbit: { ...scene.orbit, equator: true }, selected: 'earth', solo: false, detail: 0, split: 0 }));
    viewerCtx.renderModel(canvas, scene.shapes.filter(s => s.part === 'satellite' && s.type === 'sphere'), camera, null, false);
    const ship = draws.find(d => d.part === 2), [sx, sy, ox, oy] = ship.frame;
    assert.equal(ship.target, null);
    const [X, Y] = [0, 1].map(row => ship.origin.reduce((sum, v, i) => sum + v * ship.view[3 * i + row], 0));
    near(200 * (1 + X * sx + ox), centers[0][0], 1e-6); near(200 * (1 - Y * sy - oy), centers[0][1], 1e-6);
  }
  // Device pixels count up from the bottom: a vertical orbit line at x = 400, Earth left of x = 380.
  idAt = (x, y) => y < 300 ? [2, 3] : x === 400 ? [3, 0] : x < 380 ? [1, 0] : [0, 0];
  const pickAt = (x, y, touch) => { const hit = layer.pick(x, y, touch); return hit && [hit.id, hit.group].join(); };
  draws.length = 0;
  assert.equal(pickAt(203, 100, false), 'path,0', 'A tap beside the orbit line picks the line');
  assert(draws.length && draws.every(d => d.target && d.picking), 'Picking must not repaint the visible view');
  assert.equal(target, null, 'Later draws must reach the visible view');
  assert.equal(pickAt(185, 100, false), 'earth,0');
  assert.equal(pickAt(300, 100, false), undefined);
  assert.equal(pickAt(212, 100, false), undefined); assert.equal(pickAt(212, 100, true), 'path,0');
  assert.equal(pickAt(203, 300, false), 'satellite,3', 'Satellite taps report which component was hit');

  // Shared WebGL2 renderer (scene-gl.js) for every lab but the orbit, with a recording GPU stub.
  {
    let sTarget = null, sDepthMask = true, sBlend = false, sIdAt = () => 0;
    const sUniforms = {}, sDraws = [], sSet = (name, ...value) => { sUniforms[name] = value.at(-1); };
    let lastInstBuf = null, lastFaceBuf = null, boundBuf = null;
    const bufMap = new Map();
    const sGl = new Proxy({
      getShaderParameter: () => true, getProgramParameter: () => true, isContextLost: () => false,
      getUniformLocation: (program, name) => name,
      createBuffer: () => { const b = { id: bufMap.size + 1 }; bufMap.set(b, null); return b; },
      bindBuffer: (slot, b) => { boundBuf = b; },
      bufferData: (slot, arr) => { if (boundBuf) bufMap.set(boundBuf, arr); if (arr && arr.BYTES_PER_ELEMENT === 4) { if (arr.length % 20 === 0 && arr.length > 0 && sUniforms._prog !== 'face') lastInstBuf = arr; } },
      uniform1i: sSet, uniform1f: sSet, uniform3fv: sSet, uniformMatrix3fv: sSet,
      uniform4f: (name, ...value) => { sUniforms[name] = value; },
      bindFramebuffer: (slot, buffer) => { sTarget = buffer; },
      depthMask: val => { sDepthMask = val; },
      enable: cap => { if (cap === 'BLEND') sBlend = true; },
      disable: cap => { if (cap === 'BLEND') sBlend = false; },
      renderbufferStorageMultisample: () => assert.fail('Antialiased part IDs blend into other parts'),
      drawElementsInstanced: (mode, count, type, offset, instances) => {
        const buf = bufMap.get(boundBuf);
        sDraws.push({ kind: 'inst', count, instances, grow: sUniforms.grow, depthMask: sDepthMask, blend: sBlend, target: sTarget, picking: sUniforms.picking, view: sUniforms.view, frame: sUniforms.frame, data: buf ? Array.from(buf) : [] });
      },
      drawArrays: (mode, first, count) => {
        const buf = bufMap.get(boundBuf);
        sDraws.push({ kind: 'face', count, instances: 1, depthMask: sDepthMask, blend: sBlend, target: sTarget, picking: sUniforms.picking, view: sUniforms.view, frame: sUniforms.frame, data: buf ? Array.from(buf) : [] });
      },
      readPixels(left, bottom, w, h, format, type, out) {
        assert(sTarget, 'Part IDs must not be read from the antialiased visible buffer');
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const id = sIdAt(left + i, bottom + j);
          out.set([id & 255, id >> 8, 0, 255], 4 * (j * w + i));
        }
      }
    }, { get: (stub, key) => key in stub ? stub[key] : /^[A-Z]/.test(key) ? key : () => ({}) });
    const sceneCtx = vm.createContext({ devicePixelRatio: 2 });
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'scene-gl.js'), 'utf8'), sceneCtx, { filename: 'scene-gl.js' });
    const sSurface = { clientWidth: 400, clientHeight: 400, getContext: () => sGl };
    const sLayer = sceneCtx.sceneRenderer(sSurface);
    assert(sLayer, 'sceneRenderer must return renderer object when WebGL2 is available');

    const sVisible = () => sDraws.filter(d => !d.target);
    const sLamp = () => sDraws.find(d => d.target && d.frame[0] === d.frame[1] && !d.frame[2] && !d.frame[3] && d.view.join() !== sVisible()[0].view.join());
    // Draw every lab but the orbit in normal and solo modes.
    for (const [id, opts] of [
      ['molecules', { molecule: 'water', pairs: true }],
      ['molecules', { molecule: 'co2', pairs: true }],
      ['crystal', { layers: 3, shell: true }],
      ['crystal', { layers: 1, shell: true }],
      ['projectile', { fruit: 'mango', components: true }],
      ['projectile', { fruit: 'durian', components: true }],
      ['projectile', { speed: 1, angle: 0, height: 30, g: 1 }], // the farthest any lab reaches
      ['cell', { shell: 'cut', explode: 0, detail: true }],
      ['cell', { shell: 'whole', explode: 100, detail: true }],
      ['dna', { length: 14, bonds: true, inspect: 7 }],
      ['quantum', { electrons: 36 }],
      ['quantum', { electrons: 36, apart: 0 }]
    ]) {
      const sc = build(id, opts, .35);
      const sel = Object.keys(sc.parts)[0];
      for (const solo of [false, true]) {
        sDraws.length = 0;
        assert(sLayer.draw({ camera: { yaw: .4, pitch: .25, zoom: 1.1, dx: 0, dy: 0 }, shapes: sc.shapes, selected: sel, solo }));
        assert(sVisible().length > 0 && sDraws.every(d => !d.picking), `${id} solo=${solo}: invalid visible draw`);
        assert(sDraws.reduce((sum, d) => sum + d.count * d.instances / 3, 0) < 3e6, `${id}: too many triangles in a frame for a phone`);
        const solid = sc.shapes.filter(s => (!solo || s.part === sel) && ['sphere', 'ellipsoid'].includes(s.type) && (s.alpha ?? 1) >= .99).length;
        assert(sVisible().filter(d => d.kind === 'inst' && !d.blend).reduce((sum, d) => sum + d.instances, 0) >= solid, `${id} solo=${solo}: a solid shape is not drawn`);
        const lamp = sLamp();
        assert(lamp, `${id} solo=${solo}: no shadow pass`);
        const reach = Math.max(...sc.shapes.flatMap(s => s.points ? s.points.map(p => Math.hypot(...p))
          : s.type === 'rod' ? [s.a, s.b].map(p => Math.hypot(...p) + s.r) : Math.hypot(...s.p) + Math.max(...(s.radii || [s.r]))));
        assert(reach < 1 / lamp.frame[0], `${id}: a shape ${reach.toFixed(2)} from the center is outside the lamp and would lose its shadow`);
      }
    }

    // With one snapshot the dots are large, so they are smooth. Of carbon's six, only the two in its small 1s cloud stay light.
    sDraws.length = 0;
    sLayer.draw({ camera: { yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0 }, shapes: build('quantum', { apart: 0, snapshots: 1 }).shapes, selected: null, solo: false });
    assert.equal(sVisible().filter(d => d.kind === 'inst').sort((a, b) => a.count - b.count)[0].instances, 2, 'Large dots need the smooth sphere');

    // Two-pass depth ordering on Plant Cell: opaque pass (depthMask=true, blend=false) precedes translucent (depthMask=false, blend=true).
    sDraws.length = 0;
    const cellSc = build('cell', { shell: 'cut', explode: 50, detail: true });
    assert(sLayer.draw({ camera: { yaw: .38, pitch: .32, zoom: 1.12, dx: 0, dy: 0 }, shapes: cellSc.shapes, selected: 'chloroplast', solo: false }));
    const firstTrans = sVisible().findIndex(d => d.blend);
    assert(firstTrans > 0, 'Plant Cell must draw opaque shapes before translucent membranes');
    assert(sVisible().slice(0, firstTrans).every(d => d.depthMask && !d.blend));
    assert(sVisible().slice(firstTrans).every(d => !d.depthMask && d.blend));
    // Colors start at the 13th of 20 numbers per instance, so alpha is the 16th.
    const alphas = d => d.data.filter((_, i) => i % 20 === 15);
    assert(sDraws.filter(d => d.target && d.kind === 'inst').every(d => alphas(d).every(a => a >= .99)), 'Clear membranes must not cast shadows');

    // The outline surrounds the selected fruit but skips its thorns, and is gone when nothing is selected or the part is alone.
    const durianSc = build('projectile', { fruit: 'durian', components: true }, .5);
    const outlined = (selected, solo, shapes = durianSc.shapes) => {
      sDraws.length = 0;
      sLayer.draw({ camera: { yaw: .4, pitch: .25, zoom: 1.1, dx: 0, dy: 0 }, shapes, selected, solo });
      return sVisible().filter(d => d.grow > 0).reduce((sum, d) => sum + d.instances, 0);
    };
    const smooth = durianSc.shapes.filter(s => s.part === 'ball' && s.outline !== false).length;
    assert(outlined('ball', false) >= 2 * smooth && outlined('ball', false) < 50, 'The outline must skip the 90 thorns');
    assert.equal(outlined(null, false), 0); assert.equal(outlined('ball', true), 0);
    const tiny = cellSc.shapes.filter(s => s.part === 'ribosomes').length;
    assert(tiny && outlined('ribosomes', false, cellSc.shapes) >= 2 * tiny, 'Tiny parts keep their outline');

    // A catalog card gives its own size, because the shared surface is hidden there. The ground is drawn first
    // and hides nothing. Its light is straight overhead, so each shadow marks a horizontal position.
    Object.assign(sSurface, { clientWidth: 0, clientHeight: 0 });
    sDraws.length = 0;
    assert(sLayer.draw({ camera: { yaw: .4, pitch: .25, zoom: 1.1, dx: 0, dy: 0 }, shapes: durianSc.shapes, w: 300, h: 150 }));
    Object.assign(sSurface, { clientWidth: 400, clientHeight: 400 });
    assert.equal(`${sSurface.width} x ${sSurface.height}`, '600 x 300');
    assert.equal(sVisible().findIndex(d => d.depthMask), 2, 'Grass and lines come first');
    near(sLamp().view[3], 0); near(sLamp().view[4], 0);
    const cones = sVisible().filter(d => d.kind === 'inst').flatMap(d => d.data.filter((_, i) => i % 20 === 18));
    assert.equal(cones.reduce((a, b) => a + b), 91, 'The 90 thorns and the arrowhead come to a point');

    // Camera projection parity between scene-gl.js and viewer.js renderModel.
    centers.length = 0; sDraws.length = 0;
    const testCam = { yaw: -.52, pitch: .37, zoom: 1.35, dx: 23, dy: -15 };
    const testPt = [0.6, -0.35, 0.85];
    const testShape = [{ type: 'sphere', p: testPt, r: 0.25, color: '#ff5500', part: 'a' }];
    sLayer.draw({ camera: testCam, shapes: testShape, selected: null, solo: false });
    viewerCtx.renderModel(canvas, testShape, testCam, null, false);
    const draw0 = sVisible()[0], [sx, sy, ox, oy] = draw0.frame;
    const [X, Y] = [0, 1].map(row => testPt.reduce((sum, v, i) => sum + v * draw0.view[3 * i + row], 0));
    near(200 * (1 + X * sx + ox), centers[0][0], 1e-6);
    near(200 * (1 - Y * sy - oy), centers[0][1], 1e-6);

    // Offscreen non-antialiased picking: skips pick:false faces, does not repaint visible canvas, respects mouse vs touch radius.
    sDraws.length = 0;
    sLayer.draw({ camera: { yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0 }, shapes: [
      { type: 'face', points: [[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]], color: '#ffffff', alpha: .2, part: 'wall', pick: false },
      { type: 'sphere', p: [0, 0, 0], r: 0.3, color: '#44aa66', part: 'chloroplast' }
    ], selected: null, solo: false });
    sDraws.length = 0;
    sIdAt = (x, y) => x === 400 && y === 400 ? 1 : 0;
    assert.equal(sLayer.pick(203, 200, false)?.id, 'chloroplast');
    assert(sDraws.length === 1 && sDraws.every(d => d.target && d.picking && d.kind === 'inst'), 'pick:false faces must be skipped and visible buffer untouched');
    assert.equal(sTarget, null, 'Offscreen FBO must be unbound after picking');
    assert.equal(sLayer.pick(212, 200, false), undefined);
    assert.equal(sLayer.pick(212, 200, true)?.id, 'chloroplast', 'Touch radius should catch nearby target');

    // renderLabels draws visible labels and skips a back label occluded by a closer opaque sphere.
    const drawnTexts = [];
    const labelCtx = {
      ...makeCtx(),
      clearRect() {}, setTransform() {},
      strokeText(t) { drawnTexts.push(t); }, fillText() {}
    };
    const labelCanvas = { clientWidth: 400, clientHeight: 400, width: 400, height: 400, getContext: () => labelCtx };
    viewerCtx.renderLabels(labelCanvas, [
      { type: 'sphere', p: [0, 0, 1], r: 0.4, color: '#333', part: 'front', label: 'F' },
      { type: 'sphere', p: [0, 0, -1], r: 0.3, color: '#999', part: 'back', label: 'B' },
      { type: 'sphere', p: [1.5, 0, -1], r: 0.3, color: '#999', part: 'side', label: 'S' }
    ], { yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0 }, null, false);
    assert.deepEqual(drawnTexts, ['S', 'F'], 'Occluded back label B must be skipped while F and S render');
    drawnTexts.length = 0;
    viewerCtx.renderLabels(labelCanvas, [
      { type: 'sphere', p: [0, 0, 1], r: 0.02, color: '#333', part: 'dot' },
      { type: 'ellipsoid', p: [0, 0, -1], radii: [.3, .2, .01], alpha: 0, color: '#fff', part: 'name', label: '2p' }
    ], { yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0 }, null, false);
    assert.deepEqual(drawnTexts, ['2p'], 'A dot of an electron cloud must not hide a name, and a clear shape can carry one');
    // The Canvas view shows the same name, although its shape is clear.
    let ink = 0;
    const plain = { ...labelCtx, fillText() { ink = this.globalAlpha; } };
    viewerCtx.renderModel({ ...labelCanvas, getContext: () => plain }, [{ type: 'ellipsoid', p: [0, 0, 0], radii: [.3, .2, .01], alpha: 0, color: '#fff', part: 'name', label: '2p' }],
      { yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0 }, null, false);
    assert.equal(ink, 1, 'The Canvas view must draw the name of a clear shape');
    // On a phone 320 px wide, the DNA lab opens with readable letters. Zoomed far out, it drops them.
    const phone = { ...labelCanvas, clientWidth: 288, clientHeight: 320 }, [yaw, pitch, zoom] = labs.dna.view;
    drawnTexts.length = 0;
    viewerCtx.renderLabels(phone, build('dna').shapes, { yaw, pitch, zoom, dx: 0, dy: 0 }, null, false);
    for (const text of ['A', 'T', 'G', 'C', '5′', '3′']) assert(drawnTexts.includes(text), `No ${text} on a phone`);
    assert(parseFloat(labelCtx.font.split(' ')[1]) >= 9, `Letters too small on a phone: ${labelCtx.font}`);
    drawnTexts.length = 0;
    viewerCtx.renderLabels(phone, build('dna').shapes, { yaw, pitch, zoom: .4, dx: 0, dy: 0 }, null, false);
    assert(!drawnTexts.includes('A'), 'Letters pile up when zoomed out');
  }
}

// Every file the browser loads must exist and be on the preview allowlist, or its lab fails with a 404.
{
  const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
  const served = read('preview.py').match(/PUBLIC = set\("""([^"]+)"""/)[1].trim().split(/\s+/);
  const found = (files, pattern) => files.flatMap(file => [...read(file).matchAll(pattern)].map(match => match[1]));
  const loaded = [
    ...found(['index.html', 'projectile.html'], /(?:src|href)="([\w-]+\.\w+)/g), ...found(['style.css', 'library.css'], /url\(([\w-]+\.\w+)\)/g),
    ...found(['app.js', 'projectile.js'], /"([\w-]+\.webp)"/g), ...found(['physics.js', 'chemistry.js', 'biology.js'], /groundPhoto:"([\w-]+\.webp)"/g),
    ...found(['app.js'], /loadScript\("([\w-]+)"\)/g).map(name => `${name}.js`),
    ...[...read('app.js').split('];')[0].matchAll(/^ +\["\w+","(\w+)"/gm)].map(row => `${row[1].toLowerCase()}.js`)
  ];
  for (const file of ['mayon.webp', 'mango.webp', 'durian.webp', 'grass.webp', 'orbit.webp', 'orbit.js', 'earth-maps.js', 'scene-gl.js', 'physics.js', 'chemistry.js', 'biology.js', 'viewer.js', 'projectile.js']) assert(loaded.includes(file), `Test no longer finds ${file}`);
  for (const file of loaded) assert(served.includes(file), `Add ${file} to PUBLIC in preview.py`);
  for (const file of served) {
    assert(fs.existsSync(path.join(__dirname, file)), `preview.py lists a missing file: ${file}`);
    assert(loaded.includes(file), `preview.py serves ${file}, which no page loads`);
  }
  assert(/if path != "\/" and path\[1:\] not in PUBLIC:\s+self\.send_error\(404\)\s+return None/.test(read('preview.py')), 'preview.py must refuse every file outside PUBLIC');
  assert(/crossOrigin="anonymous"/.test(read('app.js')), 'A photo that WebGL may not read must fail to load, or the whole view fails');
  // These controls do not change the flight, so they must not restart it.
  assert.equal(labs.projectile.controls.filter(c => c.keepTime).map(c => c.key).join(), 'fruit,heading,components');
  assert(/\|\| c\.keepTime\)/.test(read('app.js')), 'app.js ignores keepTime');
  assert(/selected=scene\.start \|\|/.test(read('app.js')) && /c\.key==="electrons"\) \{selected=null/.test(read('app.js')), 'app.js must select the newest electron when their number changes');
}

console.log(`PASS: ${Object.keys(labs).length} labs, ${questions} quiz questions, ${trajectories} projectile cases, ${builds} scene builds; numerical science, shared quiz, viewer picking and 3D controls verified.`);
