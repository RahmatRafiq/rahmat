// Mutable singleton read by the render loop. Never React state.
export const worldState = {
  from: 0,
  to: 0,
  t: 0,
  pointerX: 0,
  pointerY: 0,
  paused: false,
  tops: [] as number[],
};
