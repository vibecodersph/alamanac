(() => {
  const red = '#ed6764', blue = '#709cfa', white = '#e8eef4', carbon = '#647489';
  const scale = (p, k) => p.map(v => v * k);
  const moleculeData = {
    water: {name: 'Water · H₂O', element: 'O', color: red, angle: 104.5, geometry: 'Bent', electronGeometry: 'Tetrahedral', bonding: 2, lone: 2, polarity: 'Polar',
      vectors: [[Math.sin(104.5 * Math.PI / 360), -Math.cos(104.5 * Math.PI / 360), 0], [-Math.sin(104.5 * Math.PI / 360), -Math.cos(104.5 * Math.PI / 360), 0]], pairs: [[0, .58, .82], [0, .58, -.82]]},
    ammonia: {name: 'Ammonia · NH₃', element: 'N', color: blue, angle: 107, geometry: 'Trigonal pyramidal', electronGeometry: 'Tetrahedral', bonding: 3, lone: 1, polarity: 'Polar',
      vectors: [0, 1, 2].map(i => { const y = -Math.sqrt((Math.cos(107 * Math.PI / 180) + .5) / 1.5); const r = Math.sqrt(1 - y * y); return [r * Math.cos(i * Math.PI * 2 / 3), y, r * Math.sin(i * Math.PI * 2 / 3)]; }), pairs: [[0, 1, 0]]},
    methane: {name: 'Methane · CH₄', element: 'C', color: carbon, angle: 109.5, geometry: 'Tetrahedral', electronGeometry: 'Tetrahedral', bonding: 4, lone: 0, polarity: 'Nonpolar',
      vectors: [[1, 1, 1], [-1, -1, 1], [1, -1, -1], [-1, 1, -1]].map(p => scale(p, 1 / Math.sqrt(3))), pairs: []},
    co2: {name: 'Carbon dioxide · CO₂', element: 'C', color: carbon, angle: 180, geometry: 'Linear', electronGeometry: 'Linear', bonding: 2, lone: 0, polarity: 'Nonpolar',
      vectors: [[-1, 0, 0], [1, 0, 0]], pairs: []}
  };
  registerLab('molecules', {
    intro: 'Turn a flat formula into a three-dimensional molecule. Compare water, ammonia, methane and carbon dioxide, then inspect their atoms, bonds and central lone pairs.',
    challenge: 'Imagine a Philippine campus water-quality class comparing H₂O and CO₂. Select each isolated molecule, reveal central lone pairs, and explain why one is bent and polar while the other is linear and nonpolar.',
    theory: 'VSEPR places regions of electron density around a central atom as far apart as possible, setting the electron-pair geometry. Lone pairs repel strongly and are invisible in molecular shape: water has a tetrahedral electron-pair geometry but a bent shape, and ammonia is trigonal pyramidal. Symmetrical shapes with identical outer atoms (CH₄, CO₂) cancel bond dipoles and are nonpolar; bent H₂O and pyramidal NH₃ are polar.',
    assumptions: 'Static ball-and-stick teaching models with approximate gas-phase angles: H₂O 104.5°, NH₃ 107°, CH₄ 109.5°, CO₂ 180°. Atom sizes and bond lengths are illustrative. Gold spheres mark central-atom lone pairs schematically, not electron positions or orbitals. CO₂ oxygen lone pairs are omitted. Polarity reflects net molecular dipole from symmetry in this idealized model. The campus example is hypothetical: these isolated molecules do not model liquid water, dissolved CO₂ chemistry or water quality.',
    sources: [
      ['OpenStax · Molecular structure and polarity', 'https://openstax.org/books/chemistry-2e/pages/7-6-molecular-structure-and-polarity'],
      ['LibreTexts · Electron group geometry', 'https://chem.libretexts.org/Bookshelves/Introductory_Chemistry/Chemistry_for_Allied_Health_%28Soult%29/04%3A_Structure_and_Function/4.03%3A_Electron_Group_Geometry']
    ],
    questions: [
      {prompt: 'In the hypothetical campus water study, what is the shape of an isolated H₂O molecule?', options: ['Linear', 'Bent', 'Tetrahedral'], answer: 1, why: 'Oxygen has two bonds and two lone pairs. The atom positions form a bent shape.'},
      {prompt: 'How many regions of electron density surround carbon in CO₂?', options: ['Two', 'Four', 'Six'], answer: 0, why: 'Each double bond is one region in VSEPR. Two regions give a linear arrangement.'},
      {prompt: 'Which molecule has an approximately 109.5° bond angle and no central lone pairs?', options: ['NH₃', 'H₂O', 'CH₄'], answer: 2, why: 'Four equivalent C–H bonds point toward the corners of a tetrahedron.'},
      {prompt: 'Why is CO₂ nonpolar even though each C=O bond is polar?', options: ['Its equal bond dipoles point 180° apart and cancel', 'Carbon has two lone pairs that shield the charge', 'Double bonds are never polar'], answer: 0, why: 'In a linear symmetric molecule, the two equal and opposite C=O bond dipoles cancel to give zero net dipole moment.'}
    ],
    controls: [
      {key: 'molecule', label: 'Molecule', type: 'select', options: Object.entries(moleculeData).map(([key, m]) => [key, m.name]), value: 'water'},
      {key: 'pairs', label: 'Show central lone pairs', type: 'checkbox', value: true},
      {key: 'bonds', label: 'Show bonds', type: 'checkbox', value: true},
      {key: 'spread', label: 'Model spacing', type: 'range', min: 85, max: 115, step: 5, value: 100, unit: '%'}
    ],
    view: [.38, -.32, 1.25],
    build(s) {
      const m = moleculeData[s.molecule] || moleculeData.water;
      const shapes = [], parts = {};
      parts.center = {name: `Central ${m.element} atom`, color: m.color, description: `${m.name}: ${m.electronGeometry.toLowerCase()} electron-pair geometry, ${m.geometry.toLowerCase()} molecular shape, ${m.bonding} bonding region${m.bonding === 1 ? '' : 's'} and ${m.lone} central lone pair${m.lone === 1 ? '' : 's'}. Overall polarity: ${m.polarity.toLowerCase()}.`};
      shapes.push({type: 'sphere', p: [0, 0, 0], r: .46, color: m.color, part: 'center', label: m.element});
      m.vectors.forEach((v, i) => {
        const id = `atom${i}`, bond = `bond${i}`, p = scale(v, 1.48 * Number(s.spread) / 100), oxygen = s.molecule === 'co2';
        const element = oxygen ? 'O' : 'H', color = oxygen ? red : white;
        parts[id] = {name: `${element} atom ${i + 1}`, color, description: `${oxygen ? 'Oxygen is double-bonded to carbon' : 'Hydrogen forms one single bond to the central atom'}. Bond angle at ${m.element}: approximately ${m.angle}°.`};
        shapes.push({type: 'sphere', p, r: oxygen ? .4 : .29, color, part: id, label: element});
        if (s.bonds) {
          parts[bond] = {name: `${m.element}–${element} ${oxygen ? 'double' : 'single'} bond ${i + 1}`, color: '#aebad0', description: oxygen ? 'A C=O double bond shares two electron pairs; it counts as one region in VSEPR.' : 'A single covalent bond shares one pair of electrons.'};
          (oxygen ? [-.075, .075] : [0]).forEach(offset => {
            const a = scale(v, .43), b = p.map((x,j)=>x-v[j]*(oxygen?.37:.26));
            a[1]+=offset; b[1]+=offset;
            const mid = a.map((x, j) => (x + b[j]) / 2);
            shapes.push({type: 'rod', a, b: mid, r: .065, color: m.color, part: bond}, {type: 'rod', a: mid, b, r: .065, color, part: bond});
          });
        }
      });
      if (s.pairs && m.lone) {
        parts.pairs = {name: 'Central lone pairs', color: '#f1bf63', description: `${m.lone} nonbonding electron pair${m.lone === 1 ? '' : 's'} on the central atom. Each gold pair is a schematic marker for one electron-density region.`};
        m.pairs.forEach(v => [-1, 1].forEach(side => {
          const p = scale(v, 1.12); p[0] += side * .105;
          shapes.push({type: 'sphere', p, r: .095, color: '#f1bf63', part: 'pairs'});
        }));
      }
      const live = `Electron-pair geometry: ${m.electronGeometry}  ·  Molecular polarity: ${m.polarity}${s.pairs && !m.lone ? `  ·  No central lone pairs on ${m.element}` : ''}`;
      return {shapes, parts, live, stats: [['Shape', m.geometry], ['Bond angle', `${m.angle}°`], ['Central lone pairs', `${m.lone}`]]};
    }
  });

  registerLab('crystal', {
    intro: 'Explore a three-dimensional fragment of sodium chloride. Slice its layers and reveal the six neighbors around an interior ion.',
    challenge: 'Philippine salt makers use solar evaporation to obtain salt crystals. Inspect the ideal NaCl lattice: show its coordination shell, find four neighbors in the center plane and two along the depth axis, then slice and restore the front layer.',
    theory: 'NaCl is an extended ionic lattice, not a collection of separate molecules. Each interior Na⁺ has six equally near Cl⁻ neighbors in an octahedral arrangement, and each Cl⁻ has six Na⁺ neighbors. The full crystal has a 1:1 ion ratio. Each ion species forms a face-centered cubic sublattice. DOST documents solar evaporation in Philippine salt production; this model isolates NaCl structure, not the composition of harvested sea salt or the evaporation process.',
    assumptions: 'Finite 3 × 3 × 3 crop of the rock-salt lattice, with illustrative radii and spacing. Crop edges omit neighbors that exist in the bulk; the odd-sized crop need not be neutral. Thin gold lines show nearest-neighbor directions, not covalent bonds. Slicing hides layers without changing the bulk coordination number.',
    sources: [
      ['OpenStax · Ionic bonding', 'https://openstax.org/books/chemistry-2e/pages/7-1-ionic-bonding'],
      ['OpenStax · Lattice structures in crystalline solids', 'https://openstax.org/books/chemistry-2e/pages/10-6-lattice-structures-in-crystalline-solids'],
      ['DOST · Salt farms in the Visayas and Mindanao', 'https://www.dost.gov.ph/knowledge-resources/news/74-2022-news/2906-gis-maps-salt-farms-and-supply-chain-in-visayas-and-mindanao.html']
    ],
    questions: [
      {prompt: 'How many nearest Cl⁻ neighbors surround an interior Na⁺ ion in rock salt?', options: ['Four', 'Six', 'Eight'], answer: 1, why: 'The six opposite-charge neighbors lie along three perpendicular axes: an octahedral coordination shell.'},
      {prompt: 'For the NaCl component of Philippine sea salt, what does the formula NaCl represent?', options: ['An isolated two-atom molecule', 'A 1:1 ratio of ions in an extended crystal', 'Six sodium ions for every chloride ion'], answer: 1, why: 'NaCl gives the simplest ion ratio. Its lattice continues in three dimensions.'},
      {prompt: 'A sliced view shows only four neighbors around the center. What is the bulk coordination number?', options: ['Four', 'Two', 'Six'], answer: 2, why: 'The other two neighbors lie in hidden layers. Changing the view does not change the bulk structure.'}
    ],
    controls: [
      {key: 'center', label: 'Interior reference ion', type: 'select', options: [['sodium', 'Na⁺ · sodium'], ['chloride', 'Cl⁻ · chloride']], value: 'sodium'},
      {key: 'layers', label: 'Visible layers · back to front', type: 'range', min: 1, max: 3, step: 1, value: 3, unit: ''},
      {key: 'shell', label: 'Highlight coordination shell', type: 'checkbox', value: true}
    ],
    view: [.6, -.35],
    build(s) {
      const shapes = [], parts = {}, na = '#a48bfa', cl = '#5dccad', gold = '#f1bf63';
      const centerNa = s.center !== 'chloride', centerLabel = centerNa ? 'Na⁺' : 'Cl⁻';
      const layers = Number(s.layers), centerVisible = layers >= 2;
      if (centerVisible) parts.center = {name: `Reference ${centerLabel}`, color: centerNa ? na : cl, description: `Interior ${centerLabel}: six opposite-charge nearest neighbors in the bulk crystal. Select the shell to inspect their octahedral arrangement.`};
      if (s.shell) parts.shell = {name: 'Coordination shell', color: gold, description: 'Six nearest opposite-charge ions: four in the center layer, one behind and one in front. Thin gold lines meet at the reference ion’s center to show octahedral geometry (not covalent bonds).'};
      parts.sodium = {name: 'Sodium ions · Na⁺', color: na, description: 'Sodium cations carry charge +1. Each bulk sodium ion is surrounded by six chloride ions.'};
      parts.chloride = {name: 'Chloride ions · Cl⁻', color: cl, description: 'Chloride anions carry charge −1. Each bulk chloride ion is surrounded by six sodium ions.'};
      let count = 0, visibleShell = 0;
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        if (z > layers - 2) continue;
        const center = x === 0 && y === 0 && z === 0, neighbor = Math.abs(x) + Math.abs(y) + Math.abs(z) === 1;
        const sodium = (Math.abs(x + y + z) % 2 === 0) === centerNa;
        const part = center ? 'center' : (s.shell && neighbor ? 'shell' : sodium ? 'sodium' : 'chloride');
        const p = [x * 1.05, y * 1.05, z * 1.05];
        shapes.push({type: 'sphere', p, r: sodium ? .26 : .36, color: sodium ? na : cl, part, label: sodium ? 'Na⁺' : 'Cl⁻'});
        if (neighbor) {
          visibleShell++;
          if (s.shell && centerVisible) shapes.push({type: 'rod', a: [0, 0, 0], b: p, r: .025, color: gold, part: 'shell'});
        }
        count++;
      }
      const live = layers === 1
        ? `Showing back layer only · Interior reference ${centerLabel} is hidden in the middle layer (1 of its 6 bulk neighbors is visible here)`
        : layers === 2
          ? `Showing back + middle layers · Interior ${centerLabel} visible with 5 of 6 octahedral neighbors (front neighbor hidden)`
          : `Showing all 3 layers · Complete 6-ion octahedral shell visible around interior ${centerLabel}`;
      return {shapes, parts, live, stats: [['Bulk coordination', '6 : 6'], ['Visible ions', `${count}`], ['Visible neighbors', `${visibleShell} / 6`]]};
    }
  });

  // Quantum states. x points to the front left, y to the front right and z up, turned so that all three look equally long.
  const axes = [[-.6, -6.4 / 17, 12 / 17], [.8, -4.8 / 17, 9 / 17], [0, 15 / 17, 8 / 17]];
  // Each shape letter lists its directions: name, angular part of the wave (largest value 1), slice plane, description.
  const letters = 'spd', forms = [
    [['', () => 1, [1, 2], 'a round cloud, the same in every direction.']],
    ['x', 'y', 'z'].map((name, i) => [name, (...d) => d[i], [i % 2, 2], `two lobes along the ${name} axis, with the nucleus between them.`]),
    [['xy', (x, y) => 2 * x * y, [0, 1], 'four lobes between the x and y axes.'],
      ['xz', (x, y, z) => 2 * x * z, [0, 2], 'four lobes between the x and z axes.'],
      ['yz', (x, y, z) => 2 * y * z, [1, 2], 'four lobes between the y and z axes.'],
      ['x²−y²', (x, y) => x * x - y * y, [0, 1], 'four lobes along the x and y axes.'],
      ['z²', (x, y, z) => (3 * z * z - 1) / 2, [1, 2], 'two lobes along the z axis and a ring around the middle.']]
  ];
  // In filling order: shell n, shape ℓ, the period that fills it, and its row on the map.
  const subshells = [[1, 0, 1, 0], [2, 0, 2, 1], [2, 1, 2, 1], [3, 0, 3, 2], [3, 1, 3, 2], [4, 0, 4, 4], [3, 2, 4, 3], [4, 1, 4, 4]];
  const elements = 'Hydrogen H,Helium He,Lithium Li,Beryllium Be,Boron B,Carbon C,Nitrogen N,Oxygen O,Fluorine F,Neon Ne,Sodium Na,Magnesium Mg,Aluminum Al,Silicon Si,Phosphorus P,Sulfur S,Chlorine Cl,Argon Ar,Potassium K,Calcium Ca,Scandium Sc,Titanium Ti,Vanadium V,Chromium Cr,Manganese Mn,Iron Fe,Cobalt Co,Nickel Ni,Copper Cu,Zinc Zn,Gallium Ga,Germanium Ge,Arsenic As,Selenium Se,Bromine Br,Krypton Kr'.split(',').map(e => e.split(' '));
  const exceptions = [24, 29]; // chromium and copper have one electron in 4s and one more in 3d
  const SNAPSHOTS = 200, clouds = {};
  function fillStates(electrons) {
    let left = electrons;
    const held = subshells.map(([, l]) => { const k = Math.min(left, 4 * l + 2); left -= k; return k; });
    if (exceptions.includes(electrons)) { held[5]--; held[6]++; }
    return held;
  }
  // Slater's rules: the nuclear charge that other electrons leave uncovered.
  function pull(electrons, held, n, l) {
    const own = n === 1 ? .3 : .35;
    return electrons + own - subshells.reduce((hidden, [n2, l2], i) => {
      const inner = n2 < n || n2 === n && l2 < 2;
      return hidden + held[i] * (n2 === n && (l2 === 2) === (l === 2) ? own : !inner ? 0 : l === 2 || n2 < n - 1 ? 1 : .85);
    }, 0);
  }
  // Hydrogen's radial wave at r Bohr radii.
  function radial(n, l, r) {
    const x = 2 * r / n, a = 2 * l + 1;
    let before = 0, now = 1;
    for (let k = 0; k < n - l - 1; k++) [before, now] = [now, ((2 * k + 1 + a - x) * now - (k + a) * before) / (k + 1)];
    return x ** l * Math.exp(-x / 2) * now;
  }
  // Dots drawn at random from |ψ|², out to the radius that holds 90% of it. Positions are in units of that radius.
  function cloud(n, l, m, flat = false) {
    const key = [n, l, m, flat].join();
    if (clouds[key]) return clouds[key];
    const [, angular, plane] = forms[l][m], step = n * (n + 1) / 400, dots = [];
    const share = power => {
      let sum = 0;
      return Array.from({length: 2000}, (_, i) => sum += radial(n, l, i * step) ** 2 * (i * step) ** power);
    };
    const volume = share(2), edge = volume.findIndex(v => v > .9 * volume[1999]), table = flat ? share(1) : volume;
    let seed = 1000 * n + 100 * l + m + 1;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    while (dots.length < 2 * SNAPSHOTS) {
      const d = [0, 0, 0], turn = 2 * Math.PI * random(), up = 2 * random() - 1, out = Math.sqrt(1 - up * up);
      if (flat) { d[plane[0]] = Math.cos(turn); d[plane[1]] = Math.sin(turn); }
      else { d[0] = out * Math.cos(turn); d[1] = out * Math.sin(turn); d[2] = up; }
      const value = angular(...d);
      if (value * value < random()) continue;
      const target = (dots.length + .5) * .618034 % 1 * table[edge], at = table.findIndex(v => v >= target);
      dots.push({p: [0, 1, 2].map(i => (d[0] * axes[0][i] + d[1] * axes[1][i] + d[2] * axes[2][i]) * at / edge),
        dark: value * radial(n, l, at * step) * radial(n, l, edge * step) > 0}); // either sign may be dark, so the outer part always is
    }
    return clouds[key] = {dots, reach: edge * step};
  }
  registerLab('quantum', {
    intro: 'Where are the electrons in an atom? Add them one at a time and see which s, p or d cloud each one joins. The red dot in every cloud is the same nucleus. Pull the clouds apart to compare their shapes, or bring them together as one atom.',
    challenge: 'Add electrons one at a time from 1 to 10. Which one is the first to enter a p cloud, and which is the first to share a p cloud? Slide Snapshots down to 1 and back up to see a cloud build. Then try nickel and find its two unpaired electrons.',
    theory: 'State: an electron in an atom has no path. It is in a state, like a seat on a bus, and each state holds one electron (Pauli).\nCloud: the cloud of a state shows where its electron is likely to be found. Textbooks call it an orbital.\nName: in 2p, the 2 is the shell and the p is the shape. Higher shells are larger. An s cloud is round, a p cloud has two lobes and most d clouds have four.\nSpin: each cloud has two states, spin up ↑ and spin down ↓, like a pair of seats. A shell has one s cloud, plus three p clouds from shell 2 and five d clouds from shell 3. So s holds 2 electrons, p holds 6 and d holds 10.\nFilling: electrons take the lowest states first (aufbau). Among the p clouds, or the d clouds, each gets one electron before any two share, just as passengers take an empty pair of seats first (Hund).\nLight: electrons can change state. In a flame, sodium’s outer electron rises from 3s to 3p. When it falls back, it gives off yellow-orange light near 589 nm. Salty sabaw boiling over on a gas stove can show it.',
    assumptions: 'Each cloud is an exact hydrogen state, shrunk with Slater’s rules to allow for the other electrons, so sizes in larger atoms are rough. Each dot is one simulated measurement of one electron, each time in a fresh atom of the same kind. Dots stop at the radius that holds 90% of the cloud. Dark and light dots show the two signs of the electron wave, not charge. Grey clouds are empty states, and higher empty states are not drawn. A slice goes through the nucleus and along the lobes. Apart, all clouds are drawn equally large, and their rows are not an energy scale. Together, they share one scale. The nucleus is drawn far too large. The arrows are labels, not directions in space. The x, y and z shapes are the real-valued set used in chemistry, and a free atom has no fixed direction. Fillings are the lowest states of single neutral atoms. Nickel in ore is in compounds, so its electrons are arranged differently.',
    sources: [
      ['OpenStax · Quantum numbers and orbitals', 'https://openstax.org/books/chemistry-2e/pages/6-3-development-of-quantum-theory'],
      ['OpenStax · Electron configurations', 'https://openstax.org/books/chemistry-2e/pages/6-4-electronic-structure-of-atoms-electron-configurations'],
      ['NIST · Ground states of neutral atoms', 'https://www.nist.gov/pml/data/ion_energy'],
      ['LibreTexts · Slater’s rules', 'https://chem.libretexts.org/Courses/Ursinus_College/CHEM322%3A_Inorganic_Chemistry/01%3A_Atomic_Structure/1.03%3A_Multi-Electron_Atoms/1.3.04%3A_Slater%27s_Rules'],
      ['LibreTexts · Flame tests', 'https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry/Supplemental_Modules_and_Websites_(Inorganic_Chemistry)/Descriptive_Chemistry/Elements_Organized_by_Block/1_s-Block_Elements/Group__1%3A_The_Alkali_Metals/2Reactions_of_the_Group_1_Elements/Flame_Tests'],
      ['NAST PHL · Nickel mining in the Philippines', 'https://nast.dost.gov.ph/images/pdf%20files/Publications/Bulletins/NAST%20Bulletin%20No.%2012%20Impacts%20of%20Laterite%20Mining%20of%20Nickel%20and%20Iron%20Ores%20on%20Watersheds.pdf']
    ],
    questions: [
      {prompt: 'What does the cloud of a 2p state show?', options: ['Where its electron is likely to be found', 'The path of its electron around the nucleus', 'Hundreds of small electrons'], answer: 0, why: 'Each dot is one possible measurement of a single electron. Quantum theory gives the chance of finding it at each place, not a path.'},
      {prompt: 'What do the 3 and the s in 3s mean?', options: ['3 electrons that spin', 'Shell 3 and a round cloud', '3 lobes in shell s'], answer: 1, why: 'The number is the shell and the letter is the shape. A small raised number, as in 3s¹, counts the electrons.'},
      {prompt: 'How many electrons fill all three 2p clouds?', options: ['Two', 'Three', 'Six'], answer: 2, why: 'Each cloud has two states, spin up and spin down. Three clouds with two states each hold six electrons.'},
      {prompt: 'Carbon has two 2p electrons. Where are they in its lowest state?', options: ['Together in one 2p cloud', 'In two different 2p clouds, with the same spin', 'One in 2p and one in 3s'], answer: 1, why: 'Clouds of equal energy get one electron each before any two share. This is Hund’s rule.'}
    ],
    example: {label: 'Try nickel, a metal mined in the Philippines', values: {electrons: 28}},
    controls: [
      {key: 'electrons', label: 'Electrons in the atom', type: 'range', min: 1, max: 36, step: 1, value: 6, unit: ''},
      {key: 'apart', label: 'Pull the clouds apart', type: 'range', min: 0, max: 100, step: 5, value: 100, unit: '%'},
      {key: 'snapshots', label: 'Snapshots · dots per electron', type: 'range', min: 1, max: SNAPSHOTS, step: 1, value: SNAPSHOTS, unit: ''},
      {key: 'slice', label: 'Slice each cloud', type: 'checkbox', value: false}
    ],
    view: [-.16, .1],
    build(s) {
      const shapes = [], parts = {}, electrons = Number(s.electrons), snapshots = Number(s.snapshots), apart = Number(s.apart) / 100;
      const held = fillStates(electrons), before = fillStates(electrons - 1), newest = held.findIndex((k, i) => k > before[i]);
      const period = Math.max(...subshells.map((row, i) => held[i] && row[2])), rows = [1, 2, 3, 5][period - 1], columns = [1, 4, 4, 5][period - 1];
      const [dx, dy, size, ball] = [[0, 0, 1.6, .2], [1.46, 2.1, .7, .15], [1.42, 1.5, .52, .13], [1.12, .93, .35, .095]][period - 1];
      const reach = ([n, l]) => cloud(n, l, 0).reach / pull(electrons, held, n, l);
      const widest = Math.max(...subshells.map((row, i) => held[i] && reach(row)));
      const written = subshells.map(([n, l], i) => n + letters[l] + [...String(held[i])].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''));
      let start, places = 0, unpaired = 0;
      subshells.forEach((row, i) => {
        const [n, l, fills, level] = row, count = 2 * l + 1;
        if (fills > period) return;
        const tones = [['#ef8f22', '#ffc878'], ['#2a6cea', '#8cbcff'], ['#a03ad0', '#dc9df5']][l];
        const radius = apart * size + (1 - apart) * 2.1 * reach(row) / widest;
        const gaps = n - l - 1, inside = gaps ? ` It has ${gaps} round gap${gaps > 1 ? 's' : ''} (node${gaps > 1 ? 's' : ''}) inside, where the electron is never found.` : '';
        forms[l].forEach(([direction, , , shape], m) => {
          const taken = Math.floor((held[i] - 1 - m) / count) + 1; // one electron in each direction before any two share
          places += 2;
          unpaired += taken % 2;
          if (!taken && apart < .5) return;
          const part = n + letters[l] + direction, column = l ? columns - (l === 1 ? 3 : 5) + m : 0;
          const at = [(column - (columns - 1) / 2) * dx * apart, ((level - (rows - 1) / 2) * dy + 2 * (ball - .2)) * apart, 0];
          if (i === newest && m === (held[i] - 1) % count) start = part;
          parts[part] = {name: `${n}${letters[l]}${direction && ' ' + direction} ${['· empty', '↑', '↑↓'][taken]}`, color: taken ? tones[0] : '#c5ccd8',
            description: `Shell ${n}, shape ${letters[l]}: ${shape}${inside} ${['Both of its states are empty. Grey dots show where an electron would be.', 'One of its two states is taken: spin up ↑.', 'Both of its states are taken: spin up ↑ and spin down ↓.'][taken]}`};
          const r = (.01 + .014 * radius) * (taken ? 1 + 2 / Math.sqrt(snapshots) : 1);
          for (const dot of cloud(n, l, m, s.slice).dots.slice(0, taken * snapshots || SNAPSHOTS))
            shapes.push({type: 'sphere', p: dot.p.map((v, j) => at[j] + v * radius), r, color: taken ? tones[dot.dark ? 0 : 1] : '#bcc5d3', part, outline: false});
          shapes.push({type: 'sphere', p: at, r: .045, color: '#d5402b', part});
          if (apart < .8) return;
          const y = at[1] - radius - ball * 1.2;
          shapes.push({type: 'ellipsoid', p: [at[0] - ball * 1.9, y, 0], radii: [ball * 1.5, ball, .01], color: '#ffffff', alpha: 0, label: n + letters[l], part, outline: false});
          for (const j of [0, 1]) shapes.push({type: 'sphere', p: [at[0] + ball * (.7 + 2.2 * j), y, 0], r: ball, color: j < taken ? tones[0] : '#dfe4ec', alpha: j < taken ? 1 : .4, label: j < taken ? '↑↓'[j] : undefined, part});
        });
      });
      const [name, symbol] = elements[electrons - 1], [n, l] = subshells[newest], plural = k => k > 1 ? 's' : '';
      const live = `${name}: ${written.filter((_, i) => held[i]).join(' ')}\n${!apart ? 'All clouds share one nucleus. This is the whole atom.' : `Read ${written[newest]} as shell ${n}, shape ${letters[l]}, ${held[newest]} electron${plural(held[newest])}.${exceptions.includes(electrons) ? ' An exception to the filling order: 4s keeps only one.' : ''}`}`;
      return {shapes, parts, start, live, stats: [['Element', `${name} (${symbol}, ${electrons} proton${plural(electrons)})`], ['States filled', `${electrons} of ${places} (shown)`], ['Unpaired electrons', `${unpaired}`]]};
    }
  });
})();
