import { describe, expect, it, vi } from 'vitest'
import { handleBuild } from './buildShapes'
import { SECTION_ORDER } from './shapes'

const sampler = (_t: string, n: number) => {
  const a = new Float32Array(n * 2)
  for (let i = 0; i < a.length; i++) a[i] = ((i * 7) % 20) / 10 - 1
  return a
}

describe('handleBuild', () => {
  it('returns all 7 kinds with length count*3', () => {
    const r = handleBuild({ count: 100, seed: 1, text: 'Hi' }, sampler)
    expect(Object.keys(r).sort()).toEqual([...SECTION_ORDER].sort())
    for (const k of SECTION_ORDER) expect(r[k].length).toBe(300)
  })
  it('passes text and count to sampleText exactly once', () => {
    const s = vi.fn(sampler)
    handleBuild({ count: 50, seed: 1, text: 'Rahmat' }, s)
    expect(s).toHaveBeenCalledTimes(1)
    expect(s).toHaveBeenCalledWith('Rahmat', 50)
  })
  it('throws when the sampler finds no pixels', () => {
    expect(() =>
      handleBuild({ count: 10, seed: 1, text: ' ' }, () => new Float32Array(0)),
    ).toThrow(/no opaque pixels/)
  })
})
