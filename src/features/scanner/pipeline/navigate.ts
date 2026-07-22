import type { Page } from "playwright";
import type { ScanLogger } from "./logger";
import { withRetry } from "./retry";
import { stabilizePage } from "./stabilize";

const NAVIGATION_TIMEOUT_MS = 45_000;

export type NavigationResult = {
  finalUrl: string;
  redirected: boolean;
  attempts: number;
};

/**
 * Navigate with redirect awareness and transient retries.
 * Uses domcontentloaded first (SPA-friendly), then stabilization.
 */
export async function navigateToScanUrl(
  page: Page,
  url: string,
  logger: ScanLogger,
): Promise<NavigationResult> {
  logger.stage("navigate", "started", { url });

  let attempts = 0;
  await withRetry(
    async (attempt) => {
      attempts = attempt;
      logger.stage("navigate", "started", { attempt, url });
      const response = await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: NAVIGATION_TIMEOUT_MS,
      });

      if (response && response.status() >= 400 && response.status() < 600) {
        // Soft fail for 404/5xx on main document — still allow capture for diagnostics.
        logger.warn("main_document_http_error", {
          status: response.status(),
          url: response.url(),
        });
      }
    },
    {
      attempts: 3,
      baseDelayMs: 500,
      onRetry: (error, attempt) => {
        logger.stage("navigate", "retried", {
          attempt,
          detail: error instanceof Error ? error.message : String(error),
        });
      },
    },
  );

  await stabilizePage(page, logger);

  const finalUrl = page.url();
  const redirected = normalizeForCompare(finalUrl) !== normalizeForCompare(url);

  logger.stage("navigate", "completed", { finalUrl, redirected, attempts });

  return { finalUrl, redirected, attempts };
}

function normalizeForCompare(value: string): string {
  try {
    const parsed = new URL(value);
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return value;
  }
}
