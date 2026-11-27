# Particle Morph Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the portfolio frontend with an editorial DOM layer over one fixed WebGL particle field that morphs per home section, within measured memory/perf budgets.

**Architecture:** Pure TS modules (shapes, tiers, scroll mapping) are unit-tested with Vitest. Shapes are built once in a Web Worker and transferred. One R3F `<Points>` with a `ShaderMaterial` morphs between two reused attributes (`aFrom`/`aTo`) driven by a mutable, non-React `worldState`. The world module is lazy-loaded after idle on the home route only. Playwright covers mounting, lifecycle, a11y and perf budgets.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, next-intl, framer-motion, three, @react-three/fiber, @react-three/postprocessing (+postprocessing), lenis, gsap (ScrollTrigger), Vitest, @playwright/test, @axe-core/playwright, lighthouse.

**Spec:** `docs/superpowers/specs/2026-11-27-particle-morph-redesign-design.md`

## Global Constraints

- Branch `redesign/particle-world`. Commit messages carry **no** AI attribution footer (commit hook rejects them).
- Particles: high ≤ 60 000, mid ≤ 15 000. Draw calls: 1 (+ bloom pass on high only). Bloom at `resolutionScale` 0.5.
- `dpr` clamped to `[1, 1.5]`.
- JS heap after 3 full scroll round-trips: stable ±5 MB; ≤ 60 MB desktop, ≤ 40 MB mid emulation.
- FPS: 60 desktop, ≥ 30 sustained in mid emulation.
- Lazy 3D chunk (three + R3F + postprocessing) ≤ 300 KB gzip, not in the initial bundle. Initial-bundle addition (Lenis + GSAP/ScrollTrigger) ≤ 45 KB gzip.
- Lighthouse mobile `/en`: LCP ≤ baseline + 10%; CLS ≤ max(baseline + 0.02, 0.1). Baseline = median of 3 runs on `fc08afd` before code changes.
- Mid emulation = Chromium 390×844, DPR 3, CPU throttle 4× via CDP `Emulation.setCPUThrottlingRate`.
- No per-frame allocations, no React `setState` inside `useFrame`.
- No canvas on `/[locale]/projects/[slug]`. No GLTF, no audio, no blocking intro.
- All copy through next-intl (`src/messages/en.json`, `id.json`); both locales must render.
- Text over particles meets WCAG AA contrast.
- Do not use drei (bundle budget); FPS-based downgrading is our own `FpsSampler`. If the 3D chunk still exceeds 300 KB, replace `@react-three/postprocessing` with a hand-written bloom pass; if still over, stop and report to the user — do not relax the budget.
- Visual identity must not copy portfolio-gos (no room, no "OS" windows, no JetBrains Mono, no their palette).

## Review Focus

1. **Window resize / phone rotation mid-page** → section offsets recomputed, morph stays aligned, no new GPU buffers (Task 3 test `recomputes on resize`, Task 5 e2e `resize keeps geometry count`).
2. **Navbar anchor jump across several sections** → field goes straight to the target shape, never shows a stale intermediate pair (Task 3 test `jump skips intermediate`, Task 4 test `swap on multi-section jump`).
3. **Locale switch en↔id and home↔project navigation repeated** → canvas unmounted/disposed off-home, heap does not climb (Task 5 e2e `no canvas on project page`, Task 9 memory spec).
4. **WebGL context lost** (mobile backgrounding, GPU reset) → falls back to the CSS gradient, no crash (Task 5 e2e `context lost falls back`).
5. **Project drawer open / tab hidden** → render loop paused, resumes on close/visible (Task 5 e2e `pauses when hidden or drawer open`).

---

### Task 0: Test infra + perf baseline

**Files:**
- Modify: `package.json` (devDeps `vitest`, `@playwright/test`, `@axe-core/playwright`, `lighthouse`; scripts `test`, `test:e2e`, `perf:baseline`, `perf`)
- Create: `vitest.config.ts`, `playwright.config.ts`, `scripts/perf/lighthouse.mjs`, `docs/perf/baseline.json`

**Interfaces:**
- Produces: `npm test` (Vitest, `src/**/*.test.ts`), `npm run test:e2e` (Playwright against `next build && next start -p 3100`, projects `desktop` 1440×900 and `mid` per Global Constraints), `node scripts/perf/lighthouse.mjs --out <file>` writing `{ lcp: number[], cls: number[], medianLcp, medianCls, initialJsGzipKB, commit }` (`initialJsGzipKB` = gzip size of JS chunks loaded by `/en`, read from the Lighthouse network requests).

- [ ] **Step 1:** Install devDeps and `npx playwright install chromium`.
- [ ] **Step 2:** Write `playwright.config.ts` with `webServer` on port 3100 and the two projects; `mid` project applies CPU throttle 4× in a shared fixture `tests/e2e/fixtures.ts` exporting `test` with auto-fixture `throttle`.
- [ ] **Step 3:** Write `scripts/perf/lighthouse.mjs`: runs lighthouse mobile preset 3× against `http://localhost:3100/en`, writes medians.
- [ ] **Step 4:** Run on the current, unmodified UI: `npm run build && npx next start -p 3100 & node scripts/perf/lighthouse.mjs --out docs/perf/baseline.json`. Expected: file with 3 LCP and 3 CLS values.
- [ ] **Step 5:** Commit `chore(perf): add vitest, playwright and lighthouse baseline`.

### Task 1: Shape generators

**Files:**
- Create: `src/components/world/shapes.ts`, `src/components/world/shapes.test.ts`

**Interfaces:**
- Produces:
  - `export const SECTION_ORDER = ['hero','experience','projects','skills','architecture','stats','contact'] as const`
  - `export type ShapeKind = typeof SECTION_ORDER[number]`
  - `export function generateShape(kind: ShapeKind, count: number, seed: number, textPoints?: Float32Array): Float32Array` — xyz interleaved, normalized space (|x|,|y|,|z| ≤ 1.2). `hero` requires `textPoints` (xy pairs in [-1,1]) and resamples them to `count`, adding small z jitter.
  - `export function mulberry32(seed: number): () => number`

- [ ] **Step 1: Write failing tests** in `shapes.test.ts`:
  - `for each kind: length === count*3 && every value finite && max |v| <= 1.2` (count 1000, seed 7; hero gets a 200-point synthetic `textPoints`)
  - `deterministic`: two calls with same seed are `toEqual`; different seeds differ.
  - `hero without textPoints throws`.
  - `count 0 returns empty Float32Array`.
- [ ] **Step 2:** `npm test -- shapes` → FAIL (module missing).
- [ ] **Step 3:** Implement per spec table: hero = resampled text; experience = helix along x; projects = 3 tilted concentric rings; skills = fibonacci sphere + seeded noise; architecture = 4 stacked planes with grid jitter; stats = 7 fixed-height columns (heights `[0.4,0.7,0.55,0.9,0.6,0.8,0.5]`); contact = 5 concentric rings in xy with z ripple.
- [ ] **Step 4:** `npm test -- shapes` → PASS.
- [ ] **Step 5:** Commit `feat(world): deterministic particle shape generators`.

### Task 2: Shape worker + text sampling

**Files:**
- Create: `src/components/world/shapes.worker.ts`, `src/components/world/buildShapes.ts`, `src/components/world/buildShapes.test.ts`

**Interfaces:**
- Consumes: `generateShape`, `SECTION_ORDER`, `ShapeKind` (Task 1).
- Produces:
  - `export type BuildRequest = { count: number; seed: number; text: string }`
  - `export function handleBuild(req: BuildRequest, sampleText: (text: string, n: number) => Float32Array): Record<ShapeKind, Float32Array>` (pure; used by worker)
  - `export function sampleTextOffscreen(text: string, n: number): Float32Array` (OffscreenCanvas 2D, bold 200px, alpha > 128 pixels, normalized to [-1,1], aspect preserved)
  - `export function buildShapes(req: BuildRequest): Promise<Record<ShapeKind, Float32Array>>` — spawns `new Worker(new URL('./shapes.worker.ts', import.meta.url))`, transfers buffers back, **terminates the worker** after the reply; rejects on worker error. Falls back to main-thread `handleBuild` if `Worker`/`OffscreenCanvas` unavailable.

- [ ] **Step 1: Failing tests:** `handleBuild returns all 7 kinds with length count*3`; `handleBuild passes text and count to sampleText exactly once`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; worker posts `postMessage(result, Object.values(result).map(a => a.buffer))`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(world): build shapes off main thread`.

### Task 3: Quality tiers, FPS sampler, scroll mapping

**Files:**
- Create: `src/components/world/quality.ts`, `quality.test.ts`, `src/components/world/scrollMap.ts`, `scrollMap.test.ts`, `src/components/world/worldState.ts`

**Interfaces:**
- Produces:
  - `export type Tier = 'high' | 'mid' | 'static' | 'off'`
  - `export const TIERS: Record<'high'|'mid'|'static', { particles: number; bloom: boolean; dprMax: number; animate: boolean }>` = high `{60000,true,1.5,true}`, mid `{15000,false,1.5,true}`, static `{15000,false,1,false}`
  - `export function detectTier(env: { webgl: boolean; reducedMotion: boolean; cores: number; memoryGB?: number; width: number }): Tier` — no webgl → `off`; reducedMotion → `static`; `cores >= 8 && (memoryGB ?? 8) >= 8 && width >= 1024` → `high`; `cores <= 2 || (memoryGB ?? 4) < 2` → `off`; else `mid`.
  - `export class FpsSampler { constructor(size = 120); push(dtMs: number): void; avg(): number }` — fixed ring buffer `Float32Array`, no allocation in `push`.
  - `export function nextTier(current: Tier, avgFps: number): Tier` — high & avg < 45 → mid; mid & avg < 28 → static; else unchanged.
  - `export function sectionProgress(scrollY: number, tops: number[], viewportH: number): { from: number; to: number; t: number }` — section index i is active while `scrollY + viewportH/2` is in `[tops[i], tops[i+1])`; `t` eases across the last 40% of the section; before first → `{0,0,0}`; after last → `{n-1,n-1,0}`.
  - `export const worldState = { from: 0, to: 0, t: 0, pointerX: 0, pointerY: 0, paused: false, tops: [] as number[] }` (mutable singleton, never React state)

- [ ] **Step 1: Failing tests:** tier matrix (each branch of `detectTier`); `FpsSampler avg of 60 pushes of 16.67 ≈ 60`; `nextTier` downgrade thresholds and no upgrade; `sectionProgress` cases: before first, inside section (t=0), in transition zone (0<t<1, to=from+1), after last, `jump skips intermediate` (scrollY in section 5 from section 0 → from=5), `recomputes on resize` (same scrollY, new tops → new indices), empty tops → `{0,0,0}`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(world): quality tiers, fps sampler and scroll mapping`.

### Task 4: Particle field renderer

**Files:**
- Create: `src/components/world/ParticleField.tsx`, `src/components/world/particles.glsl.ts`, `src/components/world/morphBuffers.ts`, `morphBuffers.test.ts`
- Modify: `package.json` (deps `three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`; devDep `@types/three`)

**Interfaces:**
- Consumes: `worldState`, `ShapeKind`, `SECTION_ORDER`, shape record from Task 2.
- Produces:
  - `export class MorphBuffers { constructor(from: Float32Array, to: Float32Array); sync(fromIdx: number, toIdx: number, shapes: Float32Array[]): boolean }` — copies into the existing arrays with `.set()` only when indices change; returns whether an upload is needed. Never reallocates.
  - `<ParticleField shapes={Float32Array[]} count={number} animate={boolean} />` — one `THREE.Points`; attributes `aFrom`, `aTo` (`Float32BufferAttribute`, `DynamicDrawUsage`), `aSeed`; uniforms `uProgress`, `uTime`, `uPointer` (vec2), `uPixelRatio`, `uColorA`, `uColorB`; additive blending, `depthWrite false`. `useFrame` reads `worldState`, calls `sync`, sets `needsUpdate` only when it returns true, mutates uniforms in place. Disposes geometry + material on unmount.
- [ ] **Step 1: Failing tests (`morphBuffers.test.ts`):** `sync copies target shapes`; `sync returns false when indices unchanged`; `swap on multi-section jump` (0,1 → 5,6 copies shapes 5 and 6); `array identity unchanged after many syncs`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `MorphBuffers`, then shaders (mix with smoothstep on `uProgress`, per-particle delay from `aSeed`, cursor repel radius 0.25 in clip space, size attenuated × `uPixelRatio`, `animate=false` → no drift/time) and `ParticleField`.
- [ ] **Step 4:** Run → PASS; `npx tsc --noEmit` clean.
- [ ] **Step 5:** Commit `feat(world): single-draw-call morphing particle field`.

### Task 5: World mount, lifecycle and smooth scroll

**Files:**
- Create: `src/components/world/WorldCanvas.tsx`, `src/components/world/World.tsx`, `src/components/SmoothScroll.tsx`, `tests/e2e/world.spec.ts`
- Modify: `src/app/[locale]/page.tsx` (render `<World />`), `src/app/[locale]/layout.tsx` (wrap in `<SmoothScroll>`), `package.json` (deps `lenis`, `gsap`)

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces:
  - `World` (client, default export): after `requestIdleCallback` (fallback `setTimeout 1200`) runs `detectTier`; `off` → renders nothing (CSS gradient in Task 6 stays visible); else `next/dynamic(() => import('./WorldCanvas'), { ssr:false })`.
  - `WorldCanvas({ tier })`: `<Canvas>` fixed `inset-0 -z-10 pointer-events-none`, `dpr={[1, TIERS[tier].dprMax]}`, `gl={{ antialias:false, powerPreference:'high-performance' }}`, `frameloop` switched to `'never'` while `worldState.paused`. Reads `[data-world-section]` elements for `worldState.tops` on mount, `ResizeObserver` on `document.body`, and fonts-ready. Pauses on `visibilitychange` hidden and when `document.body.dataset.drawer === 'open'`. `webglcontextlost` → unmount self and set tier `off`. Bloom (`EffectComposer` + `Bloom`, `resolutionScale 0.5`) only when tier high. `FpsSampler` fed in `useFrame`, `nextTier` checked every 2 s. In dev or with `?debug`, sets `window.__world = { info: () => renderer.info.memory, tier: () => tier }`; removed on unmount. On unmount: dispose composer render targets, `gl.dispose()`.
  - `SmoothScroll`: Lenis + ScrollTrigger `lenis.on('scroll', ScrollTrigger.update)`, writes `worldState` from `sectionProgress`; disabled (native scroll) under `prefers-reduced-motion`. Pointer move → `worldState.pointerX/Y` (normalized), passive listener.
- [ ] **Step 1: Failing e2e (`world.spec.ts`, use `?debug`):** `canvas mounts on /en after idle`; `no canvas on project page` (`/en/projects/<first slug from src/data/projects.ts>`); `geometry count constant after full scroll` (`__world.info().geometries` before === after); `resize keeps geometry count` (setViewportSize twice); `pauses when hidden or drawer open` (assert `worldState.paused` via `__world`; add `paused: () => worldState.paused` to the debug handle); `context lost falls back` (call `WEBGL_lose_context.loseContext()` → canvas removed, no page error); `reduced motion → tier static` (`page.emulateMedia({ reducedMotion: 'reduce' })`).
- [ ] **Step 2:** `npm run test:e2e -- world` → FAIL.
- [ ] **Step 3:** Implement. `ProjectPanel` sets/clears `document.body.dataset.drawer` on mount/unmount.
- [ ] **Step 4:** `npm run test:e2e -- world` → PASS on both projects.
- [ ] **Step 5:** Commit `feat(world): lazy-mount world canvas with lifecycle and smooth scroll`.

### Task 6: Design system, Navbar, Footer, dependency cleanup

**Files:**
- Modify: `src/app/globals.css`, `src/app/[locale]/layout.tsx` (add `Geist_Mono` from `next/font/google` as `--font-mono`), `src/components/Navbar.tsx`, `src/components/Footer.tsx`, `src/components/ui/timeline.tsx` (switch `motion/react` → `framer-motion`), `package.json` (remove `motion`)
- Delete: `src/components/ui/liquid-glass.tsx`
- Create: `tests/e2e/a11y.spec.ts`

**Interfaces:**
- Produces tokens used by Tasks 7–8: `--color-particle-a`, `--color-particle-b` (read by `WorldCanvas` via `getComputedStyle` into `uColorA/B`), `--color-surface` (semi-opaque panel behind text), `--font-mono`, utility classes `.section-index` (mono "(01)" label), `.panel` (surface + border + backdrop), `.world-fallback` (static CSS radial gradient on `body`, visible when no canvas).
- Keep existing palette tokens (`#060311` background, `#6366f1` primary); add one particle accent of Claude's choosing that passes AA when used for text on `--color-background`.
- [ ] **Step 1: Failing e2e (`a11y.spec.ts`):** axe on `/en` and `/id` with `color-contrast` rule → 0 violations; `navbar links reach every section anchor` (click each nav item → target `[data-world-section]` in viewport).
- [ ] **Step 2:** Run → FAIL (sections lack `data-world-section` until Task 7; this test stays red until then — acceptable, note in commit).
- [ ] **Step 3:** Implement tokens, Navbar (no liquid-glass; CSS frosted bar; mono numbered links; locale switch kept), Footer.
- [ ] **Step 4:** `npm run lint && npx tsc --noEmit && npm run build` → success; `grep -r "liquid-glass\|motion/react" src` → no matches.
- [ ] **Step 5:** Commit `style(ui): new design tokens, navbar and footer; drop liquid-glass and motion`.

### Task 7: Home sections A — Hero, Experience, Projects (+ drawer)

**Files:**
- Modify: `src/components/sections/Hero.tsx`, `Experience.tsx`, `Projects.tsx`, `src/components/projects/ProjectPanel.tsx`, `src/app/[locale]/page.tsx` (skeleton `min-h` values match new real heights), `src/messages/en.json`, `id.json` (only new keys)

**Interfaces:**
- Consumes: Task 6 utilities. Each section root gets `data-world-section="<ShapeKind>"` and `id` unchanged (`about`, `experience`, `projects`).
- [ ] **Step 1: Failing e2e (`tests/e2e/sections.spec.ts`):** `sections in SECTION_ORDER` (the `data-world-section` values on `/en` equal `SECTION_ORDER`; stays red until Task 8 adds the last four); `hero h1 visible before canvas` (h1 visible while canvas count 0); `drawer opens and closes` (click first project → dialog visible, Esc → hidden, `body.dataset.drawer` cleared).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Redesign: Hero — big editorial name + role, mono "(00)" index, CTA, profile image kept as LCP (`priority`), remove blur blobs and `InfiniteMovingCards` if it no longer fits; Experience and Projects in `.panel` layouts; drawer restyled.
- [ ] **Step 4:** Run the drawer and hero tests → PASS; `npm run build` OK.
- [ ] **Step 5:** Commit `feat(ui): redesign hero, experience and projects`.

### Task 8: Home sections B + project page

**Files:**
- Modify: `src/components/sections/Skills.tsx`, `Architecture.tsx` (+ `architecture/visuals/*` restyle only), `Stats.tsx`, `Contact.tsx`, `src/app/[locale]/projects/[slug]/page.tsx`, `src/components/projects/ProjectDetail.tsx`, messages (new keys only)

**Interfaces:**
- Consumes: Task 6 utilities; `data-world-section` = `skills`, `architecture`, `stats`, `contact`.
- Project page uses `.world-fallback` backdrop, no `<World />`.
- [ ] **Step 1:** Run `sections.spec.ts` and `a11y.spec.ts` → still FAIL on order/contrast.
- [ ] **Step 2:** Redesign the four sections and the project page.
- [ ] **Step 3:** `npm run test:e2e -- sections a11y` → PASS on `/en` and `/id`.
- [ ] **Step 4:** Commit `feat(ui): redesign skills, architecture, stats, contact and project page`.

### Task 9: Perf budget verification

**Files:**
- Create: `tests/e2e/perf.spec.ts`, `scripts/perf/bundle-size.mjs`, `docs/perf/results.md`

**Interfaces:**
- Consumes: `__world` debug handle (Task 5), `docs/perf/baseline.json` (Task 0).
- [ ] **Step 1: Write `perf.spec.ts`:** via CDP — `HeapProfiler.collectGarbage` then `Runtime.getHeapUsage`; scroll top→bottom→top 3× (Lenis-friendly `mouse.wheel` steps), GC, re-measure: `|after - before| <= 5 MB` and `after <= 60 MB` (desktop) / `<= 40 MB` (mid); then home ↔ project 5× and assert heap within ±5 MB of the post-scroll value; `__world.info()` geometries and textures equal before/after; FPS from a 3 s `requestAnimationFrame` sample during scrolling ≥ 55 desktop, ≥ 30 mid.
- [ ] **Step 2: Write `bundle-size.mjs`:** after `next build`, gzip-size every `.next/static/chunks/*.js`; identify the 3D chunk(s) by containing `WebGLRenderer`; assert ≤ 300 KB; compare initial-route JS of `/[locale]` against the baseline commit's build (`initialJsGzipKB` from `docs/perf/baseline.json`) and assert increase ≤ 45 KB.
- [ ] **Step 3:** Run `npm run build && node scripts/perf/bundle-size.mjs && npm run test:e2e -- perf && node scripts/perf/lighthouse.mjs --out docs/perf/after.json`. Expected: all assertions pass; LCP/CLS within the Global Constraints thresholds.
- [ ] **Step 4:** Write `docs/perf/results.md` with the measured numbers vs budgets (fill from actual output; any miss reported honestly, not hidden).
- [ ] **Step 5:** Commit `test(perf): verify memory, fps, bundle and lighthouse budgets`.
