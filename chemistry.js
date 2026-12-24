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
})();
