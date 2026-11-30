/** Scroll speed (px/s) that gives a full burst. */
export const FULL_BURST_SPEED = 2500

/**
 * Next value of the scroll burst (0..1) from the scroll speed this frame.
 * Rises fast while scrolling, settles slowly once it stops, so the field
 * blows apart with the scroll and drifts back together after. Always 0 when
 * the field does not animate (reduced motion, static tier).
 */
export function nextBurst(prev: number, speed: number, animate: boolean): number {
  if (!animate) return 0
  const target = Math.min(1, Math.max(0, speed) / FULL_BURST_SPEED)
  const next = prev + (target - prev) * (target > prev ? 0.25 : 0.04)
  return next < 0.002 ? 0 : next
}
