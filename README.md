# Alamanac

An interactive science lab library for Filipino college students. This local prototype covers seven concepts and 24 multiple-choice questions with explanations. It has no accounts, backend, analytics or build step.

## Start locally

With Python 3 available, run the following in this directory.

```sh
python3 preview.py
```

Open [the local preview](http://127.0.0.1:8765/) in a browser. Stop the server with Ctrl+C. It listens only on the loopback interface and serves the app files. The labs work without internet access. External references need a connection. Opening `index.html` directly depends on browser local-file permissions.

## Explore

Drag to rotate, switch to Move to pan, and pinch or scroll to zoom. Select a part directly or by name. Isolate recenters that part and hides the others. Show all restores context. With keyboard focus on a model, arrows rotate it, Shift and arrows move it, + and − zoom, and Home resets the view.

| Lab | Experiment | Model and limits |
| --- | --- | --- |
| Circular orbits | Change altitude and inclination. Play or scrub through one revolution. Try the Diwata-2 example and separate the satellite’s parts. | Spherical Earth with an equator line, circular two-body motion, 600× time. The Diwata-2 preset, about 600 km and 97.9°, is a historical, approximate classroom example. It is not live tracking, and the spacecraft is not a faithful model. Satellite size, arrows, lighting and Earth images are illustrative. |
| Projectile motion | Launch a mango or a heavier durian. Set speed, elevation, height, gravity and heading. Scrub to compare displacement with velocity. | Uniform gravity and level ground without drag. In 3D the light shines straight down, so each shadow marks a horizontal position. The grass is decoration. A separate 2D graph carries over the fruit and launch settings and shows live velocity components. |
| Molecular geometry | Compare water, ammonia, methane and carbon dioxide. Toggle bonds and central lone pairs. | VSEPR, electron-pair geometry, approximate angles and symmetry-based polarity. Spacing changes the illustration. No molecular dynamics. |
| Ionic crystals | Slice a NaCl crop and identify an octahedral coordination shell. | Three layers of an extended ideal crystal. Boundary ions lack some neighbors. |
| Quantum states | Fill the s, p and d clouds with 1 to 36 electrons, from hydrogen to krypton. Pull the clouds apart, bring them together as one atom, slice them, or build them dot by dot. | Hydrogen states scaled with Slater’s rules, so sizes in larger atoms are rough. Each dot is one simulated measurement. Lowest states of single neutral atoms. The nucleus is drawn far too large. |
| Plant cell | Separate the outer wall from the plasma membrane, toggle membranes and isolate ten groups. | Schematic photosynthetic cell. Locations, counts and dimensions are illustrative. |
| DNA double helix | Change fragment length, trace antiparallel 5′/3′ ends and inspect complementary pairs. | Idealized right-handed B-DNA with 10.5 pairs per turn. Chemical groups are represented symbolically. |

Each lab includes a challenge, an explanation, model limits, primary reading and practice. Best completed quiz scores are stored only in this browser tab’s `sessionStorage` so they stay shared between the library cards and the 2D projectile graph, and clear when the tab closes. No student data is sent anywhere.

Every lab uses depth-tested WebGL2 when available: the orbit lab uses `orbit.js` with about 1.1 MB of NASA map data loaded on first open, and the others share `scene-gl.js` with a 2D label overlay. The same renderer draws the cards of the labs that share it. The orbit card is a picture of its lab. The fallback view uses Canvas.

## Scientific references

- Projectile motion follows [OpenStax University Physics §4.3](https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion). The component presentation draws on [OpenStax College Physics §3.4](https://openstax.org/books/college-physics/pages/3-4-projectile-motion) and [Idema, Mechanics and Relativity §6.1](https://phys.libretexts.org/Bookshelves/University_Physics/Mechanics_and_Relativity_%28Idema%29/06%3A_General_Planar_Motion/6.01%3A_Projectile_Motion).
- Circular orbits use [OpenStax University Physics §13.4](https://openstax.org/books/university-physics-volume-1/pages/13-4-satellite-orbits-and-energy), [JPL mean radius](https://ssd.jpl.nasa.gov/planets/phys_par.html) and [JPL gravitational parameter](https://ssd.jpl.nasa.gov/astro_par.html). The simulation uses km and seconds internally, converting acceleration to m/s² for display.
- Molecular structure and ionic crystals use [OpenStax Chemistry §7.6](https://openstax.org/books/chemistry-2e/pages/7-6-molecular-structure-and-polarity) and [§10.6](https://openstax.org/books/chemistry-2e/pages/10-6-lattice-structures-in-crystalline-solids).
- Quantum states use [OpenStax Chemistry §6.3](https://openstax.org/books/chemistry-2e/pages/6-3-development-of-quantum-theory) and [§6.4](https://openstax.org/books/chemistry-2e/pages/6-4-electronic-structure-of-atoms-electron-configurations), the ground states in [NIST’s table](https://www.nist.gov/pml/data/ion_energy) and [Slater’s rules](https://chem.libretexts.org/Courses/Ursinus_College/CHEM322%3A_Inorganic_Chemistry/01%3A_Atomic_Structure/1.03%3A_Multi-Electron_Atoms/1.3.04%3A_Slater%27s_Rules). The sodium flame follows [LibreTexts](https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry/Supplemental_Modules_and_Websites_%28Inorganic_Chemistry%29/Descriptive_Chemistry/Elements_Organized_by_Block/1_s-Block_Elements/Group__1%3A_The_Alkali_Metals/2Reactions_of_the_Group_1_Elements/Flame_Tests), and nickel mining in the Philippines follows [NAST PHL Bulletin No. 12](https://nast.dost.gov.ph/images/pdf%20files/Publications/Bulletins/NAST%20Bulletin%20No.%2012%20Impacts%20of%20Laterite%20Mining%20of%20Nickel%20and%20Iron%20Ores%20on%20Watersheds.pdf).
- Cell compartments and energy conversion use [OpenStax Biology §4.3](https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells) and [§8.1](https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis). DNA uses [OpenStax §14.2](https://openstax.org/books/biology-2e/pages/14-2-dna-structure-and-sequencing), [RCSB PDB-101](https://pdb101.rcsb.org/sci-art/geis-archive/gallery/geis-0394-b-dna) and [NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK6545/).

## Image credits

The orbit lab shows two NASA images at 2048 × 1024, stored in `earth-maps.js`. NASA notes that the clouds and ocean color in the day image were art-directed for a film. The night image is a historical map of city lights. Neither shows live conditions.

- **Day:** [Equirectangular Projected Earth for “LARGEST”](https://svs.gsfc.nasa.gov/3615/), NASA Scientific Visualization Studio 3615. Animator: Greg Shirah (NASA/GSFC). The Blue Marble data is courtesy of Reto Stockli (NASA/GSFC). Clouds: CPC (Climate Prediction Center) Cloud Composite. File: `flat_earth03.jpg`, unchanged.
- **Night:** [Earth At Night (WMS)](https://svs.gsfc.nasa.gov/2916/), NASA Scientific Visualization Studio 2916. Animators: Craig Mayhew (Raytheon) and Robert Simmon (SSAI). Scientists: Christopher Elvidge (NOAA/NGDC) and Marc Imhoff (NASA/GSFC). Data: Defense Meteorological Satellite Program Operational Linescan System. File: `earthatnight-2048.png`, converted to JPEG.

The orbit card, `orbit.webp`, is a picture of the orbit lab and shows both images.

The NASA images are used under [NASA’s media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). Alamanac is not an official project of NASA or of any university or agency it mentions, and none has endorsed it.

The projectile lab uses four photos. They are decoration, and none is to scale. The 2D graph shows the first three. The grass is the ground of the 3D view.

- **Backdrop:** [Mt. Mayon 2025](https://commons.wikimedia.org/wiki/File:Mt._Mayon_2025.jpg) by Sherwin Magayanes, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Cropped to the sky, volcano and forest, then resized. File: `mayon.webp`.
- **Mango:** [Carabao mangoes (Philippines)](https://commons.wikimedia.org/wiki/File:Carabao_mangoes_%28Philippines%29.jpg) by Obsidian Soul, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). One fruit cut out, brightened and resized. File: `mango.webp`.
- **Durian:** [Durian](https://commons.wikimedia.org/wiki/File:Durian.png), United States Department of Agriculture, public domain. Fruit cut out, brightened and resized. File: `durian.webp`.
- **Grass:** [Grass 005](https://ambientcg.com/view?id=Grass005) from ambientCG, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Color image, resized. File: `grass.webp`.

## Contribute

Work on a branch, review your diff, run the checks and open a pull request. Someone else reviews it before it reaches `main`. Start with [the contribution guide](CONTRIBUTING.md), which covers setup, science review, assets, tools and adding a lab. **Coding agents must read it before editing anything.**

The checks are `node test.cjs` and `node tools/generate-image.test.cjs`. They need no package install. No project license has been selected.
