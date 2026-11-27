'use client'

import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MorphBuffers } from './morphBuffers'
import { particlesFragment, particlesVertex } from './particles.glsl'
import { mulberry32 } from './shapes'
import { worldState } from './worldState'

const SEED_SALT = 0x5eed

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
  colorA = '#818cf8',
  colorB = '#22d3ee',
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
          uColorA: { value: new THREE.Color('#818cf8') },
          uColorB: { value: new THREE.Color('#22d3ee') },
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

  useFrame((state) => {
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
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
