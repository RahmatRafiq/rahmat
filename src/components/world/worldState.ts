// Mutable singleton read by the render loop. Never React state.
export const worldState = {
  from: 0,
  to: 0,
  t: 0,
  pointerX: 0,
  pointerY: 0,
  paused: false,
  // 0..1 scroll burst, written by the particle field each frame.
  burst: 0,
  tops: [] as number[],
};

// Dev only: lets browser tests read the render loop's state.
if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
  ;(window as unknown as { __worldState?: typeof worldState }).__worldState = worldState
}
