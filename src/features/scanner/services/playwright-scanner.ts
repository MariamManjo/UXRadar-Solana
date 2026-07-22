import {
  chromium,
  type Browser,
  type Page,
  type Request,
  type Response,
} from "playwright";
import { runAccessibilityScan } from "@/core/evidence/accessibility-scanner";
import { collectDomEvidence } from "@/core/evidence/dom-collector";
import { preparePageForCapture } from "@/core/capture/prepare";
import { analyzePageStructure } from "@/core/page-structure/analyzer";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";
import type {
  AccessibilityScanResult,
  AxeViolationSnapshot,
  DomElementSnapshot,
} from "@/core/evidence/types";
import type { CaptureDiagnostics } from "@/core/page-structure/types";
import type {
  ComponentMap,
  PageMetadata,
  ScanError,
  ViewportCapture,
  ViewportName,
  WebsiteScan,
} from "@/features/scanner/types";
import { SCAN_VIEWPORTS } from "@/features/scanner/types";
import { assertPublicHttpUrl } from "./url-guard";

const MOBILE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

const NAVIGATION_TIMEOUT_MS = 45_000;

function createScanId(): string {
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function attachErrorListeners(page: Page, errors: ScanError[]): void {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    errors.push({
      type: "console",
      message: msg.text(),
      timestamp: new Date().toISOString(),
    });
  });

  page.on("pageerror", (error) => {
    errors.push({
      type: "console",
      message: error.message,
      timestamp: new Date().toISOString(),
    });
  });

  page.on("requestfailed", (request: Request) => {
    const failure = request.failure();
    errors.push({
      type: "network",
      message: failure?.errorText ?? "Request failed",
      url: request.url(),
      timestamp: new Date().toISOString(),
    });
  });

  page.on("response", (response: Response) => {
    if (response.status() < 400) return;
    errors.push({
      type: "network",
      message: `HTTP ${response.status()} ${response.statusText()}`,
      url: response.url(),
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

    const buttonCandidates = Array.from(
      document.querySelectorAll(
        'button, [role="button"], input[type="submit"], input[type="button"], a[class*="btn"], a[class*="button"]',
      ),
    ).filter(isVisible);

    const buttons = buttonCandidates.slice(0, 40).map((element, index) => {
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

    return {
      headings,
      buttons,
      navigationLinks,
      visibleText,
    };
  });
}

async function captureViewport(
  browser: Browser,
  url: string,
  viewport: ViewportName,
  width: number,
  height: number,
  errors: ScanError[],
): Promise<{
  capture: ViewportCapture;
  metadata?: PageMetadata;
  html?: string;
  componentMap?: ComponentMap;
  domElements?: DomElementSnapshot[];
  accessibilityScan?: AccessibilityScanResult;
  pageStructure?: WebsiteScan["pageStructure"];
  captureDiagnostics?: CaptureDiagnostics;
}> {
  const context = await browser.newContext({
    viewport: { width, height },
    userAgent: viewport === "mobile" ? MOBILE_USER_AGENT : undefined,
    deviceScaleFactor: viewport === "mobile" ? 3 : 1,
    isMobile: viewport === "mobile",
    hasTouch: viewport === "mobile",
  });

  const page = await context.newPage();
  attachErrorListeners(page, errors);

  try {
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: NAVIGATION_TIMEOUT_MS,
    });

    await page.waitForTimeout(viewport === "mobile" ? 1200 : 800);

    const captureDiagnostics = await preparePageForCapture(page);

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

    const screenshotBuffer = await page.screenshot({
      type: "png",
      fullPage: true,
      animations: "disabled",
    });

    const capture: ViewportCapture = {
      viewport,
      size: { width, height },
      imageSize,
      screenshot: `data:image/png;base64,${screenshotBuffer.toString("base64")}`,
      capturedAt: new Date().toISOString(),
    };

    const domElements = await collectDomEvidence(page, viewport);

    let accessibilityScan: AccessibilityScanResult | undefined;
    if (viewport === "desktop" || viewport === "mobile") {
      accessibilityScan = await runAccessibilityScan(page);
      if (accessibilityScan.status === "failed" && accessibilityScan.error) {
        errors.push({
          type: "navigation",
          message: `Accessibility scan (${viewport}) failed: ${accessibilityScan.error}`,
          timestamp: new Date().toISOString(),
        });
      }
    }

    if (viewport === "desktop") {
      const metadata = await extractMetadata(page, url);
      const html = await page.content();
      const componentMap = await extractComponentMap(page);
      const pageStructure = await analyzePageStructure(page);

      return {
        capture,
        metadata,
        html,
        componentMap,
        domElements,
        accessibilityScan,
        pageStructure,
        captureDiagnostics,
      };
    }

    return { capture, domElements, accessibilityScan, captureDiagnostics };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Viewport capture failed";

    errors.push({
      type: "navigation",
      message: `${viewport}: ${message}`,
      url,
      timestamp: new Date().toISOString(),
    });

    throw error;
  } finally {
    await context.close();
  }
}

export async function runPlaywrightScan(inputUrl: string): Promise<WebsiteScan> {
  const url = assertPublicHttpUrl(inputUrl);
  const startedAt = new Date().toISOString();
  const id = createScanId();
  const errors: ScanError[] = [];

  let browser: Browser | null = null;

  try {
    browser = await chromium.launch({ headless: true });
    const captures: ViewportCapture[] = [];
    const domEvidence: WebsiteScan["domEvidence"] = [];
    const axeViolations: AxeViolationSnapshot[] = [];
    let accessibilityScan: AccessibilityScanResult = {
      status: "completed",
      violations: [],
    };

    let metadata: PageMetadata = {
      title: "",
      description: null,
      url,
      finalUrl: url,
    };
    let html = "";
    let componentMap: ComponentMap = {
      headings: [],
      buttons: [],
      navigationLinks: [],
      visibleText: "",
    };
    let pageStructure = EMPTY_PAGE_STRUCTURE;
    let captureDiagnostics = EMPTY_CAPTURE_DIAGNOSTICS;

    for (const config of SCAN_VIEWPORTS) {
      const result = await captureViewport(
        browser,
        url,
        config.viewport,
        config.width,
        config.height,
        errors,
      );

      captures.push(result.capture);

      if (result.domElements) {
        domEvidence.push({
          viewport: config.viewport,
          elements: result.domElements,
        });
      }
      if (result.accessibilityScan) {
        accessibilityScan = result.accessibilityScan;
        axeViolations.push(...result.accessibilityScan.violations);
      }

      if (result.metadata) metadata = result.metadata;
      if (result.html) html = result.html;
      if (result.componentMap) componentMap = result.componentMap;
      if (result.pageStructure) pageStructure = result.pageStructure;
      if (result.captureDiagnostics) captureDiagnostics = result.captureDiagnostics;
    }

    const hostname = new URL(metadata.finalUrl || url).hostname;
    const mergedAxe = dedupeAxeViolations(axeViolations);

    return {
      id,
      url,
      hostname,
      startedAt,
      completedAt: new Date().toISOString(),
      metadata,
      captures,
      html,
      componentMap,
      errors: dedupeErrors(errors),
      status: "completed",
      domEvidence,
      accessibilityScan: {
        ...accessibilityScan,
        violations: mergedAxe,
      },
      axeResults: mergedAxe,
      pageStructure,
      captureDiagnostics,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Website scan failed";
    const failureStack = error instanceof Error ? error.stack : undefined;

    if (failureStack) {
      errors.push({
        type: "navigation",
        message: failureStack,
        timestamp: new Date().toISOString(),
      });
    }

    return {
      id,
      url,
      hostname: safeHostname(url),
      startedAt,
      completedAt: new Date().toISOString(),
      metadata: {
        title: "",
        description: null,
        url,
        finalUrl: url,
      },
      captures: [],
      html: "",
      componentMap: {
        headings: [],
        buttons: [],
        navigationLinks: [],
        visibleText: "",
      },
      errors: dedupeErrors(errors),
      status: "failed",
      failureReason: message,
      failureStack,
      domEvidence: [],
      accessibilityScan: {
        status: "failed",
        error: message,
        violations: [],
      },
      axeResults: [],
      pageStructure: EMPTY_PAGE_STRUCTURE,
      captureDiagnostics: EMPTY_CAPTURE_DIAGNOSTICS,
    };
  } finally {
    if (browser) await browser.close();
  }
}

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function dedupeAxeViolations(
  violations: AxeViolationSnapshot[],
): AxeViolationSnapshot[] {
  const seen = new Set<string>();
  return violations.filter((violation) => {
    const key = `${violation.id}:${violation.nodes[0]?.target.join("|") ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dedupeErrors(errors: ScanError[]): ScanError[] {
  const seen = new Set<string>();
  return errors.filter((error) => {
    const key = `${error.type}:${error.message}:${error.url ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
