(() => {
  const sphere = (shapes, p, r, color, part, label, alpha = 1) => shapes.push({ type: 'sphere', p, r, color, part, label, alpha });
  const rod = (shapes, a, b, r, color, part, alpha = 1) => shapes.push({ type: 'rod', a, b, r, color, part, alpha });
  const ellipsoid = (shapes, p, radii, color, part, alpha = 1) => shapes.push({ type: 'ellipsoid', p, radii, color, part, alpha });

  registerLab('cell', {
    intro: 'Enter a photosynthetic plant cell. Open the outer layers, inspect the membrane systems, and connect each compartment to its job.',
    challenge: 'Imagine a photosynthetic cell in a mango leaf in a Philippine orchard. Find its chloroplasts and identify where light reactions and carbon fixation occur. Select a mitochondrion: why does the leaf cell still need it?',
    theory: 'Membranes create chemically distinct compartments. Chloroplast thylakoid membranes support the light reactions; the stroma supports the Calvin cycle. Mitochondria supply ATP through cellular respiration. A central vacuole, bounded by the tonoplast, stores solutes and contributes to turgor pressure. The cellulose-rich wall provides support outside the selectively permeable plasma membrane.',
    assumptions: 'Schematic photosynthetic plant cell: colors, dimensions, organelle counts and positions are illustrative. Cutaway surfaces and exploded spacing expose structures; they do not represent membrane rupture or real organelle motion. Many plant cells, including most root cells, lack chloroplasts. The mango-leaf scenario is hypothetical; this generic cell is not a measured mango cell or a model of orchard yield.',
    sources: [
      ['OpenStax · Eukaryotic cells', 'https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells'],
      ['OpenStax · Photosynthesis', 'https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis'],
      ['DOST-PCAARRD · Mango crop context', 'https://www.pcaarrd.dost.gov.ph/index.php/quick-information-dispatch-qid-articles/dost-pcaarrd-s-r-d-initiatives-to-advance-the-mango-industry']
    ],
    questions: [
      { prompt: 'In the hypothetical mango leaf cell, where do the light-dependent reactions occur?', options: ['Chloroplast thylakoid membranes', 'Nuclear envelope', 'Central vacuole', 'Cell wall'], answer: 0, why: 'Thylakoid membranes contain photosystems and electron transport components; carbon fixation occurs in the stroma.' },
      { prompt: 'What most directly supports turgor in a healthy plant cell?', options: ['DNA replication', 'Water entering the central vacuole', 'Ribosome assembly', 'Loss of the cell wall'], answer: 1, why: 'Water uptake expands the vacuole and presses the cell contents against the restraining wall.' },
      { prompt: 'Why does a photosynthetic plant cell have mitochondria?', options: ['To replace chloroplast DNA', 'To construct the cell wall directly', 'To make ATP by cellular respiration', 'To store all cellular water'], answer: 2, why: 'Plants respire as well as photosynthesize. Mitochondria help convert energy in organic molecules into usable ATP.' }
    ],
    controls: [
      { key: 'shell', label: 'Outer layers', type: 'select', options: [['cut', 'Open cutaway'], ['whole', 'Translucent enclosure']], value: 'cut' },
      { key: 'explode', label: 'Separate outer wall', type: 'range', min: 0, max: 100, step: 10, value: 0, unit: '%' },
      { key: 'detail', label: 'Show internal membranes', type: 'checkbox', value: true }
    ],
    view: [0.38, 0.32, 1.12],
    build(s) {
      const shapes = [];
      const parts = {
        nucleus: { name: 'Nucleus & nucleolus', color: '#b39aeb', description: 'The nuclear envelope encloses chromatin. The nucleolus produces rRNA and assembles ribosomal subunits; nuclear pores regulate exchange with the cytoplasm.' },
        chloroplast: { name: 'Chloroplast', color: '#4dbb69', description: 'A double-membrane plastid. Its stroma surrounds thylakoid membranes, which form stacks called grana. Light reactions occur in thylakoids; the Calvin cycle occurs in the stroma.' },
        vacuole: { name: 'Central vacuole & tonoplast', color: '#68cbd3', description: 'A large aqueous compartment enclosed by the tonoplast. Storage, ion and pH regulation, degradation and turgor all depend on this compartment.' },
        mitochondria: { name: 'Mitochondrion', color: '#eea367', description: 'The inner membrane folds into cristae, expanding the surface for electron transport and ATP synthesis. Plant cells use mitochondria for respiration.' },
        er: { name: 'Rough endoplasmic reticulum', color: '#82a8e1', description: 'An interconnected membrane system continuous with the nuclear envelope. Attached ribosomes synthesize proteins destined for membranes or the secretory pathway.' },
        golgi: { name: 'Golgi apparatus', color: '#e7a2bd', description: 'Stacks of cisternae modify and sort proteins and lipids. Vesicles transport cargo between the ER, Golgi, membrane and other destinations.' },
        ribosomes: { name: 'Ribosomes', color: '#ebd58b', description: 'RNA–protein complexes translate mRNA into polypeptides. They occur free in the cytosol and on rough ER.' },
        cytoplasm: { name: 'Cytosol', color: '#a8cda0', description: 'The aqueous portion of the cytoplasm outside organelles. Many metabolic reactions, including glycolysis, occur here.' },
        membrane: { name: 'Plasma membrane', color: '#8ce0bd', description: 'A lipid bilayer with proteins that controls exchange and communication. It lies just inside the cell wall.' },
        wall: { name: 'Cellulose-rich cell wall', color: '#5c9663', description: 'The extracellular wall supports cell shape and resists excess expansion as water enters. It is distinct from the plasma membrane.' }
      };
      const box = (x, y, z, color, part, alpha) => {
        const v = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
        const faces = [[0,1,2,3],[0,4,5,1],[0,3,7,4],[1,5,6,2]];
        if (s.shell === 'whole') faces.push([4,7,6,5],[3,2,6,7]);
        faces.forEach(f => shapes.push({ type: 'face', points: f.map(i => v[i]), color, part, alpha, pick:false }));
        [[0,1],[1,2],[2,3],[3,0],[0,4],[1,5],[3,7],[2,6],[4,5],[4,7],[5,6],[7,6]].forEach(([a,b]) => rod(shapes,v[a],v[b],part === 'wall' ? 0.068 : 0.023,color,part,0.75));
      };
      const e = Number(s.explode) / 100 * 0.42;
      box(1.77 + e, 1.20 + e * 0.55, 0.88 + e * 0.5, '#5c9663', 'wall', 0.15);
      box(1.67, 1.1, 0.79, '#8ce0bd', 'membrane', 0.10);
      shapes.push({type:'face',points:[[-1.6,-1.05,-0.72],[1.6,-1.05,-0.72],[1.6,-1.05,0.72],[-1.6,-1.05,0.72]],color:'#a8cda0',part:'cytoplasm',alpha:0.3});
      ellipsoid(shapes,[0.22,0.05,-0.15],[1.04,0.88,0.57],'#68cbd3','vacuole',0.5);
      ellipsoid(shapes,[-1.05,0.08,0.38],[0.46,0.49,0.39],'#b39aeb','nucleus',0.53);
      sphere(shapes,[-1.04,0.09,0.53],0.16,'#7552ad','nucleus');
      if(s.detail) {
        for(let i=0;i<13;i++) {
          const t=i*0.8;
          rod(shapes,[-1.05+0.29*Math.cos(t),0.08+0.31*Math.sin(t),0.44],[-1.05+0.27*Math.cos(t+0.6),0.08+0.31*Math.sin(t+0.6),0.47],0.018,'#dccbf1','nucleus');
        }
      }
      [[1.12,0.57,0.38],[0.14,0.91,0.15],[-0.62,-0.75,0.44]].forEach(([x,y,z]) => {
        ellipsoid(shapes,[x,y,z],[0.43,0.22,0.24],'#4dbb69','chloroplast',s.detail ? 0.56 : 0.92);
        if(s.detail) for(let stack=0;stack<3;stack++) {
          const px=x-0.24+stack*0.23;
          for(let disc=0;disc<4;disc++) ellipsoid(shapes,[px,y-0.08+disc*0.048,z+0.035],[0.095,0.017,0.145],'#21864d','chloroplast');
          if(stack<2) rod(shapes,[px,y,z],[px+0.23,y,z],0.018,'#77d382','chloroplast');
        }
      });
      [[1.13,-0.65,0.40],[-0.32,0.69,-0.48]].forEach(([x,y,z]) => {
        ellipsoid(shapes,[x,y,z],[0.36,0.17,0.20],'#eea367','mitochondria',s.detail ? 0.64 : 1);
        if(s.detail) for(let i=0;i<5;i++) {
          const px=x-0.23+i*0.105;
          rod(shapes,[px,y-0.08,z+0.07],[px+0.045,y+0.08,z+0.09],0.022,'#b96140','mitochondria');
        }
      });
      for(let level=0;level<4;level++) {
        for(let j=0;j<7;j++) {
          const t=-1.3+j*0.34, u=t+0.34, r=0.56+level*0.055;
          const a=[-1.03+r*Math.cos(t),0.04+r*Math.sin(t),0.17-level*0.09];
          const b=[-1.03+r*Math.cos(u),0.04+r*Math.sin(u),0.17-level*0.09];
          rod(shapes,a,b,0.043,'#82a8e1','er');
          if(s.detail && j%2===0) sphere(shapes,[a[0],a[1],a[2]+0.055],0.033,'#ebd58b','ribosomes');
        }
        const y=-0.65+level*0.11;
        rod(shapes,[0.16,y,0.66],[0.69,y+0.035,0.66],0.055,'#e7a2bd','golgi');
        sphere(shapes,[0.78+level*0.025,y+0.03,0.62],0.05,'#e7a2bd','golgi');
      }
      for(let i=0;i<16;i++) sphere(shapes,[-1.4+(i%6)*0.53,-0.94+Math.floor(i/6)*0.72,0.60+0.08*Math.sin(i*3)],0.027,'#ebd58b','ribosomes');
      const live = `${s.shell === 'cut' ? 'Cutaway' : 'Enclosed'} view  ·  Outer wall separated ${s.explode}%  ·  Tap or select any organelle below to inspect or isolate`;
      return { shapes, parts, live, stats: [['Cell type','Plant'],['Part groups',String(Object.keys(parts).length)],['View',s.shell === 'cut' ? 'Cutaway' : 'Enclosed']] };
    }
  });

  registerLab('dna', {
    intro: 'Rotate a right-handed DNA double helix. Follow each backbone, select a base pair, and inspect the complementary sequence.',
    challenge: 'For a hypothetical Philippine rice genetics exercise, use this synthetic DNA fragment. Compare A–T and G–C pairs, then read the complementary sequence and trace both strand directions. This is not a sequence from a rice variety.',
    theory: 'DNA consists of antiparallel nucleotide chains with covalent sugar–phosphate backbones. Hydrogen bonding pairs A with T and G with C; base stacking also contributes strongly to helix stability. In common B-DNA the bases lie inside a right-handed helix, with roughly 10–10.5 base pairs per turn and about 0.34 nm rise per pair. PhilRice uses DNA profiling to help distinguish rice varieties; this short synthetic sequence teaches pairing and cannot identify a variety or predict a crop trait.',
    assumptions: 'Idealized B-DNA with 10.5 base pairs per turn. Rods and spheres encode chemical groups, not individual atoms or bond lengths. Offset backbone attachment points suggest unequal grooves; this is not an atomic structure. Length changes the displayed fragment, not a biological replication process. Inspection is clamped to the displayed fragment. The sequence is invented for teaching, not sampled from Philippine rice or any named organism.',
    sources: [
      ['OpenStax · DNA structure', 'https://openstax.org/books/biology-2e/pages/14-2-dna-structure-and-sequencing'],
      ['RCSB PDB-101 · B-DNA', 'https://pdb101.rcsb.org/sci-art/geis-archive/gallery/geis-0394-b-dna'],
      ['NCBI Bookshelf · DNA conformations', 'https://www.ncbi.nlm.nih.gov/books/NBK6545/'],
      ['DA-PhilRice · DNA profiling of rice seeds', 'https://www.philrice.gov.ph/dna-profiling-sanitizes-rice-seeds/']
    ],
    questions: [
      { prompt: 'Which pair occurs in ordinary double-stranded DNA?', options: ['A–G', 'A–T', 'C–T', 'G–U'], answer: 1, why: 'Adenine pairs with thymine, and guanine pairs with cytosine. Uracil normally occurs in RNA.' },
      { prompt: 'The two DNA strands are antiparallel. This means…', options: ['Both run 5′ to 3′ in the same direction', 'One runs 5′ to 3′ opposite its partner', 'They contain identical base sequences', 'Their backbones have no covalent bonds'], answer: 1, why: 'At either end of the duplex, one strand has a 5′ end and the other has a 3′ end.' },
      { prompt: 'In the synthetic rice genetics exercise, how many hydrogen bonds are in a canonical G–C pair?', options: ['One', 'Two', 'Three', 'Four'], answer: 2, why: 'G–C has three hydrogen bonds and A–T has two. Base stacking and the surrounding solution also influence duplex stability.' }
    ],
    controls: [
      { key: 'length', label: 'Fragment length', type: 'range', min: 8, max: 20, step: 1, value: 14, unit: ' bp' },
      { key: 'inspect', maxKey: 'length', label: 'Inspect base pair', type: 'range', min: 1, max: 20, step: 1, value: 7, unit: '' },
      { key: 'bonds', label: 'Show hydrogen bonds', type: 'checkbox', value: true }
    ],
    view: [0.28, 0.09, 0.88],
    build(s) {
      const shapes = [], n = Number(s.length), selected = Math.min(n,Number(s.inspect))-1;
      const sequence='ATGCCGTAACGTGCTATCGA', partner={A:'T',T:'A',G:'C',C:'G'};
      const colors={A:'#e8b55b',T:'#73bcd8',G:'#b89be6',C:'#73c3a2'};
      const parts = {
        strand1: {name:'Backbone 1 · 5′ → 3′ upward',color:'#6fafe0',description:'Sugar–phosphate backbone. Covalent phosphodiester bonds connect nucleotides. Blue sugar markers alternate with pale phosphate markers; strand direction runs upward in this diagram.'},
        strand2: {name:'Backbone 2 · 3′ → 5′ upward',color:'#e496ac',description:'The complementary sugar–phosphate backbone runs antiparallel to strand 1. Its 5′ to 3′ direction is downward in this diagram.'},
        hydrogen: {name:'Hydrogen bonds',color:'#d6dde8',description:'Dashed links represent two hydrogen bonds for A–T and three for G–C. They join complementary bases across the duplex, unlike covalent backbone bonds.'}
      };
      // Fragments over 14 pairs shrink evenly to the same length, so both labeled ends stay in view.
      const step=Math.min(.30,3.9/(n-1)), radius=step/.34;
      if(!s.bonds) delete parts.hydrogen;
      const point=(i,phase=0) => {const angle=i*2*Math.PI/10.5+phase;return [radius*Math.cos(angle),(i-(n-1)/2)*step,-radius*Math.sin(angle)];};
      for(let i=0;i<n;i++) {
        const a=point(i), b=point(i,Math.PI*0.80), mid=a.map((v,j)=>(v+b[j])/2);
        const base=sequence[i], mate=partner[base], id=`pair${i+1}`, focus=i===selected;
        parts[id]={name:`Pair ${i+1} · ${base}–${mate}${focus?' · inspecting':''}`,color:colors[base],description:`Position ${i+1}: ${base} on strand 1 pairs with ${mate} on strand 2. ${base==='A'||base==='T'?'Two':'Three'} hydrogen bonds link this canonical pair. A and G are purines; C and T are pyrimidines.`};
        for(const [p,key,color,phase] of [[a,'strand1','#6fafe0',0],[b,'strand2','#e496ac',Math.PI*0.8]]) {
          sphere(shapes,p,0.105,color,key);
          if(i<n-1) {
            let prev=p;
            for(let k=1;k<=4;k++) {const q=point(i+k/4,phase);rod(shapes,prev,q,0.048,color,key);prev=q;}
            sphere(shapes,point(i+0.5,phase),0.075,'#dce5e7',key);
          }
        }
        const inset=(p,f)=>p.map((v,j)=>v+(mid[j]-v)*f);
        const endA=inset(a,0.90),endB=inset(b,0.90);
        rod(shapes,a,endA,focus?0.086:0.060,colors[base],id);
        rod(shapes,b,endB,focus?0.086:0.060,colors[mate],id);
        sphere(shapes,inset(a,0.50),focus?0.15:0.115,colors[base],id,base);
        sphere(shapes,inset(b,0.50),focus?0.15:0.115,colors[mate],id,mate);
        if(s.bonds) {
          const count=base==='A'||base==='T'?2:3;
          for(let h=0;h<count;h++) for(let dash=0;dash<3;dash++) {
            const yOffset=(h-(count-1)/2)*0.065;
            const u=dash/3,v=(dash+0.58)/3;
            const p=endA.map((x,j)=>x+(endB[j]-x)*u+(j===1?yOffset:0));
            const q=endA.map((x,j)=>x+(endB[j]-x)*v+(j===1?yOffset:0));
            rod(shapes,p,q,0.012,'#d6dde8','hydrogen');
          }
        }
        if(focus) {
          sphere(shapes,[a[0],a[1],a[2]],0.145,'#fff0bd',id,undefined,0.20);
          sphere(shapes,[b[0],b[1],b[2]],0.145,'#fff0bd',id,undefined,0.20);
        }
      }
      const endMarker = (p, dy, color, part, label) => sphere(shapes, [p[0], p[1] + dy, p[2]], 0.135, color, part, label);
      endMarker(point(0, 0), -0.28, '#5399d1', 'strand1', '5′');
      endMarker(point(n - 1, 0), 0.28, '#5399d1', 'strand1', '3′');
      endMarker(point(0, Math.PI * 0.8), -0.28, '#d47c96', 'strand2', '3′');
      endMarker(point(n - 1, Math.PI * 0.8), 0.28, '#d47c96', 'strand2', '5′');
      const seq1 = sequence.slice(0, n);
      const seq2 = seq1.split('').map(c => partner[c]).join('');
      const selBase = sequence[selected], selMate = partner[selBase];
      const live = `Strand 1: 5′–${seq1}–3′\nStrand 2: 3′–${seq2}–5′\nPair ${selected + 1}: ${selBase}–${selMate} · ${selBase === 'A' || selBase === 'T' ? 2 : 3} hydrogen bonds`;
      const gc=seq1.split('').filter(c=>c==='G'||c==='C').length;
      return { shapes, parts, live, stats: [['Length',`${n} bp`],['Inspected',`${selected+1}: ${selBase}–${selMate}`],['GC content',`${Math.round(gc/n*100)}%`]] };
    }
  });
})();
