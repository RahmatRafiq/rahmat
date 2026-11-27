import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

type WorldHandle = {
  info: () => { geometries: number; textures: number } | null;
  tier: () => string;
  paused: () => boolean;
};

// World.tsx declares window.__world; e2e only needs this shape.
type W = { __world?: WorldHandle };

const FIRST_SLUG = "husnul-bakery-erp";
const GL_PATTERN = /THREE|WebGL|shader/i;

// Fails the test on any uncaught page error, or on a console error that comes
// from three / WebGL / shader compilation (proves worker + shaders work).
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error" && GL_PATTERN.test(msg.text())) {
      errors.push(`console: ${msg.text()}`);
    }
  });
  return errors;
}

async function waitForWorld(page: Page) {
  await expect(page.locator("canvas")).toHaveCount(1, { timeout: 20_000 });
  await page.waitForFunction(() => ((window as unknown as W).__world?.info()?.geometries ?? 0) > 0, null, {
    timeout: 20_000,
  });
}

async function geometries(page: Page) {
  return page.evaluate(() => (window as unknown as W).__world!.info()!.geometries);
}

async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const step = Math.max(200, Math.floor(window.innerHeight * 0.75));
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await wait(60);
    }
    for (let y = document.documentElement.scrollHeight; y >= 0; y -= step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await wait(60);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    await wait(300);
  });
}

test.describe("world", () => {
  test("canvas mounts on /en after idle", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/en?debug&tier=high");
    await waitForWorld(page);
    // let a few frames (and the bloom pass) render
    await page.waitForTimeout(1000);
    expect(errors).toEqual([]);
  });

  test("no canvas on project page", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/en/projects/${FIRST_SLUG}?debug&tier=high`);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForTimeout(2500);
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("geometry count constant after full scroll", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/en?debug&tier=mid");
    await waitForWorld(page);
    await page.waitForTimeout(500);
    const before = await geometries(page);
    await scrollThrough(page);
    await scrollThrough(page);
    expect(await geometries(page)).toBe(before);
    expect(errors).toEqual([]);
  });

  test("resize keeps geometry count", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/en?debug&tier=mid");
    await waitForWorld(page);
    await page.waitForTimeout(500);
    const before = await geometries(page);
    const vp = page.viewportSize()!;
    await page.setViewportSize({ width: vp.height, height: vp.width });
    await page.waitForTimeout(400);
    await page.setViewportSize(vp);
    await page.waitForTimeout(400);
    expect(await geometries(page)).toBe(before);
    expect(errors).toEqual([]);
  });

  test("pauses when hidden or drawer open", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/en?debug&tier=mid");
    await waitForWorld(page);
    expect(await page.evaluate(() => (window as unknown as W).__world!.paused())).toBe(false);

    // Tab hidden -> paused; visible again -> resumed.
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(() => page.evaluate(() => (window as unknown as W).__world!.paused())).toBe(true);
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(() => page.evaluate(() => (window as unknown as W).__world!.paused())).toBe(false);

    // Opening the real project drawer pauses; closing it resumes.
    // #projects is lazy-mounted on approach and sections above it grow as
    // they mount, so keep re-targeting it until its cards exist.
    const card = page.locator("#projects button[type=button][aria-label]").first();
    await expect
      .poll(
        async () => {
          await page.evaluate(() =>
            document.getElementById("projects")!.scrollIntoView({ behavior: "instant" }),
          );
          return card.count();
        },
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0);
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await expect(page.locator("body")).toHaveAttribute("data-drawer", "open");
    await expect.poll(() => page.evaluate(() => (window as unknown as W).__world!.paused())).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator("body")).not.toHaveAttribute("data-drawer", "open");
    await expect.poll(() => page.evaluate(() => (window as unknown as W).__world!.paused())).toBe(false);
    expect(errors).toEqual([]);
  });

  test("context lost falls back", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/en?debug&tier=mid");
    await waitForWorld(page);
    const lost = await page.evaluate(() => {
      const c = document.querySelector("canvas")!;
      const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
      const ext = gl?.getExtension("WEBGL_lose_context");
      ext?.loseContext();
      return !!ext;
    });
    expect(lost).toBe(true);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => (window as unknown as W).__world?.tier())).toBe("off");
    // page keeps working
    await expect(page.locator("h1").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("reduced motion -> tier static", async ({ page }) => {
    const errors = watchErrors(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en?debug");
    await waitForWorld(page);
    expect(await page.evaluate(() => (window as unknown as W).__world!.tier())).toBe("static");
    expect(errors).toEqual([]);
  });
});
