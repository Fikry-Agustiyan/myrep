import { expect, test as testDasar } from "@playwright/test";

const BYTE_PNG_VALID = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64"
);

export const test = testDasar.extend({
  page: async ({ page }, gunakan) => {
    await page.route("https://sapi.myrepublic.net.id/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "image/png",
        body: BYTE_PNG_VALID,
      });
    });
    await gunakan(page);
  },
});

export { expect };
