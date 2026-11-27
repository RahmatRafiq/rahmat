export const SECTION_ORDER = [
  'hero',
  'experience',
  'projects',
  'skills',
  'architecture',
  'stats',
  'contact',
] as const

export type ShapeKind = (typeof SECTION_ORDER)[number]

const LIMIT = 1.2
const TAU = Math.PI * 2
const COLUMN_HEIGHTS = [0.4, 0.7, 0.55, 0.9, 0.6, 0.8, 0.5]

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v: number) => (v > LIMIT ? LIMIT : v < -LIMIT ? -LIMIT : v)

export function generateShape(
  kind: ShapeKind,
  count: number,
  seed: number,
  textPoints?: Float32Array,
): Float32Array {
  if (kind === 'hero' && (!textPoints || textPoints.length < 2)) {
    throw new Error('generateShape("hero") requires non-empty textPoints')
  }
  const out = new Float32Array(count * 3)
  const rnd = mulberry32(seed)
  const set = (i: number, x: number, y: number, z: number) => {
    out[i * 3] = clamp(x)
    out[i * 3 + 1] = clamp(y)
    out[i * 3 + 2] = clamp(z)
  }
  const j = (amp: number) => (rnd() - 0.5) * 2 * amp

  switch (kind) {
    case 'hero': {
      const n = textPoints!.length >> 1
      for (let i = 0; i < count; i++) {
        const k = Math.floor(rnd() * n)
        set(i, textPoints![k * 2] + j(0.005), textPoints![k * 2 + 1] + j(0.005), j(0.08))
      }
      break
    }
    case 'experience': {
      // double helix along x
      for (let i = 0; i < count; i++) {
        const t = rnd() * 2 - 1
        const strand = i & 1 ? Math.PI : 0
        const a = t * 3 * TAU * 0.5 + strand
        const r = 0.5 + j(0.04)
        set(i, t * 1.0, r * Math.cos(a), r * Math.sin(a))
      }
      break
    }
    case 'projects': {
      // 3 tilted concentric rings
      const radii = [0.45, 0.72, 0.98]
      const tilts = [0.5, -0.35, 0.9]
      for (let i = 0; i < count; i++) {
        const ring = i % 3
        const a = rnd() * TAU
        const r = radii[ring] + j(0.02)
        const x = r * Math.cos(a)
        const y0 = r * Math.sin(a)
        const c = Math.cos(tilts[ring])
        const s = Math.sin(tilts[ring])
        set(i, x, y0 * c + j(0.02), y0 * s + j(0.02))
      }
      break
    }
    case 'skills': {
      // fibonacci sphere with seeded noise
      const golden = Math.PI * (3 - Math.sqrt(5))
      const denom = Math.max(count - 1, 1)
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / denom) * 2
        const rad = Math.sqrt(Math.max(0, 1 - y * y))
        const th = golden * i
        const R = 0.9 + j(0.06)
        set(i, Math.cos(th) * rad * R, y * R, Math.sin(th) * rad * R)
      }
      break
    }
    case 'architecture': {
      // 4 stacked planes with grid jitter
      const cells = 14
      for (let i = 0; i < count; i++) {
        const plane = i & 3
        const gx = Math.floor(rnd() * (cells + 1)) / cells
        const gy = Math.floor(rnd() * (cells + 1)) / cells
        const z = -0.6 + plane * 0.4
        set(i, (gx * 2 - 1) * 0.95 + j(0.02), (gy * 2 - 1) * 0.7 + j(0.02), z + j(0.02))
      }
      break
    }
    case 'stats': {
      // 7 fixed-height columns
      const n = COLUMN_HEIGHTS.length
      for (let i = 0; i < count; i++) {
        const c = i % n
        const x = ((c + 0.5) / n) * 2 - 1
        const h = COLUMN_HEIGHTS[c] * 1.8
        set(i, x + j(0.06), -0.9 + rnd() * h, j(0.1))
      }
      break
    }
    case 'contact': {
      // 5 concentric rings in xy, z ripple
      for (let i = 0; i < count; i++) {
        const ring = i % 5
        const r = 0.2 + ring * 0.2 + j(0.015)
        const a = rnd() * TAU
        set(i, r * Math.cos(a), r * Math.sin(a), 0.2 * Math.sin(r * 10 + a * 2))
      }
      break
    }
  }
  return out
}
