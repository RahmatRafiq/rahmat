# Particle Morph Redesign — Design

Date: 2026-11-27 · Owner: Rahmat Rafiq · Status: approved by user ("gas") 2026-11-27

## Intent

Rombak besar frontend portfolio (Next.js 16 / React 19 / Tailwind 4 / shadcn / next-intl)
menjadi pengalaman yang "keren" dan imersif, terinspirasi dari
https://portfolio-gos.vercel.app/ (Three.js, scroll-driven 3D, bloom, nuansa OS) —
**terinspirasi, bukan meniru**: tidak ada kamar 3D, tidak ada metafora "OS", tidak ada
palet/font/teks mereka.

User explicitly set aside the earlier "calm UI" direction (branch `redesign/calm-ui-v2`)
for this redesign. The one hard constraint they added: **manajemen memory harus baik,
tidak berat.**

## Goals

1. Satu dunia partikel 3D yang hidup di belakang seluruh halaman home dan **berubah bentuk
   (morph) sesuai section** yang sedang dibaca.
2. Terasa premium: bloom halus, partikel bereaksi ke kursor, transisi scroll yang mulus.
3. Ringan: memenuhi budget performa di bawah, terukur, di desktop dan HP menengah.
4. Konten tetap HTML (SEO, i18n en/id, a11y, halaman project `/[locale]/projects/[slug]`
   tetap jalan).

## Non-goals

- Model 3D GLTF, tekstur besar, audio, intro/loader yang memblokir konten.
- Mengubah data/isi (`src/data/projects.ts`, `src/messages/*.json`) selain copy baru yang
  dibutuhkan layout baru.
- Mengubah API (`/api/stats`), sitemap, OG image.

## Anti-goals (gagal walau "jalan")

- LCP/CLS memburuk dibanding sekarang karena canvas.
- HP panas/patah-patah, atau memory naik terus saat scroll bolak-balik (leak).
- Teks tidak terbaca di atas partikel.
- Terlihat seperti klon portfolio-gos.

## Approaches considered

| | Konsep | Trade-off |
|---|---|---|
| A | Living System — diorama server low-poly, kamera pindah antar "stasiun" | Paling personal, tapi paling banyak geometri/objek → paling berat & lama |
| **B (dipilih)** | **Particle Morph** — satu sistem partikel yang morph per section | Wow per effort tertinggi, tanpa aset, satu draw call, paling hemat memory |
| C | Commit City — kota prosedural dari data stats | Unik, tapi kaku untuk section lain |

B dipilih karena constraint memory user; A/C butuh lebih banyak geometri dan draw call.

Stack: **React Three Fiber + drei + @react-three/postprocessing**, Lenis (smooth scroll),
GSAP + ScrollTrigger (timeline) — dipilih Claude karena proyek sudah React/Next; vanilla
Three.js (seperti referensi) akan memisahkan dunia 3D dari komponen & i18n.

## Experience

Halaman home, urutan section tetap seperti sekarang:
Hero → Experience → Projects → Skills → Architecture → Stats → Contact.

Canvas `position: fixed` full-viewport di belakang konten (`-z-10`, `pointer-events: none`).
Setiap section punya **bentuk target**; progres scroll antar dua section = progres morph
antara dua bentuk.

| Section | Bentuk partikel (Claude's call, boleh diganti) |
|---|---|
| Hero | Kata "RAHMAT" (sampling dari teks di canvas 2D offscreen) dengan riak halus |
| Experience | Heliks/garis waktu memanjang |
| Projects | Cincin orbit bertingkat |
| Skills | Bola jaringan (fibonacci sphere) dengan noise |
| Architecture | Tumpukan lapisan (layer stack) seperti diagram sistem |
| Stats | Kolom/bar dekoratif dengan tinggi tetap (tidak bergantung `/api/stats`; Claude's call) |
| Contact | Gelombang sinyal memancar (ring pulse) |

Interaksi: kursor mendorong partikel di sekitarnya (repel di vertex shader via uniform
posisi kursor, tanpa raycast per partikel). Idle: drift noise lambat.

Cakupan redesign (dari user: "rombak besar-besaran frontendnya"): seluruh frontend —
semua section home, Navbar, Footer, drawer ProjectPanel, dan halaman
`/[locale]/projects/[slug]`. Halaman project tidak punya canvas; pakai backdrop CSS statis
dengan bahasa visual yang sama.

UI DOM: di-redesign total di atas canvas — tipografi besar, section bernomor, layout lebih
editorial; panel konten pakai surface semi-opak agar teks selalu terbaca (WCAG AA).
Palet: tetap token yang ada di `globals.css` (bg `#060311`, primary indigo) + satu aksen
baru untuk partikel; font label mono = Geist Mono (Claude's call; bukan JetBrains Mono).

Mobile: bentuk sama, jumlah partikel lebih sedikit, tanpa bloom.
`prefers-reduced-motion`: partikel statis per section (fade, tanpa morph/drift).
Tanpa WebGL / device sangat lemah: canvas tidak di-mount; gradient CSS statis.

## Memory & performance (hard requirements)

### Budgets (diukur, bukan diperkirakan)

| Metric | Desktop | HP menengah |
|---|---|---|
| Partikel | ≤ 60k | ≤ 15k |
| Draw calls | 1 (+ bloom pass) | 1 |
| GPU buffer partikel | ≤ ~3 MB | ≤ ~1 MB |
| JS heap setelah scroll penuh 3× bolak-balik | stabil (± 5 MB), ≤ 60 MB | ≤ 40 MB |
| FPS | 60 | ≥ 30 stabil |
| Chunk 3D lazy (three + R3F + postprocessing, gzip) | ≤ 300 KB, tidak di bundle awal | sama |
| Tambahan bundle awal (Lenis + GSAP/ScrollTrigger, gzip) | ≤ 45 KB | sama |
| LCP / CLS | tidak lebih buruk dari baseline saat ini | sama |

### Teknik

1. **Satu `THREE.Points`, satu `ShaderMaterial`** untuk seluruh halaman. Tidak ada mesh
   per section.
2. **Morph di GPU**: hanya dua atribut posisi aktif (`aFrom`, `aTo`) + uniform `uProgress`.
   Saat melewati batas section, buffer di-*rewrite* (`.set()` + `needsUpdate`) — tidak
   membuat `BufferAttribute`/`Float32Array` baru.
3. **Bentuk dihitung sekali**, di Web Worker, lalu ditransfer (`Transferable`) dan di-cache
   di satu `Float32Array` per bentuk (7 × N × 3 float). Desktop 60k ≈ 5 MB CPU total; di HP
   15k ≈ 1.3 MB. Main thread tidak hitung geometri.
4. **Nol alokasi per frame**: semua `Vector3`/`Color` di-reuse; uniform dimutasi, tidak
   dibuat ulang; tidak ada `setState` React di `useFrame`.
5. **Render hanya saat perlu**: pause saat tab hidden (`visibilitychange`), saat canvas
   tertutup (mis. drawer project terbuka penuh), dan di halaman non-home (canvas tidak
   di-mount di `/projects/[slug]`).
6. **Adaptive quality**: `dpr` clamp `[1, 1.5]`; drei `PerformanceMonitor` turunkan dpr →
   matikan bloom → kurangi partikel bila FPS drop. Bloom di resolusi setengah.
7. **Dispose eksplisit** saat unmount: geometry, material, render targets postprocessing,
   worker di-`terminate()`. Navigasi bolak-balik home ↔ project tidak boleh menaikkan heap.
8. **Lazy load**: modul 3D via `next/dynamic({ ssr:false })`, dimuat setelah idle
   (`requestIdleCallback`) pasca first paint. Hero HTML tampil instan; partikel fade-in.
9. **Bersih-bersih dependensi**: pilih satu dari `framer-motion` / `motion` (keduanya
   terpasang); hapus `liquid-glass` dan komponen dekoratif lama yang tergantikan.

### Bundle (Claude's call)

Lenis + GSAP ScrollTrigger boleh di bundle awal (mengatur scroll DOM). drei hanya di-import
per-modul (tree-shaken); kalau chunk 3D melewati budget, urutan pengorbanan: ganti
`PerformanceMonitor` drei dengan FPS sampler tulisan sendiri → ganti
`@react-three/postprocessing` dengan bloom pass tulisan sendiri. Budget tidak dilonggarkan
diam-diam; kalau tetap lewat, laporkan ke user.

### Verifikasi

Playwright (plugin sudah terpasang) + Chrome performance metrics: skrip yang scroll penuh
3× dan pindah home ↔ project 5×, catat `performance.memory`/heap snapshot, FPS,
`renderer.info.memory` (geometries/textures harus konstan). Lighthouse before/after untuk
LCP/CLS. Hasil dicatat di PR.

Claude's calls untuk metode:
- **HP menengah** = Playwright Chromium, viewport 390×844, DPR 3, CPU throttle 4× (CDP
  `Emulation.setCPUThrottlingRate`). Tier ditentukan saat runtime dari
  `navigator.hardwareConcurrency`, `deviceMemory`, lebar viewport, dan FPS sampler 2 detik
  pertama.
- **Heap** = CDP `Runtime.getHeapUsage` / `performance.memory` (Chromium) setelah
  `HeapProfiler.collectGarbage`; `renderer.info.memory` di-expose via `window.__world` di
  dev/`?debug` saja.
- **Baseline** = Lighthouse mobile pada `/en` di tip `redesign/calm-ui-v2` (build production,
  `next start`), median dari 3 run, diambil **sebelum** kode diubah. Lulus bila LCP ≤
  baseline + 10% dan CLS ≤ max(baseline + 0.02, 0.1).
- Skrip perf Playwright di-commit (`scripts/perf/*`, `@playwright/test` sebagai
  devDependency) agar bisa diulang.

## Decided by user

- Rombak besar, kejar "keren"; abaikan arah calm-UI.
- Memory ringan adalah syarat wajib.
- Konsep B Particle Morph (diusulkan Claude, disetujui user: "gas").
- Redesign mencakup seluruh frontend.

## Left to the builder

- Shader detail (noise, warna, ukuran partikel), easing, angka partikel final dalam budget.
- Layout DOM per section dan komponen UI baru, selama konten & i18n utuh.
- Struktur file (`src/components/world/*` disarankan).
- Branch kerja: `redesign/particle-world` (dibuat dari `redesign/calm-ui-v2`).
