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

function sampleFromCanvas(canvas: Canvas2D, text: string, n: number): Float32Array {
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

function sampleTextDom(text: string, n: number): Float32Array {
  return sampleFromCanvas(document.createElement('canvas'), text, n)
}

export function buildShapes(req: BuildRequest): Promise<BuiltShapes> {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    return new Promise((resolve, reject) => {
      try {
        resolve(handleBuild(req, sampleTextDom))
      } catch (e) {
        reject(e)
      }
    })
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./shapes.worker.ts', import.meta.url), { type: 'module' })
    const done = () => worker.terminate()
    worker.onmessage = (e: MessageEvent<BuiltShapes | { error: string }>) => {
      done()
      const d = e.data as { error?: string }
      if (typeof d.error === 'string') reject(new Error(d.error))
      else resolve(e.data as BuiltShapes)
    }
    worker.onerror = (e) => {
      done()
      reject(new Error(e.message || 'shape worker failed'))
    }
    worker.onmessageerror = () => {
      done()
      reject(new Error('shape worker message error'))
    }
    worker.postMessage(req)
  })
}
