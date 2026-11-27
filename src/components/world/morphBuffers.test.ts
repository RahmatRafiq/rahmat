import { describe, expect, it } from 'vitest'
import { MorphBuffers } from './morphBuffers'

const COUNT = 4

function makeShapes(n: number): Float32Array[] {
  const out: Float32Array[] = []
  for (let s = 0; s < n; s++) {
    const a = new Float32Array(COUNT * 3)
    for (let i = 0; i < a.length; i++) a[i] = s * 100 + i
    out.push(a)
  }
  return out
}

describe('MorphBuffers', () => {
  it('sync copies target shapes', () => {
    const shapes = makeShapes(7)
    const from = new Float32Array(COUNT * 3)
    const to = new Float32Array(COUNT * 3)
    const mb = new MorphBuffers(from, to)
    expect(mb.sync(2, 3, shapes)).toBe(true)
    expect(Array.from(from)).toEqual(Array.from(shapes[2]))
    expect(Array.from(to)).toEqual(Array.from(shapes[3]))
  })

  it('sync returns false when indices unchanged', () => {
    const shapes = makeShapes(7)
    const mb = new MorphBuffers(new Float32Array(COUNT * 3), new Float32Array(COUNT * 3))
    expect(mb.sync(1, 2, shapes)).toBe(true)
    expect(mb.sync(1, 2, shapes)).toBe(false)
    expect(mb.sync(1, 2, shapes)).toBe(false)
  })

  it('swap on multi-section jump', () => {
    const shapes = makeShapes(7)
    const from = new Float32Array(COUNT * 3)
    const to = new Float32Array(COUNT * 3)
    const mb = new MorphBuffers(from, to)
    mb.sync(0, 1, shapes)
    expect(mb.sync(5, 6, shapes)).toBe(true)
    expect(Array.from(from)).toEqual(Array.from(shapes[5]))
    expect(Array.from(to)).toEqual(Array.from(shapes[6]))
  })

  it('clamps out-of-range indices', () => {
    const shapes = makeShapes(7)
    const from = new Float32Array(COUNT * 3)
    const to = new Float32Array(COUNT * 3)
    const mb = new MorphBuffers(from, to)
    mb.sync(-3, 99, shapes)
    expect(Array.from(from)).toEqual(Array.from(shapes[0]))
    expect(Array.from(to)).toEqual(Array.from(shapes[6]))
    // (0, 6) is the clamped pair already loaded → no upload
    expect(mb.sync(0, 6, shapes)).toBe(false)
    expect(mb.sync(-1, 7, shapes)).toBe(false)
  })

  it('array identity unchanged after many syncs', () => {
    const shapes = makeShapes(7)
    const from = new Float32Array(COUNT * 3)
    const to = new Float32Array(COUNT * 3)
    const fromBuf = from.buffer
    const toBuf = to.buffer
    const mb = new MorphBuffers(from, to)
    for (let i = 0; i < 200; i++) mb.sync(i % 7, (i * 3) % 7, shapes)
    expect(mb.from).toBe(from)
    expect(mb.to).toBe(to)
    expect(from.buffer).toBe(fromBuf)
    expect(to.buffer).toBe(toBuf)
    expect(from.length).toBe(COUNT * 3)
    expect(to.length).toBe(COUNT * 3)
  })
})
