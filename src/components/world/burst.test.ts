import { describe, expect, it } from 'vitest'
import { FULL_BURST_SPEED, nextBurst } from './burst'

describe('nextBurst', () => {
  it('stays at 0 at rest', () => {
    expect(nextBurst(0, 0, true)).toBe(0)
  })

  it('builds up while scrolling fast and caps at 1', () => {
    let b = 0
    for (let i = 0; i < 30; i++) b = nextBurst(b, FULL_BURST_SPEED * 3, true)
    expect(b).toBeGreaterThan(0.99)
    expect(b).toBeLessThanOrEqual(1)
  })

  it('is stronger for faster scrolling', () => {
    let slow = 0
    let fast = 0
    for (let i = 0; i < 30; i++) {
      slow = nextBurst(slow, FULL_BURST_SPEED * 0.25, true)
      fast = nextBurst(fast, FULL_BURST_SPEED, true)
    }
    expect(fast).toBeGreaterThan(slow * 2)
  })

  it('settles back to 0 after the scroll stops, slower than it rose', () => {
    let b = 1
    let frames = 0
    while (b > 0 && frames < 1000) {
      b = nextBurst(b, 0, true)
      frames++
    }
    expect(b).toBe(0)
    expect(frames).toBeGreaterThan(30) // about a second or more at 60 fps
  })

  it('is always 0 when the field does not animate', () => {
    expect(nextBurst(0.8, FULL_BURST_SPEED, false)).toBe(0)
  })
})
