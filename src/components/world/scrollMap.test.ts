import { describe, expect, it } from 'vitest';
import { sectionProgress, sectionProgressInto } from './scrollMap';

const tops = [0, 1000, 2000, 3000, 4000, 5000, 6000];
const H = 800; // probe = scrollY + 400

describe('sectionProgress', () => {
  it('before first', () => expect(sectionProgress(-1000, [500, 1500], H)).toEqual({ from: 0, to: 0, t: 0 }));
  it('inside section (t=0, to is next)', () =>
    expect(sectionProgress(100, tops, H)).toEqual({ from: 0, to: 1, t: 0 }));
  it('in transition zone', () => {
    const r = sectionProgress(1000 - 400 + 800, tops, H); // probe 1800 -> section 1, 80% in
    expect(r.from).toBe(1);
    expect(r.to).toBe(2);
    expect(r.t).toBeGreaterThan(0);
    expect(r.t).toBeLessThan(1);
  });
  it('t reaches 1 at end of section, monotonic', () => {
    const a = sectionProgress(1300, tops, H).t;
    const b = sectionProgress(1400, tops, H).t;
    expect(b).toBeGreaterThan(a);
    expect(sectionProgress(1999 - 400, tops, H).t).toBeGreaterThan(0.99);
  });
  it('after last', () => expect(sectionProgress(9000, tops, H)).toEqual({ from: 6, to: 6, t: 0 }));
  it('jump skips intermediate', () => {
    sectionProgress(0, tops, H);
    const r = sectionProgress(5100 - 400, tops, H);
    expect(r.from).toBe(5);
  });
  it('recomputes on resize', () => {
    const a = sectionProgress(1500, [0, 1000, 2000], H);
    const b = sectionProgress(1500, [0, 500, 1000, 1500, 2000], H);
    expect(a.from).toBe(1);
    expect(b.from).toBe(3);
  });
  it('empty tops', () => expect(sectionProgress(500, [], H)).toEqual({ from: 0, to: 0, t: 0 }));
  it('duplicate tops pick the later section', () =>
    expect(sectionProgress(100, [0, 500, 500, 900], 800)).toMatchObject({ from: 2, t: 0 }));
  it('Into mutates passed object', () => {
    const out = { from: 9, to: 9, t: 9 };
    sectionProgressInto(out, 100, tops, H);
    expect(out).toEqual({ from: 0, to: 1, t: 0 });
  });
});
