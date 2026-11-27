export interface SectionProgress {
  from: number;
  to: number;
  t: number;
}

function smoothstep(x: number): number {
  const c = x < 0 ? 0 : x > 1 ? 1 : x;
  return c * c * (3 - 2 * c);
}

/** Zero-allocation variant: writes the result into `out`. */
export function sectionProgressInto(
  out: SectionProgress,
  scrollY: number,
  tops: number[],
  viewportH: number,
): void {
  const n = tops.length;
  const probe = scrollY + viewportH / 2;
  if (n === 0 || probe < tops[0]) {
    out.from = 0;
    out.to = 0;
    out.t = 0;
    return;
  }
  let i = 0;
  for (let k = 1; k < n; k++) {
    if (tops[k] <= probe) i = k;
    else break;
  }
  if (i >= n - 1) {
    out.from = n - 1;
    out.to = n - 1;
    out.t = 0;
    return;
  }
  const len = tops[i + 1] - tops[i];
  out.from = i;
  out.to = i + 1;
  if (len <= 0) {
    out.t = 1;
    return;
  }
  const start = tops[i] + 0.6 * len;
  out.t = probe < start ? 0 : smoothstep((probe - start) / (0.4 * len));
}

export function sectionProgress(scrollY: number, tops: number[], viewportH: number): SectionProgress {
  const out: SectionProgress = { from: 0, to: 0, t: 0 };
  sectionProgressInto(out, scrollY, tops, viewportH);
  return out;
}
