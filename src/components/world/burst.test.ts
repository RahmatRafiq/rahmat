import { describe, expect, it } from 'vitest'
import { BURST_PEAK, burstAt, burstFromScroll } from './burst'

describe('burstAt', () => {
  it('is whole (0) when a section shape is settled', () => {
    expect(burstAt(0, true)).toBe(0)
    expect(burstAt(1, true)).toBe(0)
  })

  it('grows steadily the further you scroll, up to a full burst', () => {
    let prev = -1
    for (let t = 0.05; t <= BURST_PEAK; t += 0.05) {
      const b = burstAt(t, true)
      expect(b).toBeGreaterThan(prev)
      prev = b
    }
    expect(burstAt(BURST_PEAK, true)).toBeCloseTo(1, 5)
  })

  it('then pulls back together into the next shape', () => {
    let prev = 2
    for (let t = BURST_PEAK + 0.05; t < 1; t += 0.05) {
      const b = burstAt(t, true)
      expect(b).toBeLessThan(prev)
      prev = b
    }
  })

  it('is the same at the same scroll position, so scrolling back reverses it', () => {
    expect(burstAt(0.3, true)).toBe(burstAt(0.3, true))
  })

  it('is always 0 when the field does not animate', () => {
    expect(burstAt(0.5, false)).toBe(0)
  })
})

describe('burstFromScroll', () => {
  const tops = [0, 2000, 4000]
  const vh = 800

  it('starts right at the first scroll, not halfway', () => {
    expect(burstFromScroll(0, tops, vh, true)).toBe(0)
    expect(burstFromScroll(40, tops, vh, true)).toBeGreaterThan(0)
  })

  it('is fully blown apart midway and whole again when the next shape lands', () => {
    expect(burstFromScroll(BURST_PEAK * 1600, tops, vh, true)).toBeCloseTo(1, 5)
    expect(burstFromScroll(1600, tops, vh, true)).toBe(0)
    expect(burstFromScroll(1900, tops, vh, true)).toBe(0)
  })

  it('stays put while you stop scrolling (pure function of position)', () => {
    expect(burstFromScroll(700, tops, vh, true)).toBe(burstFromScroll(700, tops, vh, true))
  })

  it('restarts in the next section and is 0 in the last one', () => {
    expect(burstFromScroll(2100, tops, vh, true)).toBeGreaterThan(0)
    expect(burstFromScroll(4500, tops, vh, true)).toBe(0)
  })

  it('is 0 without animation', () => {
    expect(burstFromScroll(700, tops, vh, false)).toBe(0)
  })
})
