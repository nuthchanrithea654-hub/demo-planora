import { test, expect } from "@playwright/test";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";

const localURL = process.env.PLANORA_LOCAL_URL || "http://localhost:5173";
const lanURL = process.env.PLANORA_LAN_URL;
const viewports = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1600, height: 900 },
];

async function anonymous(context) {
  // Fix UI comparison state without repeatedly consuming the live auth rate limit.
  // Transport checks below still use the real health endpoint.
  await context.route("**/api/auth/refresh", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "Session expired. Please sign in." }),
    }),
  );
}

async function inspect(page, url, viewport, label, info) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // A fresh anonymous session legitimately gets 401 from auth/refresh.
    if (
      message.type() === "error" &&
      !/401 \(Unauthorized\)/.test(message.text())
    )
      errors.push(message.text());
  });
  await page.goto(url);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForFunction(
    () =>
      document.querySelector(".device-rsvp") &&
      document.fonts.status === "loaded",
  );
  await expect(
    page
      .locator(".header-actions")
      .getByRole("link", { name: "Login", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).margin))
    .toBe("0px");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  const state = await page.evaluate(() => {
    const box = (selector) => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    return {
      width: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      theme: document.documentElement.dataset.theme,
      header: box(".site-header"),
      hero: box(".hero-grid"),
      invitation: box(".device-invite"),
      confirmation: box(".device-rsvp"),
      headingSize: getComputedStyle(document.querySelector("h1")).fontSize,
      navigationDisplay: getComputedStyle(document.querySelector(".main-nav"))
        .display,
      devicePixelRatio,
    };
  });
  expect(state.documentWidth).toBe(viewport.width);
  for (const device of [state.invitation, state.confirmation]) {
    expect(device.x).toBeGreaterThanOrEqual(0);
    expect(device.x + device.width).toBeLessThanOrEqual(viewport.width);
  }
  const image = await page.screenshot({
    path: info.outputPath(`${label}.png`),
    fullPage: true,
    animations: "disabled",
  });
  await info.attach(`${label} ${viewport.width}px`, {
    body: image,
    contentType: "image/png",
  });
  expect(errors).toEqual([]);
  return { state, image };
}

for (const viewport of viewports) {
  test(`localhost/LAN parity at ${viewport.width} × ${viewport.height}`, async ({
    browser,
  }, info) => {
    test.skip(
      !lanURL,
      "Set PLANORA_LAN_URL to the Mac LAN origin for comparison.",
    );
    // Brand new contexts; never clear or modify the user's existing browser storage.
    const local = await browser.newContext({
      viewport,
      reducedMotion: "reduce",
      deviceScaleFactor: 1,
    });
    const lan = await browser.newContext({
      viewport,
      reducedMotion: "reduce",
      deviceScaleFactor: 1,
    });
    try {
      await anonymous(local);
      await anonymous(lan);
      const first = await inspect(
        await local.newPage(),
        localURL,
        viewport,
        "localhost",
        info,
      );
      const second = await inspect(
        await lan.newPage(),
        lanURL,
        viewport,
        "lan",
        info,
      );
      expect(second.state).toEqual(first.state);
      const expected = PNG.sync.read(first.image);
      const actual = PNG.sync.read(second.image);
      expect({ width: actual.width, height: actual.height }).toEqual({
        width: expected.width,
        height: expected.height,
      });
      const diff = new PNG({ width: actual.width, height: actual.height });
      const changed = pixelmatch(
        expected.data,
        actual.data,
        diff.data,
        actual.width,
        actual.height,
        { threshold: 0.1 },
      );
      if (changed)
        await info.attach("Pixel difference", {
          body: PNG.sync.write(diff),
          contentType: "image/png",
        });
      expect(
        changed,
        "Equivalent origins must produce matching screenshots",
      ).toBe(0);
    } finally {
      await local.close();
      await lan.close();
    }
  });
}

test("mobile menu supports navigation and Escape focus", async ({
  page,
  context,
}) => {
  await anonymous(context);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(localURL);
  const toggle = page.getByRole("button", { name: "Toggle menu" });
  await toggle.click();
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Features", exact: true })
    .click();
  await expect(page).toHaveURL(/\/features$/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("same-origin API proxy reaches Express from each configured browser origin", async ({
  browser,
}) => {
  for (const origin of [localURL, lanURL].filter(Boolean)) {
    const context = await browser.newContext();
    try {
      await anonymous(context);
      const page = await context.newPage();
      await page.goto(origin);
      const result = await page.evaluate(async () => {
        const response = await fetch("/api/health", { credentials: "include" });
        return { status: response.status, body: await response.json() };
      });
      expect(result).toEqual({ status: 200, body: { data: { status: "ok" } } });
    } finally {
      await context.close();
    }
  }
});

test("public pages keep their responsive layout at the requested viewport sizes", async ({
  browser,
}) => {
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.goto(localURL);
      for (const route of [
        "/templates",
        "/features",
        "/contact",
        "/login",
        "/register",
      ]) {
        // Client navigation retains one anonymous bootstrap session per context.
        await page.evaluate((path) => {
          history.pushState(null, "", path);
          dispatchEvent(new PopStateEvent("popstate"));
        }, route);
        await expect(page.locator("main:not(.loading-page)")).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${route} at ${viewport.width}px`,
        ).toBe(viewport.width);
      }
    } finally {
      await context.close();
    }
  }
});

test("authenticated navigation is intentional and identical on both origins", async ({
  browser,
}) => {
  test.skip(
    !lanURL,
    "Set PLANORA_LAN_URL for authenticated navigation parity.",
  );
  for (const origin of [localURL, lanURL]) {
    const context = await browser.newContext({
      viewport: viewports[0],
      reducedMotion: "reduce",
    });
    try {
      await context.route("**/api/**", (route) => {
        const path = new URL(route.request().url()).pathname;
        const data =
          path === "/api/auth/refresh"
            ? {
                user: {
                  id: "navigation-fixture",
                  name: "Alexandertheplanner",
                  email: "alex@example.test",
                },
                accessToken: "browser-test-fixture",
              }
            : [];
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data }),
        });
      });
      const page = await context.newPage();
      await page.goto(origin);
      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await expect(
          page
            .locator(".header-actions")
            .getByRole("button", { name: "Sign out · Alexandertheplanner" }),
        ).toBeVisible();
        await expect(
          page
            .locator(".header-actions")
            .getByRole("link", { name: "Login", exact: true }),
        ).toHaveCount(0);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(viewport.width);
        if (viewport.width > 1024)
          await expect(
            page.getByRole("navigation", { name: "Main navigation" }),
          ).toBeVisible();
        else
          await expect(
            page.getByRole("button", { name: "Toggle menu" }),
          ).toBeVisible();
      }
    } finally {
      await context.close();
    }
  }
});
