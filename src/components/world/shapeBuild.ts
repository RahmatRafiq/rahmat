// Pure shape-building code shared by the worker and the main-thread fallback.
// Must NOT reference Worker: the worker imports this module, and a worker
// graph containing its own entry makes Turbopack recurse at build time.
import { SECTION_ORDER, generateShape, mulberry32, type ShapeKind } from './shapes'

export type BuildRequest = { count: number; seed: number; text: string }
export type BuiltShapes = Record<ShapeKind, Float32Array>

export function handleBuild(
  req: BuildRequest,
  sampleText: (text: string, n: number) => Float32Array,
): BuiltShapes {
  const textPoints = sampleText(req.text, req.count)
  if (textPoints.length < 2) {
    throw new Error('Text sampling found no opaque pixels; cannot build hero shape')
  }
  const out = {} as BuiltShapes
  for (const kind of SECTION_ORDER) {
    out[kind] = generateShape(kind, req.count, req.seed, textPoints)
  }
  return out
}

type Canvas2D = {
  width: number
  height: number
  getContext(id: '2d', o?: object): unknown
}

export function sampleFromCanvas(canvas: Canvas2D, text: string, n: number): Float32Array {
  const fontSize = 200
  const font = `700 ${fontSize}px sans-serif`
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  ctx.font = font
  const w = Math.max(1, Math.ceil(ctx.measureText(text).width) + 40)
  const h = Math.ceil(fontSize * 1.4)
  canvas.width = w
  canvas.height = h
  ctx.font = font
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.fillText(text, w / 2, h / 2)
  const data = ctx.getImageData(0, 0, w, h).data
  canvas.width = 0
  canvas.height = 0

  const idx: number[] = []
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) idx.push((i - 3) >> 2)
  if (idx.length === 0) return new Float32Array(0)

  const scale = 2 / Math.max(w, h)
  const rnd = mulberry32(0x5eed)
  const out = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const p = idx[Math.floor(rnd() * idx.length)]
    out[i * 2] = ((p % w) - w / 2 + rnd() - 0.5) * scale
    out[i * 2 + 1] = -((Math.floor(p / w) - h / 2) + rnd() - 0.5) * scale
  }
  return out
}

export function sampleTextOffscreen(text: string, n: number): Float32Array {
  return sampleFromCanvas(new OffscreenCanvas(1, 1) as unknown as Canvas2D, text, n)
}
