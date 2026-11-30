/** Share of a section change spent blowing apart; the rest reforms. */
export const BURST_PEAK = 0.55

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/**
 * How far the field is blown apart (0..1) at a point in a section change,
 * where t is the morph progress from one section's shape to the next
 * (worldState.t). Tied to scroll position, not speed: the further you
 * scroll, the more the shape explodes, until it peaks and the pieces fly
 * together into the next shape. Scrolling back runs it in reverse. Always 0
 * when the field does not animate (reduced motion, static tier).
 */
export function burstAt(t: number, animate: boolean): number {
  if (!animate || !(t > 0) || t >= 1) return 0
  return t < BURST_PEAK ? smooth(t / BURST_PEAK) : 1 - smooth((t - BURST_PEAK) / (1 - BURST_PEAK))
}

/**
 * Burst from the raw scroll position: starts at the first pixel of scroll
 * into a section (not when the morph starts, 60% in) and peaks, then pulls
 * together exactly as the morph to the next section completes (when the
 * next section's top reaches the middle of the screen). Zero-alloc.
 */
export function burstFromScroll(scrollY: number, tops: readonly number[], viewportH: number, animate: boolean): number {
  const n = tops.length
  if (!animate || n < 2 || scrollY < tops[0]) return 0
  let i = 0
  for (let k = 1; k < n; k++) {
    if (tops[k] <= scrollY) i = k
    else break
  }
  if (i >= n - 1) return 0
  const span = tops[i + 1] - viewportH / 2 - tops[i]
  if (span <= 0) return 0
  return burstAt((scrollY - tops[i]) / span, true)
}
