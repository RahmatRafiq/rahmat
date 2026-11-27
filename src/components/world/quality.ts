export type Tier = 'high' | 'mid' | 'static' | 'off';

export const TIERS: Record<
  'high' | 'mid' | 'static',
  { particles: number; bloom: boolean; dprMax: number; animate: boolean }
> = {
  high: { particles: 60000, bloom: true, dprMax: 1.5, animate: true },
  mid: { particles: 15000, bloom: false, dprMax: 1.5, animate: true },
  static: { particles: 15000, bloom: false, dprMax: 1, animate: false },
};

export function detectTier(env: {
  webgl: boolean;
  reducedMotion: boolean;
  cores: number;
  memoryGB?: number;
  width: number;
}): Tier {
  if (!env.webgl) return 'off';
  if (env.reducedMotion) return 'static';
  if (env.cores >= 8 && (env.memoryGB ?? 8) >= 8 && env.width >= 1024) return 'high';
  if (env.cores <= 2 || (env.memoryGB ?? 4) < 2) return 'off';
  return 'mid';
}

export class FpsSampler {
  private readonly buf: Float32Array;
  private idx = 0;
  private count = 0;
  private sum = 0;

  constructor(size = 120) {
    this.buf = new Float32Array(size);
  }

  push(dtMs: number): void {
    if (!(dtMs > 0)) return;
    if (this.count === this.buf.length) this.sum -= this.buf[this.idx];
    else this.count++;
    this.buf[this.idx] = dtMs;
    this.sum += dtMs;
    this.idx = (this.idx + 1) % this.buf.length;
  }

  avg(): number {
    if (this.count === 0 || this.sum <= 0) return 0;
    return 1000 / (this.sum / this.count);
  }
}

export function nextTier(current: Tier, avgFps: number): Tier {
  if (current === 'high' && avgFps < 45) return 'mid';
  if (current === 'mid' && avgFps < 28) return 'static';
  return current;
}
