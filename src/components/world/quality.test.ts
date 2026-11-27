import { describe, expect, it } from 'vitest';
import { FpsSampler, TIERS, detectTier, nextTier } from './quality';

const base = { webgl: true, reducedMotion: false, cores: 8, memoryGB: 8, width: 1440 };

describe('detectTier', () => {
  it('no webgl -> off', () => expect(detectTier({ ...base, webgl: false })).toBe('off'));
  it('reduced motion -> static', () => expect(detectTier({ ...base, reducedMotion: true })).toBe('static'));
  it('strong desktop -> high', () => expect(detectTier(base)).toBe('high'));
  it('unknown memory treated as 8 for high', () =>
    expect(detectTier({ ...base, memoryGB: undefined })).toBe('high'));
  it('narrow wide-core -> mid', () => expect(detectTier({ ...base, width: 800 })).toBe('mid'));
  it('low cores -> off', () => expect(detectTier({ ...base, cores: 2, width: 800 })).toBe('off'));
  it('low memory -> off', () => expect(detectTier({ ...base, cores: 4, memoryGB: 1, width: 800 })).toBe('off'));
  it('typical -> mid', () => expect(detectTier({ ...base, cores: 4, memoryGB: 4, width: 390 })).toBe('mid'));
  it('tier table', () => {
    expect(TIERS.high).toEqual({ particles: 60000, bloom: true, dprMax: 1.5, animate: true });
    expect(TIERS.mid).toEqual({ particles: 15000, bloom: false, dprMax: 1.5, animate: true });
    expect(TIERS.static).toEqual({ particles: 15000, bloom: false, dprMax: 1, animate: false });
  });
});

describe('FpsSampler', () => {
  it('avg of 60 pushes of 16.67 ~ 60', () => {
    const s = new FpsSampler();
    for (let i = 0; i < 60; i++) s.push(16.67);
    expect(s.avg()).toBeCloseTo(60, 0);
  });
  it('0 when empty and ignores dt <= 0', () => {
    const s = new FpsSampler();
    s.push(0);
    s.push(-5);
    expect(s.avg()).toBe(0);
  });
  it('ring buffer overwrites old samples', () => {
    const s = new FpsSampler(4);
    for (let i = 0; i < 4; i++) s.push(100);
    for (let i = 0; i < 4; i++) s.push(20);
    expect(s.avg()).toBeCloseTo(50, 5);
  });
});

describe('nextTier', () => {
  it('downgrades', () => {
    expect(nextTier('high', 44)).toBe('mid');
    expect(nextTier('mid', 27)).toBe('static');
  });
  it('holds / never upgrades', () => {
    expect(nextTier('high', 50)).toBe('high');
    expect(nextTier('mid', 40)).toBe('mid');
    expect(nextTier('mid', 100)).toBe('mid');
    expect(nextTier('static', 5)).toBe('static');
    expect(nextTier('off', 5)).toBe('off');
  });
});
