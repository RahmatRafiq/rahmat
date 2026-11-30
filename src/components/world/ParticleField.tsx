'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MorphBuffers } from './morphBuffers'
import { particlesFragment, particlesVertex } from './particles.glsl'
import { mulberry32 } from './shapes'
import { worldState } from './worldState'
import { nextBurst } from './burst'
import { palette } from '../../config/theme'

const SEED_SALT = 0x5eed

/**
 * Where the field sits for each section (SECTION_ORDER index): x/y offset in
 * world units, uniform scale, and brightness. Hero is the centrepiece; later
 * sections move the field right (desktop) or dim it behind content (mobile)
 * so text stays readable. Flat arrays: read per frame without allocating.
 */
//                  hero   exp    proj   skills arch   stats  contact
const WIDE_X = [0.0, 0.95, 0.0, 0.95, 0.95, 0.95, 1.05]
const WIDE_Y = [0.32, -0.55, 0.0, 0.0, 0.0, 0.0, 0.1]
const WIDE_S = [1.25, 0.6, 1.0, 0.8, 0.8, 0.8, 0.75]
const WIDE_DIM = [1.0, 0.12, 0.4, 0.3, 0.3, 0.75, 0.6]
const NARROW_X = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
const NARROW_Y = [0.78, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
const NARROW_S = [0.5, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85]
const NARROW_DIM = [1.0, 0.15, 0.3, 0.25, 0.25, 0.4, 0.5]
const WIDE_MIN_ASPECT = 1.1

function ease(t: number) {
  return t * t * (3 - 2 * t)
}

export type ParticleFieldProps = {
  /** Shapes ordered by SECTION_ORDER index; each has length count * 3. */
  shapes: Float32Array[]
  count: number
  animate: boolean
  colorA?: string
  colorB?: string
  /** Draw at most this many points (runtime downgrade). Never reallocates. */
  drawCount?: number
}

export default function ParticleField({
  shapes,
  count,
  animate,
  colorA = palette.periwinkle,
  colorB = palette.seaglass,
  drawCount,
}: ParticleFieldProps) {
  // GPU resources are created once per particle count and never reallocated.
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const from = new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3)
    const to = new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3)
    from.setUsage(THREE.DynamicDrawUsage)
    to.setUsage(THREE.DynamicDrawUsage)
    const seeds = new Float32Array(count)
    const rnd = mulberry32(SEED_SALT ^ count)
    for (let i = 0; i < count; i++) seeds[i] = rnd()
    g.setAttribute('aFrom', from)
    g.setAttribute('aTo', to)
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1))
    // No `position` attribute: draw count comes from the draw range, and the
    // bounding sphere is fixed (shapes are normalized to |v| <= 1.2).
    g.setDrawRange(0, count)
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.5)
    return g
  }, [count])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: particlesVertex,
        fragmentShader: particlesFragment,
        uniforms: {
          uProgress: { value: 0 },
          uTime: { value: 0 },
          uPointer: { value: new THREE.Vector2(0, 0) },
          uRepel: { value: 1 },
          uPixelRatio: { value: 1 },
          uColorA: { value: new THREE.Color(palette.periwinkle) },
          uColorB: { value: new THREE.Color(palette.seaglass) },
          uDim: { value: 1 },
          uBurst: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recreated with geometry when count changes
    [count],
  )

  // A new shapes array invalidates the cached indices, so the (array-less)
  // MorphBuffers is rebuilt and the next frame re-copies into the same arrays.
  const sync = useMemo(() => {
    const from = geometry.getAttribute('aFrom') as THREE.BufferAttribute
    const to = geometry.getAttribute('aTo') as THREE.BufferAttribute
    return {
      from,
      to,
      buffers: new MorphBuffers(from.array as Float32Array, to.array as Float32Array),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- shapes identity resets cached indices
  }, [geometry, shapes])

  useEffect(() => {
    ;(material.uniforms.uColorA.value as THREE.Color).set(colorA)
    ;(material.uniforms.uColorB.value as THREE.Color).set(colorB)
  }, [material, colorA, colorB])

  // Downgrade path: shrink the draw range in place; buffers stay allocated.
  useEffect(() => {
    geometry.setDrawRange(0, Math.min(count, drawCount ?? count))
  }, [geometry, count, drawCount])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  const pointsRef = useRef<THREE.Points>(null)
  // Scroll speed tracking for the burst (no React state, no allocation).
  const scroll = useRef({ y: -1, burst: 0 })

  useFrame((state, delta) => {
    if (worldState.paused) return
    if (sync.buffers.sync(worldState.from, worldState.to, shapes)) {
      sync.from.needsUpdate = true
      sync.to.needsUpdate = true
    }
    const u = material.uniforms
    u.uProgress.value = worldState.t
    u.uTime.value = animate ? state.clock.elapsedTime : 0
    // Reduced motion / static tier: no cursor repel at all.
    u.uRepel.value = animate ? 1 : 0
    ;(u.uPointer.value as THREE.Vector2).set(
      animate ? worldState.pointerX : 0,
      animate ? worldState.pointerY : 0,
    )
    u.uPixelRatio.value = state.gl.getPixelRatio()

    // Burst follows scroll speed (see burst.ts).
    const sc = scroll.current
    const y = window.scrollY
    const dt = Math.max(delta, 1 / 240)
    const speed = sc.y < 0 ? 0 : Math.abs(y - sc.y) / dt
    sc.y = y
    sc.burst = nextBurst(sc.burst, speed, animate)
    u.uBurst.value = sc.burst
    worldState.burst = u.uBurst.value

    // Section layout: interpolate placement between the two active sections.
    const pts = pointsRef.current
    if (pts) {
      const wide = state.size.width / Math.max(1, state.size.height) >= WIDE_MIN_ASPECT
      const X = wide ? WIDE_X : NARROW_X
      const Y = wide ? WIDE_Y : NARROW_Y
      const S = wide ? WIDE_S : NARROW_S
      const D = wide ? WIDE_DIM : NARROW_DIM
      const a = worldState.from
      const b = worldState.to
      const k = ease(worldState.t)
      pts.position.set(X[a] + (X[b] - X[a]) * k, Y[a] + (Y[b] - Y[a]) * k, 0)
      pts.scale.setScalar(S[a] + (S[b] - S[a]) * k)
      u.uDim.value = D[a] + (D[b] - D[a]) * k
      // Gentle parallax toward the cursor (off under reduced motion).
      const tilt = animate ? 0.12 : 0
      pts.rotation.y += (worldState.pointerX * tilt - pts.rotation.y) * 0.05
      pts.rotation.x += (-worldState.pointerY * tilt * 0.5 - pts.rotation.x) * 0.05
    }
  })

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />
}
