import type { Page } from "playwright";
import type { CaptureDiagnostics } from "@/core/page-structure/types";

const SCROLL_STEP_PX = 500;
const SCROLL_PAUSE_MS = 120;
const MAX_SCROLL_STEPS = 40;

export async function preparePageForCapture(
  page: Page,
): Promise<CaptureDiagnostics> {
  const warnings: string[] = [];

  const preMetrics = await page.evaluate(() => ({
    height: Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    ),
    hasStickyHeader: Array.from(
      document.querySelectorAll("header, nav, [class*='sticky'], [class*='fixed']"),
    ).some((element) => {
      const style = window.getComputedStyle(element);
      return (
        style.position === "fixed" ||
        style.position === "sticky" ||
        /sticky|fixed/i.test(style.cssText)
      );
    }),
  }));

  const lazyBefore = await page.evaluate(
    () =>
      Array.from(document.images).filter((img) => img.loading === "lazy").length,
  );

  let scrollDepthPx = 0;
  for (let step = 0; step < MAX_SCROLL_STEPS; step += 1) {
    const atBottom = await page.evaluate((stepPx) => {
      const scrollY = window.scrollY;
      const maxScroll =
        Math.max(
          document.documentElement.scrollHeight,
          document.body?.scrollHeight ?? 0,
        ) - window.innerHeight;
      window.scrollBy(0, stepPx);
      return scrollY >= maxScroll - 4;
    }, SCROLL_STEP_PX);

    scrollDepthPx += SCROLL_STEP_PX;
    await page.waitForTimeout(SCROLL_PAUSE_MS);
    if (atBottom) break;
  }

  await page.evaluate(async () => {
    const pending = Array.from(document.images).filter((img) => !img.complete);
    await Promise.all(
      pending.map(
        (img) =>
          new Promise<void>((resolve) => {
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
            setTimeout(resolve, 800);
          }),
      ),
    );
  });

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);

  const postMetrics = await page.evaluate(() => ({
    height: Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    ),
    lazyImages: Array.from(document.images).filter((img) => img.loading === "lazy")
      .length,
  }));

  const hasInfiniteScroll =
    postMetrics.height > preMetrics.height + 400 && scrollDepthPx > 1500;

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

  const lazyImagesTriggered = Math.max(0, lazyBefore - postMetrics.lazyImages);

  return {
    lazyImagesTriggered,
    scrollDepthPx,
    hasStickyHeader: preMetrics.hasStickyHeader,
    hasInfiniteScroll,
    preScrollHeight: preMetrics.height,
    postScrollHeight: postMetrics.height,
    captureWarnings: warnings,
  };
}
