import { chromium, type Browser } from "playwright";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";
import type {
  AccessibilityScanResult,
  AxeViolationSnapshot,
} from "@/core/evidence/types";
import type {
  ComponentMap,
  PageMetadata,
  ScanError,
  ViewportCapture,
  WebsiteScan,
} from "@/features/scanner/types";
import { SCAN_VIEWPORTS } from "@/features/scanner/types";
import { captureViewportIsolated } from "../pipeline/capture-viewport";
import {
  createEmptyPipelineDiagnostics,
  createScanLogger,
  type PipelineDiagnostics,
} from "../pipeline/logger";
import { assertPublicHttpUrl } from "./url-guard";

function createScanId(): string {
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Production scan orchestrator.
 * - Fresh isolated context per viewport
 * - Continues after recoverable viewport failures
 * - Only marks the whole scan failed when zero viewports succeed
 */
export async function runPlaywrightScan(inputUrl: string): Promise<WebsiteScan> {
  const url = assertPublicHttpUrl(inputUrl);
  const startedAt = new Date().toISOString();
  const id = createScanId();
  const errors: ScanError[] = [];
  const logger = createScanLogger(id);

  let browser: Browser | null = null;

  try {
    logger.stage("scan", "started", { url });
    browser = await chromium.launch({
      headless: true,
      args: [
        "--disable-dev-shm-usage",
        "--no-sandbox",
        "--disable-gpu",
        "--font-render-hinting=none",
      ],
    });

    const captures: ViewportCapture[] = [];
    const domEvidence: WebsiteScan["domEvidence"] = [];
    const axeViolations: AxeViolationSnapshot[] = [];
    const viewportDiagnostics: PipelineDiagnostics[] = [];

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
    let captureDiagnostics: PipelineDiagnostics =
      createEmptyPipelineDiagnostics(url);

    for (const config of SCAN_VIEWPORTS) {
      logger.stage(`viewport_${config.viewport}`, "started");

      const result = await captureViewportIsolated(
        browser,
        url,
        config.viewport,
        config.width,
        config.height,
        errors,
      );

      if (!result.ok) {
        logger.stage(`viewport_${config.viewport}`, "failed", {
          detail: result.error,
        });
        viewportDiagnostics.push(result.diagnostics);
        // Continue — other viewports may still succeed.
        continue;
      }

      captures.push(result.capture);
      viewportDiagnostics.push(result.diagnostics);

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

      // Prefer desktop diagnostics as the primary summary; merge warnings.
      if (config.viewport === "desktop") {
        captureDiagnostics = result.diagnostics;
      } else {
        captureDiagnostics.captureWarnings.push(
          ...result.diagnostics.captureWarnings.map(
            (warning) => `[${config.viewport}] ${warning}`,
          ),
        );
        captureDiagnostics.overlaysDismissed.push(
          ...result.diagnostics.overlaysDismissed,
        );
        captureDiagnostics.navigationRecoveries +=
          result.diagnostics.navigationRecoveries;
        captureDiagnostics.retries += result.diagnostics.retries;
      }

      logger.stage(`viewport_${config.viewport}`, "completed");
    }

    if (captures.length === 0) {
      const reason =
        errors.find((error) => error.type === "navigation")?.message ??
        "All viewport captures failed.";
      logger.stage("scan", "failed", { detail: reason });

      return {
        id,
        url,
        hostname: safeHostname(url),
        startedAt,
        completedAt: new Date().toISOString(),
        metadata,
        captures: [],
        html: "",
        componentMap,
        errors: dedupeErrors(errors),
        status: "failed",
        failureReason: reason,
        domEvidence: [],
        accessibilityScan: {
          status: "failed",
          error: reason,
          violations: [],
        },
        axeResults: [],
        pageStructure: EMPTY_PAGE_STRUCTURE,
        captureDiagnostics: summarizeDiagnostics(
          captureDiagnostics,
          viewportDiagnostics,
          logger,
        ),
      };
    }

    const hostname = new URL(metadata.finalUrl || url).hostname;
    const mergedAxe = dedupeAxeViolations(axeViolations);
    const completedDiagnostics = summarizeDiagnostics(
      captureDiagnostics,
      viewportDiagnostics,
      logger,
    );

    if (captures.length < SCAN_VIEWPORTS.length) {
      completedDiagnostics.captureWarnings.push(
        `Partial scan: captured ${captures.length}/${SCAN_VIEWPORTS.length} viewports.`,
      );
    }

    logger.stage("scan", "completed", {
      captures: captures.length,
      errors: errors.length,
    });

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
      captureDiagnostics: completedDiagnostics,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Website scan failed";
    const failureStack = error instanceof Error ? error.stack : undefined;

    logger.stage("scan", "failed", { detail: message });

    if (failureStack) {
      errors.push({
        type: "navigation",
        message: failureStack.slice(0, 1000),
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
    if (browser) await browser.close().catch(() => undefined);
  }
}

function summarizeDiagnostics(
  primary: PipelineDiagnostics,
  all: PipelineDiagnostics[],
  logger: ReturnType<typeof createScanLogger>,
): PipelineDiagnostics {
  return {
    ...primary,
    stages: [...logger.getStages(), ...primary.stages],
    overlaysDismissed: dedupeStrings(
      all.flatMap((item) => item.overlaysDismissed),
    ),
    frameworkHints: dedupeFrameworkHints(
      all.flatMap((item) => item.frameworkHints),
    ),
    navigationRecoveries: all.reduce(
      (sum, item) => sum + item.navigationRecoveries,
      0,
    ),
    retries: all.reduce((sum, item) => sum + item.retries, 0),
    captureWarnings: dedupeStrings(all.flatMap((item) => item.captureWarnings)),
  };
}

function dedupeStrings(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function dedupeFrameworkHints(
  values: PipelineDiagnostics["frameworkHints"],
): PipelineDiagnostics["frameworkHints"] {
  return [...new Set(values)];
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
