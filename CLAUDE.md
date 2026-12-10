# case-zero

Personal developer portfolio: a scroll-driven 3D site themed after Inception and Control. A brutalist concrete hall; the camera travels down it as the page scrolls (projects, skill doors with mirrors, a dead end, a shaft of experience landings, a lower hall, contact).

Stack: Vite, React 19, three.js via @react-three/fiber + drei + postprocessing, GSAP, Lenis (smooth scroll). Plain JS/JSX, no TypeScript, no tests, no lint script.

## Commands

- `npm install`
- `npm run dev` : dev server
- `npm run build` : production build into `dist/` (the only automated check; run it after every change)
- `npm run preview` : serve the built site
- Dev only: open the site with `?stats` in the URL for an fps panel; `__gpu()` in the console prints renderer.info (draw calls, triangles, geometries, textures).

## Structure

- `src/App.jsx` : wires everything; Enter gate, case study selection, scroll length (`TOTAL * 9.4vh`).
- `src/lib/path.js` : the journey geometry and scroll-to-camera mapping (see below).
- `src/lib/scroll.js` : Lenis setup, shared `scroll.progress` (0..1), `goTo`, `glideTo`, `stopScroll/startScroll`.
- `src/lib/quality.js` : `tier` ('high' or 'low'), decided once at startup (few cores, low memory, touch device or reduced motion = low). 'high' is the full design; 'low' only lowers dpr, MSAA and the mirror render target size. Do not remove effects from 'high'.
- `src/lib/light.js` : shared mutable state (`lightState`, `boot`, `fx`, `fall`, `view`) and the power-on/flicker helpers.
- `src/audio.js` : Web Audio sound engine; `src/components/Sound.jsx`, `SoundToggle.jsx` drive it.
- `src/components/` :
  - 3D: `Experience` (Canvas, camera rig, lights, effects), `Hall`, `Concrete`, `Projects`, `Gates` (skill doors and mirrors), `Shaft` (experience shaft and lower hall)
  - DOM overlays: `Enter` (loading screen), `Nav`, `Hero`, `ProjectIndex`, `SkillsPanel`, `ExperiencePanel`, `Contact`, `CaseStudy`
- `src/data/` : all content (`profile.js`, `projects.js`, `skills.js`, `experience.js`).
- `src/index.css` : all styling, one file, organised by "Step" comment headers.
- `public/` : `textures/` (concrete), `projects/` (project images, WebP, max 1600 px wide), `sounds/` (mp3), `resume.pdf`. Original full-size PNGs live in `_originals/` (git-ignored).

## How the scroll path works (src/lib/path.js)

- Everything is computed from the data files: `projects.length`, `skillGroups.length` and `timeline.length` set the hall length, door positions and landing depths. Adding or removing an entry moves everything after it automatically.
- Layout constants are in world units along -z: projects at `projectZ(i)`, skill doors at `gateZ(k)` (shifted by `S`), then the dead end at `ZSTOP` (shifted by `S2`), the shaft going down in y, and the lower hall.
- "Holds" are stops where the camera stays still while the user keeps scrolling (one per door, one at the dead end, one per landing). `TOTAL` is the travel plus all hold lengths.
- `distAt(p)` turns scroll progress `p` (0..1) into distance travelled, with holds built in. `pathAt(p)` turns that into `{ z, depth, pitch, dd }` for the camera. `pAt(z)` / `pAtDepth(depth)` go the other way (used by Nav and by opening a case study). `rollAt(z)` gives the 90 degree world roll around the doors.
- Do not change the constants or formulas casually: many components share them.

## Where content lives

All text, links, projects, skills and experience are in `src/data/`. Components only read from there. The Web3Forms key and social links are in `src/data/profile.js`.

## Rules for future work

1. Never change content in `src/data/` (it is hand-edited by the owner). Do not overwrite or reformat those files.
2. Keep the visual design as it is unless asked.
3. Prefer small, targeted edits over rewrites or refactors.
4. Run `npm run build` after changes and report any errors or warnings.

## Mobile / interface rules

- Desktop (mouse, wider than 900px) must stay pixel-identical: put mobile changes behind `max-width` / `(pointer: coarse)` queries, and wrap every `:hover` rule in `@media (hover: hover)` (keep `:focus-visible` unconditional).
- Fixed UI uses `dvh` (with a `vh` fallback line first) and the `--safe-*` variables (`env(safe-area-inset-*)`). The scroll length uses `svh` via the `--scroll-len` variable set in `App.jsx`.
- Below 700px the section links are replaced by the menu in `Nav.jsx`. Touch targets are at least 44px.

