# Alamanac

An interactive college science lab library. This local prototype covers six concepts and 19 multiple-choice questions with explanations. It has no accounts, backend, analytics or build step.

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
| Circular orbits | Change altitude and inclination. Play or scrub through one revolution. | Spherical Earth, circular two-body motion, 600× time. Geographic outlines, satellite size and arrows are illustrative. |
| Projectile motion | Set speed, elevation, height, gravity and heading. Scrub to compare displacement with velocity. | Uniform gravity and level ground without drag. A separate 2D graph offers precise numerical entry and formulas. |
| Molecular geometry | Compare water, ammonia, methane and carbon dioxide. Toggle bonds and central lone pairs. | VSEPR and approximate angles. Spacing changes the illustration. No molecular dynamics. |
| Ionic crystals | Slice a NaCl crop and identify an octahedral coordination shell. | Three layers of an extended ideal crystal. Boundary ions lack some neighbors. |
| Plant cell | Separate outer layers, toggle membranes and isolate ten groups. | Schematic photosynthetic cell. Locations, counts and dimensions are illustrative. |
| DNA double helix | Change fragment length and inspect complementary pairs. | Idealized right-handed B-DNA with 10.5 pairs per turn. Chemical groups are represented symbolically. |

Each lab includes a challenge, an explanation, model limits, primary reading and practice. Progress records best completed quiz scores in the current library page. Reloading or navigating to the standalone graph starts a separate session. No student data is sent anywhere.

## Scientific references

- Projectile motion follows [OpenStax University Physics §4.3](https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion). The component presentation draws on [OpenStax College Physics §3.4](https://openstax.org/books/college-physics/pages/3-4-projectile-motion) and [Idema, Mechanics and Relativity §6.1](https://phys.libretexts.org/Bookshelves/University_Physics/Mechanics_and_Relativity_%28Idema%29/06%3A_General_Planar_Motion/6.01%3A_Projectile_Motion).
- Circular orbits use [OpenStax University Physics §13.4](https://openstax.org/books/university-physics-volume-1/pages/13-4-satellite-orbits-and-energy), [JPL mean radius](https://ssd.jpl.nasa.gov/planets/phys_par.html) and [JPL gravitational parameter](https://ssd.jpl.nasa.gov/astro_par.html). The simulation uses km and seconds internally, converting acceleration to m/s² for display.
- Molecular structure and ionic crystals use [OpenStax Chemistry §7.6](https://openstax.org/books/chemistry-2e/pages/7-6-molecular-structure-and-polarity) and [§10.6](https://openstax.org/books/chemistry-2e/pages/10-6-lattice-structures-in-crystalline-solids).
- Cell compartments and energy conversion use [OpenStax Biology §4.3](https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells) and [§8.1](https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis). DNA uses [OpenStax §14.2](https://openstax.org/books/biology-2e/pages/14-2-dna-structure-and-sequencing), [RCSB PDB-101](https://pdb101.rcsb.org/sci-art/geis-archive/gallery/geis-0394-b-dna) and [NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK6545/).

## Verification and collaboration

Run `node test.cjs` with a recent Node.js runtime. No package install is required. See [the contribution guide](CONTRIBUTING.md) for the lab format, browser checks, design references and reuse assessment. No project license has been selected.
