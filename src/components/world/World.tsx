'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { WebGLRenderer } from 'three'
import { detectTier, type Tier } from './quality'
import { worldState } from './worldState'

// The only path to three / R3F / postprocessing. Declared at module scope so
// the chunk is split out of the route bundle and fetched only after idle.
const WorldCanvas = dynamic(() => import('./WorldCanvas'), { ssr: false })

type WorldDebug = {
  info: () => WebGLRenderer['info']['memory'] | null
  tier: () => Tier
  paused: () => boolean
}

declare global {
  interface Window {
    __world?: WorldDebug
  }
}

const OVERRIDES: readonly Tier[] = ['high', 'mid', 'static', 'off']

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') ?? c.getContext('webgl')
    if (!gl) return false
    // Release the probe context right away instead of waiting for GC.
    ;(gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

function resolveTier(debug: boolean): Tier {
  const forced = new URLSearchParams(location.search).get('tier') as Tier | null
  if (debug && forced && OVERRIDES.includes(forced)) return forced
  const nav = navigator as Navigator & { deviceMemory?: number }
  return detectTier({
    webgl: hasWebGL(),
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    cores: nav.hardwareConcurrency || 4,
    memoryGB: nav.deviceMemory,
    width: window.innerWidth,
  })
}

export default function World() {
  const [tier, setTier] = useState<Tier | null>(null)
  const tierRef = useRef<Tier>('off')
  const rendererRef = useRef<WebGLRenderer | null>(null)

  useEffect(() => {
    const debug =
      process.env.NODE_ENV !== 'production' || new URLSearchParams(location.search).has('debug')
    if (debug) {
      window.__world = {
        info: () => rendererRef.current?.info.memory ?? null,
        tier: () => tierRef.current,
        paused: () => worldState.paused,
      }
    }

    const start = () => {
      const t = resolveTier(debug)
      tierRef.current = t
      setTier(t)
    }
    // three.js is about 1 MB of script and most of the start-up CPU on a
    // phone, so it waits until the page is ready to be used: the first
    // interaction (pointer, touch, wheel, key, scroll), or a few seconds
    // after load when nobody touches anything. The hero shows its plain text
    // name until then.
    const EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const
    let started = false
    let timer = 0
    let idle = 0
    const go = () => {
      if (started) return
      started = true
      stop()
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(start, { timeout: 500 })
      else start()
    }
    const stop = () => {
      EVENTS.forEach((e) => window.removeEventListener(e, go))
      window.clearTimeout(timer)
      window.removeEventListener('load', arm)
    }
    const arm = () => {
      timer = window.setTimeout(go, 3500)
    }
    EVENTS.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }))
    if (document.readyState === 'complete') arm()
    else window.addEventListener('load', arm, { once: true })

    return () => {
      stop()
      if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle)
      if (debug) delete window.__world
    }
  }, [])

  const onTier = useCallback((t: Tier) => {
    tierRef.current = t
    if (t === 'off') {
      rendererRef.current = null
      setTier('off')
    }
  }, [])

  const onRenderer = useCallback((gl: WebGLRenderer | null) => {
    rendererRef.current = gl
  }, [])

  if (tier === null || tier === 'off') return null
  return <WorldCanvas tier={tier} onTier={onTier} onRenderer={onRenderer} />
}
