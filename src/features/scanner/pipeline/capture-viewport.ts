import type { Browser, Page } from "playwright";
import { runAccessibilityScan } from "@/core/evidence/accessibility-scanner";
import { collectDomEvidence } from "@/core/evidence/dom-collector";
import { analyzePageStructure } from "@/core/page-structure/analyzer";
import type { CaptureDiagnostics } from "@/core/page-structure/types";
import type {
  AccessibilityScanResult,
  DomElementSnapshot,
} from "@/core/evidence/types";
import type {
  ComponentMap,
  PageMetadata,
  ScanError,
  ViewportCapture,
  ViewportName,
  WebsiteScan,
} from "@/features/scanner/types";
import {
  createEmptyPipelineDiagnostics,
  createScanLogger,
  type PipelineDiagnostics,
} from "./logger";
import { navigateToScanUrl } from "./navigate";
import { dismissBlockingOverlays } from "./overlays";
import { withRetry } from "./retry";
import { warmScrollAndReset } from "./scroll-warmup";
import {
  ensurePageIdentity,
  readPageIdentity,
  stabilizePage,
} from "./stabilize";

const MOBILE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

export type ViewportCaptureResult = {
  ok: true;
  capture: ViewportCapture;
  metadata?: PageMetadata;
  html?: string;
  componentMap?: ComponentMap;
  domElements?: DomElementSnapshot[];
  accessibilityScan?: AccessibilityScanResult;
  pageStructure?: WebsiteScan["pageStructure"];
  diagnostics: PipelineDiagnostics;
};

export type ViewportCaptureFailure = {
  ok: false;
  viewport: ViewportName;
  error: string;
  diagnostics: PipelineDiagnostics;
};

function attachErrorListeners(page: Page, errors: ScanError[]): void {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    errors.push({
      type: "console",
      message: msg.text().slice(0, 500),
      timestamp: new Date().toISOString(),
    });
  });

  page.on("pageerror", (error) => {
    errors.push({
      type: "console",
      message: error.message.slice(0, 500),
      timestamp: new Date().toISOString(),
    });
  });

  page.on("requestfailed", (request) => {
    const failure = request.failure();
    errors.push({
      type: "network",
      message: (failure?.errorText ?? "Request failed").slice(0, 300),
      url: request.url().slice(0, 300),
      timestamp: new Date().toISOString(),
    });
  });
}

async function extractMetadata(
  page: Page,
  requestedUrl: string,
): Promise<PageMetadata> {
  return page.evaluate((inputUrl) => {
    const description =
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute("content") ?? null;

    return {
      title: document.title || "",
      description,
      url: inputUrl,
      finalUrl: window.location.href,
    };
  }, requestedUrl);
}

async function extractComponentMap(page: Page): Promise<ComponentMap> {
  return page.evaluate(() => {
    const isVisible = (element: Element): boolean => {
      const style = window.getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        return false;
      }
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    const headings = Array.from(
      document.querySelectorAll("h1, h2, h3, h4, h5, h6"),
    )
      .filter(isVisible)
      .map((heading) => ({
        level: Number.parseInt(heading.tagName.replace("H", ""), 10),
        text: (heading.textContent ?? "").trim().slice(0, 300),
      }))
      .filter((heading) => heading.text.length > 0);

    const buttons = Array.from(
      document.querySelectorAll(
        'button, [role="button"], input[type="submit"], input[type="button"], a[class*="btn"], a[class*="button"]',
      ),
    )
      .filter(isVisible)
      .slice(0, 40)
      .map((element, index) => {
        const text =
          (element.textContent ?? "").trim() ||
          element.getAttribute("aria-label") ||
          element.getAttribute("value") ||
          "";
        const href =
          element instanceof HTMLAnchorElement ? element.href : null;
        const type =
          element instanceof HTMLInputElement ? element.type : null;
        const tag = element.tagName.toLowerCase();
        const id = element.id ? `#${element.id}` : "";
        const classes = Array.from(element.classList).slice(0, 2).join(".");
        const selector = id
          ? `${tag}${id}`
          : classes
            ? `${tag}.${classes}`
            : `${tag}[data-uxr-btn="${index}"]`;

        return {
          text: text.slice(0, 120),
          type,
          href,
          selector,
        };
      });

    const navigationLinks = Array.from(
      document.querySelectorAll("nav a[href]"),
    )
      .filter(isVisible)
      .map((anchor) => ({
        text: (anchor.textContent ?? "").trim().slice(0, 120),
        href: anchor.getAttribute("href") ?? "",
      }))
      .filter((link) => link.text.length > 0)
      .slice(0, 50);

    const visibleText = (document.body?.innerText ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 12_000);

    return { headings, buttons, navigationLinks, visibleText };
  });
}

async function takeDeterministicScreenshot(page: Page): Promise<Buffer> {
  // Ensure origin before shot — independent of prior scroll/DOM interactions.
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  });

  return withRetry(
    async () =>
      page.screenshot({
        type: "png",
        fullPage: true,
        animations: "disabled",
        caret: "hide",
      }),
    { attempts: 2, baseDelayMs: 300 },
  );
}

/**
 * Fully isolated viewport capture: fresh context, stabilize, dismiss overlays,
 * warm scroll, reset, screenshot, then collect evidence. Failures soft-catch
 * so other viewports can still succeed.
 */
export async function captureViewportIsolated(
  browser: Browser,
  url: string,
  viewport: ViewportName,
  width: number,
  height: number,
  errors: ScanError[],
): Promise<ViewportCaptureResult | ViewportCaptureFailure> {
  const logger = createScanLogger(`viewport-${viewport}`, viewport);
  const diagnostics = createEmptyPipelineDiagnostics(url);
  let retries = 0;

  const context = await browser.newContext({
    viewport: { width, height },
    userAgent: viewport === "mobile" ? MOBILE_USER_AGENT : undefined,
    deviceScaleFactor: viewport === "mobile" ? 3 : 1,
    isMobile: viewport === "mobile",
    hasTouch: viewport === "mobile",
    javaScriptEnabled: true,
    bypassCSP: false,
    // Reduce non-determinism from locale/timezone when possible.
    locale: "en-US",
    timezoneId: "UTC",
    colorScheme: "light",
  });

  const page = await context.newPage();
  attachErrorListeners(page, errors);

  try {
    logger.stage("viewport_capture", "started", { url, width, height });

    const navigation = await navigateToScanUrl(page, url, logger);
    diagnostics.finalUrl = navigation.finalUrl;
    diagnostics.retries += Math.max(0, navigation.attempts - 1);
    retries += Math.max(0, navigation.attempts - 1);

    const identity = await readPageIdentity(page);
    diagnostics.pageIdentity = identity;

    const overlayResult = await dismissBlockingOverlays(page, logger);
    diagnostics.overlaysDismissed = [
      ...overlayResult.dismissed,
      ...overlayResult.hidden.map((item) => `hidden:${item}`),
    ];
    diagnostics.captureWarnings.push(...overlayResult.warnings);

    // Re-stabilize after overlay DOM changes.
    const afterOverlay = await stabilizePage(page, logger);
    diagnostics.frameworkHints = afterOverlay.frameworkHints;
    diagnostics.visualStabilityMs = afterOverlay.visualStabilityMs;

    const scrollDiagnostics = await warmScrollAndReset(page, logger);
    mergeCaptureDiagnostics(diagnostics, scrollDiagnostics);

    const identityCheck = await ensurePageIdentity(
      page,
      identity,
      navigation.finalUrl,
      logger,
    );
    if (identityCheck.recovered) {
      diagnostics.navigationRecoveries += 1;
      diagnostics.pageIdentity = identityCheck.identity;
      // Re-run critical prep after recovery.
      await dismissBlockingOverlays(page, logger);
      await warmScrollAndReset(page, logger);
    }

    const imageSize = await page.evaluate(() => {
      const root = document.documentElement;
      const body = document.body;
      return {
        width: Math.round(root.scrollWidth),
        height: Math.round(
          Math.max(root.scrollHeight, body?.scrollHeight ?? 0),
        ),
      };
    });

    const screenshotBuffer = await takeDeterministicScreenshot(page);
    const capture: ViewportCapture = {
      viewport,
      size: { width, height },
      imageSize,
      screenshot: `data:image/png;base64,${screenshotBuffer.toString("base64")}`,
      capturedAt: new Date().toISOString(),
    };

    // Collect evidence only if identity still matches post-screenshot.
    const postIdentity = await readPageIdentity(page);
    if (postIdentity.split("::")[0] !== diagnostics.pageIdentity.split("::")[0]) {
      diagnostics.captureWarnings.push(
        "Page identity changed after screenshot; DOM evidence may be skipped.",
      );
      logger.warn("stale_dom_guard", {
        before: diagnostics.pageIdentity,
        after: postIdentity,
      });
    }

    let domElements: DomElementSnapshot[] | undefined;
    try {
      domElements = await collectDomEvidence(page, viewport);
    } catch (error) {
      errors.push({
        type: "navigation",
        message: `${viewport}: DOM evidence failed: ${
          error instanceof Error ? error.message : "unknown"
        }`,
        timestamp: new Date().toISOString(),
      });
      logger.warn("dom_evidence_failed", {
        detail: error instanceof Error ? error.message : String(error),
      });
    }

    let accessibilityScan: AccessibilityScanResult | undefined;
    if (viewport === "desktop" || viewport === "mobile") {
      try {
        accessibilityScan = await runAccessibilityScan(page);
        if (accessibilityScan.status === "failed" && accessibilityScan.error) {
          errors.push({
            type: "navigation",
            message: `Accessibility scan (${viewport}) failed: ${accessibilityScan.error}`,
            timestamp: new Date().toISOString(),
          });
        }
      } catch (error) {
        accessibilityScan = {
          status: "failed",
          error: error instanceof Error ? error.message : "axe failed",
          violations: [],
        };
      }
    }

    diagnostics.stages = logger.getStages();
    diagnostics.retries = retries;

    if (viewport === "desktop") {
      let metadata: PageMetadata | undefined;
      let html: string | undefined;
      let componentMap: ComponentMap | undefined;
      let pageStructure: WebsiteScan["pageStructure"] | undefined;

      try {
        metadata = await extractMetadata(page, url);
      } catch (error) {
        logger.warn("metadata_failed", {
          detail: error instanceof Error ? error.message : String(error),
        });
      }
      try {
        html = await page.content();
      } catch {
        html = "";
      }
      try {
        componentMap = await extractComponentMap(page);
      } catch (error) {
        logger.warn("component_map_failed", {
          detail: error instanceof Error ? error.message : String(error),
        });
      }
      try {
        pageStructure = await analyzePageStructure(page);
      } catch (error) {
        logger.warn("page_structure_failed", {
          detail: error instanceof Error ? error.message : String(error),
        });
      }

      logger.stage("viewport_capture", "completed");
      return {
        ok: true,
        capture,
        metadata,
        html,
        componentMap,
        domElements,
        accessibilityScan,
        pageStructure,
        diagnostics,
      };
    }

    logger.stage("viewport_capture", "completed");
    return {
      ok: true,
      capture,
      domElements,
      accessibilityScan,
      diagnostics,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Viewport capture failed";
    errors.push({
      type: "navigation",
      message: `${viewport}: ${message}`,
      url,
      timestamp: new Date().toISOString(),
    });
    diagnostics.stages = logger.getStages();
    diagnostics.captureWarnings.push(message);
    logger.stage("viewport_capture", "failed", { detail: message });

    return {
      ok: false,
      viewport,
      error: message,
      diagnostics,
    };
  } finally {
    await context.close().catch(() => undefined);
  }
}

function mergeCaptureDiagnostics(
  target: PipelineDiagnostics,
  source: CaptureDiagnostics,
): void {
  target.lazyImagesTriggered = source.lazyImagesTriggered;
  target.scrollDepthPx = source.scrollDepthPx;
  target.hasStickyHeader = source.hasStickyHeader;
  target.hasInfiniteScroll = source.hasInfiniteScroll;
  target.preScrollHeight = source.preScrollHeight;
  target.postScrollHeight = source.postScrollHeight;
  target.captureWarnings.push(...source.captureWarnings);
}
