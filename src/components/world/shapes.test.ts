import { describe, expect, it } from 'vitest'
import { SECTION_ORDER, generateShape, mulberry32 } from './shapes'

const text = (() => {
  const t = new Float32Array(400)
  for (let i = 0; i < 200; i++) {
    t[i * 2] = Math.sin(i) * 0.9
    t[i * 2 + 1] = Math.cos(i * 1.3) * 0.5
  }
  return t
})()

describe('generateShape', () => {
  for (const kind of SECTION_ORDER) {
    it(`${kind}: length, finite, bounded`, () => {
      const out = generateShape(kind, 1000, 7, kind === 'hero' ? text : undefined)
      expect(out).toBeInstanceOf(Float32Array)
      expect(out.length).toBe(3000)
      let max = 0
      for (const v of out) {
        expect(Number.isFinite(v)).toBe(true)
        max = Math.max(max, Math.abs(v))
      }
      expect(max).toBeLessThanOrEqual(1.2)
    })
    it(`${kind}: deterministic per seed`, () => {
      const t = kind === 'hero' ? text : undefined
      expect(generateShape(kind, 500, 3, t)).toEqual(generateShape(kind, 500, 3, t))
      expect(generateShape(kind, 500, 3, t)).not.toEqual(generateShape(kind, 500, 4, t))
    })
    it(`${kind}: count 0 is empty`, () => {
      const out = generateShape(kind, 0, 1, kind === 'hero' ? text : undefined)
      expect(out.length).toBe(0)
    })
  }
  it('hero without textPoints throws', () => {
    expect(() => generateShape('hero', 100, 1)).toThrow()
  })
})

describe('mulberry32', () => {
  it('returns values in [0,1)', () => {
    const r = mulberry32(1)
    for (let i = 0; i < 100; i++) {
      const v = r()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})
