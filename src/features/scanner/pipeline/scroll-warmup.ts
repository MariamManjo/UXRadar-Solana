import type { Page } from "playwright";
import type { CaptureDiagnostics } from "@/core/page-structure/types";
import type { ScanLogger } from "./logger";
import { waitForVisualStability } from "./stabilize";

const SCROLL_STEP_PX = 600;
const SCROLL_PAUSE_MS = 180;
const MAX_SCROLL_STEPS = 30;
const INFINITE_SCROLL_GROWTH_PX = 500;

/**
 * Trigger lazy media / virtualized rows, then reset to the top so screenshots
 * always start from a deterministic viewport origin.
 */
export async function warmScrollAndReset(
  page: Page,
  logger: ScanLogger,
): Promise<CaptureDiagnostics> {
  logger.stage("scroll_warmup", "started");
  const warnings: string[] = [];

  const preMetrics = await page.evaluate(() => ({
    height: Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    ),
    hasStickyHeader: Array.from(
      document.querySelectorAll(
        "header, nav, [class*='sticky'], [class*='fixed']",
      ),
    ).some((element) => {
      const style = window.getComputedStyle(element);
      return style.position === "fixed" || style.position === "sticky";
    }),
  }));

  const lazyBefore = await page.evaluate(
    () =>
      Array.from(document.images).filter((img) => img.loading === "lazy")
        .length,
  );

  let scrollDepthPx = 0;
  let previousHeight = preMetrics.height;

  for (let step = 0; step < MAX_SCROLL_STEPS; step += 1) {
    const status = await page.evaluate((stepPx) => {
      const maxScroll =
        Math.max(
          document.documentElement.scrollHeight,
          document.body?.scrollHeight ?? 0,
        ) - window.innerHeight;
      const before = window.scrollY;
      window.scrollBy(0, stepPx);
      const after = window.scrollY;
      return {
        atBottom: after >= maxScroll - 4,
        moved: after > before + 1,
        height: Math.max(
          document.documentElement.scrollHeight,
          document.body?.scrollHeight ?? 0,
        ),
      };
    }, SCROLL_STEP_PX);

    scrollDepthPx += SCROLL_STEP_PX;
    await page.waitForTimeout(SCROLL_PAUSE_MS);

    // Stop early if height keeps exploding (infinite feed) after a few screens.
    if (
      status.height > previousHeight + INFINITE_SCROLL_GROWTH_PX &&
      scrollDepthPx > 2_400
    ) {
      warnings.push(
        "Infinite/virtualized scroll growth detected; capping warmup scroll.",
      );
      break;
    }
    previousHeight = status.height;

    if (status.atBottom || !status.moved) break;
  }

  // Give lazy images a bounded chance to load after warmup.
  await page.evaluate(async () => {
    const pending = Array.from(document.images).filter((img) => !img.complete);
    await Promise.all(
      pending.slice(0, 40).map(
        (img) =>
          new Promise<void>((resolve) => {
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
            setTimeout(resolve, 700);
          }),
      ),
    );
  });

  // Critical: always return to origin before screenshot / DOM evidence.
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body && (document.body.scrollTop = 0);
  });
  await waitForVisualStability(page, logger, {
    maxMs: 3_000,
    quietMs: 350,
  });

  // Verify scroll reset stuck (some sticky libs fight scrollTo).
  const scrollY = await page.evaluate(() => window.scrollY || window.pageYOffset);
  if (scrollY > 2) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    warnings.push("Scroll position required a second reset before capture.");
  }

  const postMetrics = await page.evaluate(() => ({
    height: Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    ),
    lazyImages: Array.from(document.images).filter((img) => img.loading === "lazy")
      .length,
  }));

  const hasInfiniteScroll =
    postMetrics.height > preMetrics.height + INFINITE_SCROLL_GROWTH_PX &&
    scrollDepthPx > 1_500;

  if (hasInfiniteScroll) {
    warnings.push(
      "Page height grew significantly while scrolling; capture may be incomplete.",
    );
  }
  if (preMetrics.hasStickyHeader) {
    warnings.push(
      "Sticky or fixed header detected; full-page stitch may show header artifacts.",
    );
  }

  const diagnostics: CaptureDiagnostics = {
    lazyImagesTriggered: Math.max(0, lazyBefore - postMetrics.lazyImages),
    scrollDepthPx,
    hasStickyHeader: preMetrics.hasStickyHeader,
    hasInfiniteScroll,
    preScrollHeight: preMetrics.height,
    postScrollHeight: postMetrics.height,
    captureWarnings: warnings,
  };

  logger.stage("scroll_warmup", "completed", {
    scrollDepthPx,
    hasInfiniteScroll,
  });

  return diagnostics;
}
