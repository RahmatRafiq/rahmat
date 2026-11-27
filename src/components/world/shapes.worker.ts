import { handleBuild, sampleTextOffscreen, type BuildRequest } from './buildShapes'

const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<BuildRequest>) => void) | null
  postMessage: (msg: unknown, transfer?: Transferable[]) => void
}

ctx.onmessage = (e) => {
  try {
    const result = handleBuild(e.data, sampleTextOffscreen)
    ctx.postMessage(
      result,
      Object.values(result).map((a) => a.buffer),
    )
  } catch (err) {
    ctx.postMessage({ error: err instanceof Error ? err.message : String(err) })
  }
}
