# Contributing to Alamanac

Keep the catalog limited to working, testable concepts. For a new topic, propose the learning objective, interaction, assumptions, references and one independently calculated check. Coordinate file ownership before editing. Do not include personal information, generated caches, API credentials or third-party materials without clear reuse rights. A project license decision is pending.

## Add a lab

1. Add a row to `catalog` in `app.js` with a unique hash ID, subject, title, description and search terms. For a new subject, add its filter icon and lowercase subject script to the preview allowlist in `preview.py`.
2. Call `registerLab(id, definition)` in the subject script. Use the crystal lab in `chemistry.js` as a compact example. Provide `intro`, `challenge`, `theory`, `assumptions`, linked `sources`, and at least three `questions` with zero-based answer indices and explanations. Treat these authored files as trusted code. Never render untrusted input as HTML.
3. Define `controls` with initial values and `view` with yaw, pitch in radians and optional zoom. The pure `build(values, fraction)` function returns shapes, keyed part descriptions and three label/value stats. Timed models also supply duration in seconds, playback rate on the definition, and optionally a live readout. Fraction runs from zero to one.
4. Use world coordinates with positive y up and z toward the viewer. Spheres take a center and radius, ellipsoids three radii, rods two endpoints and a radius, faces a list of polygon points. Use stable part IDs. Fit the initial scene within about 2.5 world units of the origin. Add background colors in `library.css` and check the catalog thumbnail and live model.
5. Add numerical or structural assertions to `test.cjs` and update its subject and count checks. Run `node test.cjs`. Inspect the browser at phone and desktop widths. Check filtering, direct links, drag, keyboard rotation, zoom, named and direct picking, isolation, limits, playback, quiz feedback, scoring and return navigation.

## Graphics and reuse review

The viewer projects real 3D coordinates onto Canvas using an orthographic camera. Depth sorting by primitive center can show overlaps, especially with translucent shapes. Models are illustrative and use procedural geometry. Visible previews trigger subject loading. Static scenes redraw on interaction or resize. Animation stops on navigation, practice or a hidden tab.

[NASA/JPL Eyes](https://eyes.nasa.gov/apps/solar-system/#/mars), [RCSB's 1BNA viewer](https://www.rcsb.org/3d-view/1BNA) and [PhET Molecule Shapes](https://phet.colorado.edu/en/simulations/molecule-shapes) informed camera controls, part inspection and time navigation. No external artwork, code, model files or scientific data feeds are bundled.

| Repository | Reuse assessment |
| --- | --- |
| [Three.js](https://github.com/mrdoob/three.js) | Best candidate for complex meshes, depth testing, realistic materials and ray picking. [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE) requires preservation of the copyright and permission notice with copies or substantial portions. |
| [3Dmol.js](https://github.com/3dmol/3Dmol.js) | Useful for larger molecular structures. Its [license file](https://github.com/3dmol/3Dmol.js/blob/master/LICENSE) lists BSD-3-Clause terms with notice, disclaimer and non-endorsement conditions plus additional component notices. Review the chosen distribution before use. |
| [Mol*](https://github.com/molstar/molstar) | Suitable for experimental macromolecular structures. [MIT](https://github.com/molstar/molstar/blob/master/LICENSE) requires retaining the notice. Check separate rights for each dataset. |

These are candidates only. Get approval before adding any dependency or third-party asset. Their licenses do not determine this project's license.
