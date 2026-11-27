import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

const URL = "http://localhost:3100/en";
const RUNS = 3;
const outIdx = process.argv.indexOf("--out");
const out = outIdx > -1 ? process.argv[outIdx + 1] : "docs/perf/baseline.json";

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const lcp = [];
const cls = [];
let initialJsGzipKB = 0;

for (let i = 0; i < RUNS; i++) {
  const chrome = await launch({
    chromePath: process.env.CHROME_PATH || chromium.executablePath(),
    chromeFlags: ["--headless=new", "--no-sandbox"],
  });
  try {
    const { lhr } = await lighthouse(URL, {
      port: chrome.port,
      output: "json",
      logLevel: "error",
      onlyCategories: ["performance"],
    });
    lcp.push(lhr.audits["largest-contentful-paint"].numericValue);
    cls.push(lhr.audits["cumulative-layout-shift"].numericValue);
    if (i === 0) {
      const items = lhr.audits["network-requests"].details.items;
      const bytes = items
        .filter((r) => r.resourceType === "Script")
        .reduce((n, r) => n + (r.transferSize || 0), 0);
      initialJsGzipKB = Math.round((bytes / 1024) * 10) / 10;
    }
  } finally {
    await chrome.kill();
  }
}

const result = {
  lcp,
  cls,
  medianLcp: median(lcp),
  medianCls: median(cls),
  initialJsGzipKB,
  commit: execSync("git rev-parse --short HEAD").toString().trim(),
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
console.log(result);
