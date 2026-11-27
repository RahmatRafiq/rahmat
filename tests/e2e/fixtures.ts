import { test as base, expect } from "@playwright/test";

export const test = base.extend<{ throttle: void }>({
  throttle: [
    async ({ page }, use, testInfo) => {
      if (testInfo.project.name === "mid") {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      }
      await use();
    },
    { auto: true },
  ],
});

export { expect };
