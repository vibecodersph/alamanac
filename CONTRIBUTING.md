# Contributing to Alamanac

Alamanac helps Filipino college students, including UP students, learn science by handling it in 3D. It is not an official project of any university or agency it mentions, and none has endorsed it.

Keep the catalog limited to working, testable concepts. For a new topic, propose the learning objective, interaction, assumptions, references and one independently calculated check. A project license decision is pending.

## Set up

You need Git, Python 3, Node.js and a current browser. There are no packages to install.

```sh
git clone https://github.com/vibecodersph/alamanac.git
cd alamanac
python3 preview.py
```

Open <http://127.0.0.1:8765/>. In a second terminal, run the checks.

```sh
node test.cjs
node tools/generate-image.test.cjs
```

Each ends with a line that starts with `PASS`. The preview and both checks were run on macOS with Python 3.15 and Node.js 24 and 26. Windows and Linux are untested. On Windows, the Python command is usually `py`.

## Work on a branch, then open a pull request

Changes reach `main` only through a reviewed pull request. This is a team rule. GitHub did not enforce it on 23 December 2026, when `main` had no branch protection, so do not expect to be stopped.

1. **Start clean.** Run `git status` and leave alone any changes that are not yours. Update with `git switch main` and `git pull --ff-only`, then create a branch, for example `git switch -c dna-label-size`. If you cannot push to this repository, work from a fork.
2. **Make one change.** Keep each branch to one purpose. Agree on who edits which files before two people start.
3. **Review your own diff.** Read `git status --short` and all of `git diff`, and run `git diff --check`. Remove unrelated edits, generated files, personal details and keys. Every new scientific claim needs a source.
4. **Run the checks.** Run both commands above. Then open each affected lab at phone and desktop widths and use what you changed.
5. **Commit on purpose.** Add files by name instead of `git add .`, read `git diff --cached`, and say what changed and why.
6. **Open the pull request.** Run `git push -u origin dna-label-size`, then open a pull request against `main`. Fill in the template, including what you did not check.
7. **Wait for review.** Someone other than the author reviews it before merge. A science change needs a reviewer who knows the topic. Push fixes to the same branch.

## If you use a coding agent

You are responsible for what your agent submits. Have it read this file before it edits.

- Check `git status` first. Preserve uncommitted work. Never reset, stash, revert or overwrite changes the agent did not make.
- Work on a branch. When the change is ready, review the diff, run the checks, then open a pull request for a person to review. Commit, push and open it only when the person you work for has asked for that.
- Stop at the pull request. Never merge, push to `main`, force-push, deploy or change repository settings.
- Ask before adding a dependency, service, outside asset, license or paid request.
- Never print, paste or commit keys, private notes or personal details.
- Never change a formula, constant or label to match an image or to make a test pass.
- Report only checks that ran, with their results, and list what was not checked.

Git ignores `AGENTS.md` and `CLAUDE.md`. Use them for private notes to your own agent. They do not reach anyone else, so shared rules belong in this file.

## What the checks show

| Check | What it covers |
| --- | --- |
| `node test.cjs` | Formulas and constants against separate calculations, scene structure, quiz scoring, camera positions, part selection, drawing order, shadows and the preview’s file list. Stand-ins replace the browser’s Canvas and WebGL. |
| `node tools/generate-image.test.cjs` | The image tool against a fake network, and its separation from the app. |
| [Pull request workflow](.github/workflows/checks.yml) | Both tests plus syntax checks, on GitHub, with read-only access. It installs nothing and uses no secrets. |

A pass does not show that a lab looks right, works on a real phone or graphics card, suits a screen reader, recovers when the browser drops its WebGL context, or teaches correct science. People check those. Say in the pull request which ones you checked.

## Review the science

- Keep equations and constants in each lab’s `build` function and link their sources in the lab. Add a check to `test.cjs` that reaches the expected value another way.
- State assumptions and limits where students see them. If you change size, spacing, speed or color for clarity, say so.
- Images are illustrations. Never adjust a model to match one.
- Use Philippine examples where the science fits, and say what is approximate. The Diwata-2 preset, about 600 km and 97.9°, is a historical classroom example. It is not live tracking, and the spacecraft is not a faithful model. Citing UP, DOST or PhilSA does not mean they endorse the app.

## Handle assets and private information

- Get approval before adding an outside image, model, font, dataset or library. Record its title, link, credit line, terms and changes in the README.
- For common things such as fruit or landscapes, use a real photo with clear terms, such as CC0 or public domain, instead of a generated image.
- Generated images follow [the image tool guide](tools/README.md). They need a provenance record and a scientific review before they can appear in the app.
- Leave out personal information, student data, credentials, analytics and network calls. Quiz scores stay in the browser tab.
- Many students use phones and metered data. Load a large file only with the lab that needs it.

## Add a lab

1. Add a row to `catalog` in `app.js` with a unique hash ID, subject, title, description and search terms. For a new subject, add its filter icon. List any new file the browser loads in `PUBLIC` in `preview.py`, or the preview answers 404.
2. Call `registerLab(id, definition)` in the subject script. Use the crystal lab in `chemistry.js` as a compact example. Provide `intro`, `challenge`, `theory`, `assumptions`, linked `sources`, and at least three `questions` with zero-based answer indices and explanations. Treat these authored files as trusted code. Never render untrusted input as HTML.
3. Define `controls` with initial values and `view` with yaw, pitch in radians and optional zoom. The pure `build(values, fraction)` function returns shapes, keyed part descriptions and three label/value stats. Timed models also supply duration in seconds, playback rate on the definition, and optionally a live readout. Fraction runs from zero to one. An optional `start` names the part to select first.
4. Use world coordinates with positive y up and z toward the viewer. Spheres take a center and radius, ellipsoids three radii, rods two endpoints and a radius, faces a list of polygon points. Add `cone: true` to a rod that ends in a point. Use stable part IDs. Set `outline: false` on tiny details so a selected part stays readable. Spheres like that, up to 0.06 units, also use a lighter mesh, so an electron cloud can have thousands. The renderer test limits the triangles in a frame. Fit the initial scene within about 2.5 world units of the origin. At its widest settings, keep every shape within 4.2 units, or it loses its shadow. Add those settings to the renderer test, which checks this. For a floor, mark its face and lines with `ground: true`. They are drawn first and hide nothing, and the light then shines straight down. `groundPhoto` on the definition names a photo that covers it. Add background colors in `library.css` and check the catalog thumbnail and live model.
5. Add numerical or structural assertions to `test.cjs` and update its subject and count checks. Run `node test.cjs`. Inspect the browser at phone and desktop widths. Check filtering, direct links, drag, keyboard rotation, zoom, named and direct picking, isolation, limits, playback, quiz feedback, scoring and return navigation.

## Graphics

The shared viewer in `viewer.js` manages the orthographic camera, input, 2D labels and Canvas fallback. Every lab uses depth-tested WebGL2 when available. `orbit.js` draws the orbit lab with two NASA maps. `scene-gl.js` draws the others from spheres, ellipsoids, rods, cones and polygon faces. It adds cast shadows and darker creases, and finds the tapped part in a hidden buffer of part IDs. Both use the same camera and `build` results.

`scene-gl.js` also draws the catalog cards of its labs. They share one hidden surface, because browsers limit the WebGL contexts a page can hold. The orbit card is `orbit.webp`, a picture of the lab at 800 × 400. Retake it if the look of that lab changes.

Canvas shows while `orbit.js` loads and is meant to take over if WebGL2 fails, but that context-loss switch has not been tested against a real failure. Models are illustrative and use procedural geometry. Visible previews trigger subject loading. Static scenes redraw on interaction or resize. Animation stops on navigation, practice or a hidden tab.

[NASA/JPL Eyes](https://eyes.nasa.gov/apps/solar-system/#/mars), [RCSB's 1BNA viewer](https://www.rcsb.org/3d-view/1BNA) and [PhET Molecule Shapes](https://phet.colorado.edu/en/simulations/molecule-shapes) informed camera controls, part inspection and time navigation. The only outside images are the two NASA maps and four photos credited in the README. No outside code, model files or live data feeds are bundled.

## Choose tools and languages

These are options, not requirements. Use what you like for your own offline work. What you submit must run in the browser without an install, or be a reviewed asset.

| Option | Where it runs | Good for | Trade-offs |
| --- | --- | --- | --- |
| JavaScript with Canvas or WebGL2 | Browser | Every current lab. There is no build step, and tests can run the science without a browser. | We write and maintain the shaders and shapes ourselves. |
| [Three.js](https://threejs.org/) | Browser | Imported models, richer materials and lighting. | A dependency to ship, update and credit. It only draws, so formulas can stay in `build` with their tests. |
| C++ or Rust through [WebAssembly](https://webassembly.org/) | Browser | Heavy calculation, such as molecular dynamics with many particles. | It needs a compiler and a build step, is harder to debug, and must be tested against known results. It does not speed up drawing, which the browser and graphics card do. |
| [Blender](https://www.blender.org/about/license/) | Offline | Organic shapes, baked textures and reference renders. It exports portable glTF files. | The app has no model loader yet. Shapes made by hand must be measured against a source. What you make is yours, but scripts you publish that use Blender’s Python API need a GPL-compatible license. |
| Python | Offline | Checking formulas independently and preparing data. | It does not run in the app. Record results as fixed values in `test.cjs`. |
| Image generators | Offline | Concept art to discuss. | They can invent structure. Follow [the image tool guide](tools/README.md). |

**Recommended path.** Keep the no-build JavaScript app and its testable science. Use Python to check results another way. When a lab needs a shape that simple geometry cannot describe, model it in Blender, review it like any other asset, and propose Three.js to load it. Consider WebAssembly only after measuring a calculation that is too slow in JavaScript. On an Apple M3, every current scene takes under 1 ms to calculate, after up to about 25 ms the first time, so it would not help today. Each new runtime dependency needs approval first.

## Code we could reuse

| Repository | Reuse assessment |
| --- | --- |
| [Three.js](https://github.com/mrdoob/three.js) | Best candidate for complex meshes, depth testing, realistic materials and ray picking. [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE) requires preservation of the copyright and permission notice with copies or substantial portions. |
| [3Dmol.js](https://github.com/3dmol/3Dmol.js) | Useful for larger molecular structures. Its [license file](https://github.com/3dmol/3Dmol.js/blob/master/LICENSE) lists BSD-3-Clause terms with notice, disclaimer and non-endorsement conditions plus additional component notices. Review the chosen distribution before use. |
| [Mol*](https://github.com/molstar/molstar) | Suitable for experimental macromolecular structures. [MIT](https://github.com/molstar/molstar/blob/master/LICENSE) requires retaining the notice. Check separate rights for each dataset. |

These are candidates only. Get approval before adding any dependency or third-party asset. Their licenses do not determine this project's license.
