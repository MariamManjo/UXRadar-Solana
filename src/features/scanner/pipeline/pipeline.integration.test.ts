import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { startFixtureServer, type FixtureServer } from "./fixture-server";
import { createScanLogger } from "./logger";
import { navigateToScanUrl } from "./navigate";
import { dismissBlockingOverlays } from "./overlays";
import { stabilizePage, detectFrameworkHints } from "./stabilize";
import { warmScrollAndReset } from "./scroll-warmup";
import { captureViewportIsolated } from "./capture-viewport";
import { runPlaywrightScan } from "@/features/scanner/services/playwright-scanner";

const RUN_LIVE = process.env.UXRADAR_LIVE_SCAN_TESTS === "1";

describe("scanner pipeline fixtures", () => {
  let server: FixtureServer;
  let browser: Browser;
  let browserAvailable = false;

  beforeAll(async () => {
    server = await startFixtureServer();
    try {
      browser = await chromium.launch({ headless: true });
      browserAvailable = true;
    } catch (error) {
      console.warn(
        "[pipeline.integration] Chromium unavailable — skipping browser fixtures:",
        error instanceof Error ? error.message : error,
      );
    }
  }, 60_000);

  afterAll(async () => {
    delete process.env.UXRADAR_ALLOW_LOCAL_SCAN;
    if (browserAvailable) await browser?.close();
    await server?.close();
  });

  it("stabilizes a static landing and resets scroll before capture", async ({
    skip,
  }) => {
    if (!browserAvailable) skip();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
    const page = await context.newPage();
    const logger = createScanLogger("fixture-static", "desktop");

    await navigateToScanUrl(page, `${server.baseUrl}/static`, logger);
    const scroll = await warmScrollAndReset(page, logger);
    const scrollY = await page.evaluate(() => window.scrollY);

    expect(scrollY).toBeLessThan(2);
    expect(scroll.scrollDepthPx).toBeGreaterThan(0);
    await context.close();
  }, 60_000);

  it("waits for SPA hydration and detects Next/React hints", async ({
    skip,
  }) => {
    if (!browserAvailable) skip();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
    const page = await context.newPage();
    const logger = createScanLogger("fixture-spa", "desktop");

    await navigateToScanUrl(page, `${server.baseUrl}/spa`, logger);
    await stabilizePage(page, logger);
    const hints = await detectFrameworkHints(page);
    const title = await page.locator("h1").textContent();

    expect(title).toMatch(/Hydrated SPA/i);
    expect(hints.some((hint) => hint === "next" || hint === "react")).toBe(
      true,
    );
    await context.close();
  }, 60_000);

  it("dismisses cookie banners before evidence collection", async ({
    skip,
  }) => {
    if (!browserAvailable) skip();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
    const page = await context.newPage();
    const logger = createScanLogger("fixture-cookies", "desktop");

    await navigateToScanUrl(page, `${server.baseUrl}/cookies`, logger);
    const result = await dismissBlockingOverlays(page, logger);
    const bannerCount = await page.locator("#cookie-banner").count();

    expect(result.dismissed.length + result.hidden.length).toBeGreaterThan(0);
    expect(bannerCount).toBe(0);
    await context.close();
  }, 60_000);

  it("follows redirects and captures the final page", async ({ skip }) => {
    if (!browserAvailable) skip();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
    const page = await context.newPage();
    const logger = createScanLogger("fixture-redirect", "desktop");

    const nav = await navigateToScanUrl(
      page,
      `${server.baseUrl}/redirect`,
      logger,
    );
    expect(nav.redirected).toBe(true);
    expect(nav.finalUrl).toContain("/redirect-target");
    expect(await page.locator("h1").textContent()).toMatch(/Redirected/i);
    await context.close();
  }, 60_000);

  it("isolates viewport failures without aborting sibling captures", async ({
    skip,
  }) => {
    if (!browserAvailable) skip();
    const desktop = await captureViewportIsolated(
      browser,
      `${server.baseUrl}/static`,
      "desktop",
      1440,
      900,
      [],
    );
    const mobile = await captureViewportIsolated(
      browser,
      `${server.baseUrl}/static`,
      "mobile",
      390,
      844,
      [],
    );

    expect(desktop.ok).toBe(true);
    expect(mobile.ok).toBe(true);
    if (desktop.ok && mobile.ok) {
      expect(desktop.capture.screenshot.startsWith("data:image/png")).toBe(
        true,
      );
      expect(mobile.capture.size.width).toBe(390);
      expect(desktop.diagnostics.stages.length).toBeGreaterThan(0);
    }
  }, 90_000);

  it("runPlaywrightScan returns a completed report for fixture sites", async ({
    skip,
  }) => {
    if (!browserAvailable) skip();
    process.env.UXRADAR_ALLOW_LOCAL_SCAN = "1";
    const scan = await runPlaywrightScan(`${server.baseUrl}/cookies`);
    expect(scan.status).toBe("completed");
    expect(scan.captures.length).toBeGreaterThanOrEqual(1);
    expect(
      scan.captureDiagnostics.overlaysDismissed?.length ?? 0,
    ).toBeGreaterThan(0);
  }, 120_000);
});

describe.runIf(RUN_LIVE)("live public site smoke (opt-in)", () => {
  const targets = [
    "https://example.com",
    "https://www.wikipedia.org",
  ];

  for (const target of targets) {
    it(`scans ${target}`, async () => {
      const scan = await runPlaywrightScan(target);
      expect(scan.status).toBe("completed");
      expect(scan.captures.length).toBeGreaterThanOrEqual(1);
    }, 180_000);
  }
});
