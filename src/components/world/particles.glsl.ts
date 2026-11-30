// Shaders for the morphing particle field. One THREE.Points, one draw call.

export const particlesVertex = /* glsl */ `
uniform float uProgress;
uniform float uTime;
uniform vec2 uPointer;
uniform float uRepel;
uniform float uPixelRatio;
// 0..1, how fast the page is scrolling (smoothed): blows the shape apart.
uniform float uBurst;

attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aSeed;

varying float vMix;
varying float vSeed;

const float REPEL_RADIUS = 0.25;
const float REPEL_STRENGTH = 0.12;
const float DELAY_SPREAD = 0.35;
const float BASE_SIZE = 2.2;
const float BURST_DISTANCE = 0.9;

void main() {
  // Per-particle delay: each particle morphs inside its own window of
  // [delay, delay + (1 - DELAY_SPREAD)] so the field ripples rather than snaps.
  float delay = aSeed * DELAY_SPREAD;
  float p = smoothstep(delay, delay + (1.0 - DELAY_SPREAD), uProgress);
  vec3 pos = mix(aFrom, aTo, p);

  // Idle drift. uTime is held at 0 when animate=false, so this is a no-op then.
  float ph = aSeed * 6.2831853;
  pos += vec3(sin(uTime * 0.6 + ph), cos(uTime * 0.5 + ph * 1.3), sin(uTime * 0.4 + ph * 0.7)) * 0.012;

  // Scroll burst: every particle flies outward from the centre, each at its
  // own speed and with a little sideways scatter, then settles back as the
  // scroll slows. uBurst is 0 at rest and under reduced motion.
  if (uBurst > 0.001) {
    vec3 scatter = vec3(sin(ph * 3.1), cos(ph * 2.3), sin(ph * 1.7));
    vec3 dir = normalize(pos + scatter * 0.35 + vec3(0.0001));
    float reach = uBurst * uBurst * BURST_DISTANCE * (0.35 + aSeed * 1.3);
    pos += dir * reach;
  }

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  vec4 clip = projectionMatrix * mvPosition;

  // Cursor repel in clip space (NDC distance scaled back by w).
  vec2 ndc = clip.xy / clip.w;
  vec2 d = ndc - uPointer;
  float dist = length(d);
  if (uRepel > 0.0 && dist < REPEL_RADIUS && dist > 0.0001) {
    float force = (1.0 - dist / REPEL_RADIUS);
    ndc += normalize(d) * force * force * REPEL_STRENGTH * uRepel;
    clip.xy = ndc * clip.w;
  }

  gl_Position = clip;
  gl_PointSize = BASE_SIZE * uPixelRatio * (1.0 + aSeed * 0.6) * (1.0 + uBurst * 0.5) * (3.0 / -mvPosition.z);

  vMix = p;
  vSeed = aSeed;
}
`

export const particlesFragment = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uDim;

varying float vMix;
varying float vSeed;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;
  float alpha = 1.0 - smoothstep(0.0, 0.25, r2);
  vec3 color = mix(uColorA, uColorB, clamp(vSeed * 0.7 + vMix * 0.3, 0.0, 1.0));
  gl_FragColor = vec4(color * uDim, alpha * 0.85 * uDim);
  // Uniform colors are linear (ColorManagement); encode to the current output
  // target: sRGB for the canvas, linear (no-op) for a postprocessing target.
  #include <colorspace_fragment>
}
`
