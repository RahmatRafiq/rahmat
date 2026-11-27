import { handleBuild, sampleFromCanvas, type BuildRequest, type BuiltShapes } from './shapeBuild'

export { handleBuild, sampleTextOffscreen, type BuildRequest, type BuiltShapes } from './shapeBuild'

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
