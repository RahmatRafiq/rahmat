'use client'

import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import type { WebGLRenderer } from 'three'
import ParticleField from './ParticleField'
import { buildShapes } from './buildShapes'
import { FpsSampler, TIERS, nextTier, type Tier } from './quality'
import { SECTION_ORDER } from './shapes'
import { sectionProgressInto, type SectionProgress } from './scrollMap'
import { worldState } from './worldState'
import { siteConfig } from '../../config/site'
import { palette } from '../../config/theme'

type ActiveTier = Exclude<Tier, 'off'>

export type WorldCanvasProps = {
  tier: ActiveTier
  /** Reports runtime tier changes; 'off' asks the parent to unmount us. */
  onTier: (tier: Tier) => void
  onRenderer: (gl: WebGLRenderer | null) => void
}

const SHAPE_SEED = 7
const MID_DRAW_COUNT = TIERS.mid.particles
const SAMPLE_MS = 2000
const FALLBACK_A = palette.periwinkle
const FALLBACK_B = palette.seaglass

function readColor(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

const progress: SectionProgress = { from: 0, to: 0, t: 0 }

/** Recomputes worldState.tops in place (one array, reused). */
function measureTops() {
  const tops = worldState.tops
  tops.length = 0
  const els = document.querySelectorAll<HTMLElement>('[data-world-section]')
  const y = window.scrollY
  for (let i = 0; i < els.length; i++) tops.push(els[i].getBoundingClientRect().top + y)
  tops.sort((a, b) => a - b)
  sectionProgressInto(progress, y, tops, window.innerHeight)
  worldState.from = progress.from
  worldState.to = progress.to
  worldState.t = progress.t
}

/** Lives inside <Canvas>: FPS sampling, renderer handle, context-loss watch. */
function Runtime({
  sampler,
  onRenderer,
  onLost,
}: {
  sampler: FpsSampler
  onRenderer: (gl: WebGLRenderer | null) => void
  onLost: () => void
}) {
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    onRenderer(gl)
    const canvas = gl.domElement
    const lost = (e: Event) => {
      e.preventDefault()
      onLost()
    }
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      // Removed before R3F's teardown calls forceContextLoss() on unmount.
      canvas.removeEventListener('webglcontextlost', lost)
      onRenderer(null)
    }
  }, [gl, onRenderer, onLost])

  useFrame((_, delta) => {
    // Skip the long first frame after a pause / tab switch.
    if (delta < 0.25) sampler.push(delta * 1000)
  })
  return null
}

export default function WorldCanvas({ tier: initialTier, onTier, onRenderer }: WorldCanvasProps) {
  // count is fixed for the lifetime of this mount (shapes and count change together).
  const [count] = useState(() => TIERS[initialTier].particles)
  const [tier, setTier] = useState<ActiveTier>(initialTier)
  const [shapes, setShapes] = useState<Float32Array[] | null>(null)
  const [paused, setPaused] = useState(false)
  const [colors] = useState(() => ({
    a: readColor('--color-particle-a', FALLBACK_A),
    b: readColor('--color-particle-b', FALLBACK_B),
  }))
  const [sampler] = useState(() => new FpsSampler())
  const tierRef = useRef(tier)
  const onTierRef = useRef(onTier)
  useEffect(() => {
    onTierRef.current = onTier
  }, [onTier])
  const [onLost] = useState(() => () => onTierRef.current('off'))

  // Shapes are built once, off the main thread. Failure -> tier off.
  useEffect(() => {
    let alive = true
    buildShapes({ count, seed: SHAPE_SEED, text: siteConfig.name }).then(
      (rec) => {
        if (alive) setShapes(SECTION_ORDER.map((k) => rec[k]))
      },
      () => {
        if (alive) onTierRef.current('off')
      },
    )
    return () => {
      alive = false
    }
  }, [count])

  // Section offsets: body resize, viewport resize/rotation, late fonts.
  useEffect(() => {
    let raf = 0
    const schedule = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        measureTops()
      })
    }
    measureTops()
    const ro = new ResizeObserver(schedule)
    ro.observe(document.body)
    window.addEventListener('resize', schedule)
    window.addEventListener('orientationchange', schedule)
    let alive = true
    document.fonts?.ready.then(() => {
      if (alive) schedule()
    })
    return () => {
      alive = false
      ro.disconnect()
      window.removeEventListener('resize', schedule)
      window.removeEventListener('orientationchange', schedule)
      if (raf) cancelAnimationFrame(raf)
      worldState.tops.length = 0
    }
  }, [])

  // Pause: hidden tab or project drawer open. frameloop 'never' idles the GPU.
  useEffect(() => {
    const body = document.body
    const update = () => {
      const p = document.visibilityState === 'hidden' || body.dataset.drawer === 'open'
      worldState.paused = p
      setPaused(p)
    }
    update()
    document.addEventListener('visibilitychange', update)
    const mo = new MutationObserver(update)
    mo.observe(body, { attributes: true, attributeFilter: ['data-drawer'] })
    return () => {
      document.removeEventListener('visibilitychange', update)
      mo.disconnect()
      worldState.paused = false
    }
  }, [])

  // Runtime downgrade, never upgrade. Checked every 2 s while running.
  useEffect(() => {
    if (paused || !shapes) return
    const id = window.setInterval(() => {
      const fps = sampler.avg()
      if (fps <= 0) return
      const next = nextTier(tierRef.current, fps) as ActiveTier
      if (next !== tierRef.current) {
        tierRef.current = next
        setTier(next)
        onTierRef.current(next)
      }
    }, SAMPLE_MS)
    return () => window.clearInterval(id)
  }, [paused, shapes, sampler])

  // Lets CSS hide static stand-ins (e.g. the hero name) once particles draw.
  useEffect(() => {
    if (!shapes) return
    const root = document.documentElement
    root.dataset.world = 'on'
    return () => {
      delete root.dataset.world
    }
  }, [shapes])

  if (!shapes) return null

  const cfg = TIERS[tier]
  // Initial tier decides allocation; a downgrade only trims the draw range.
  const downgraded = tier !== initialTier
  const drawCount = downgraded ? Math.min(count, MID_DRAW_COUNT) : count
  const dprMax = downgraded ? 1 : cfg.dprMax

  return (
    <Canvas
      className="fixed inset-0 -z-10 pointer-events-none"
      // R3F's wrapper defaults to position:relative; inline style wins over it.
      style={{ position: 'fixed', inset: 0, zIndex: -10, pointerEvents: 'none' }}
      aria-hidden="true"
      dpr={[1, dprMax]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 50, position: [0, 0, 3], near: 0.1, far: 20 }}
      frameloop={paused ? 'never' : 'always'}
    >
      <Runtime sampler={sampler} onRenderer={onRenderer} onLost={onLost} />
      <ParticleField
        shapes={shapes}
        count={count}
        drawCount={drawCount}
        animate={cfg.animate}
        colorA={colors.a}
        colorB={colors.b}
      />
      {cfg.bloom ? (
        <EffectComposer multisampling={0}>
          <Bloom resolutionScale={0.5} luminanceThreshold={0.15} intensity={0.9} />
        </EffectComposer>
      ) : null}
    </Canvas>
  )
}
