import type { Page } from "playwright";
import type { FrameworkHint, ScanLogger } from "./logger";
import {
  SPA_ROOT_SELECTORS,
  SKELETON_SELECTORS,
} from "./selectors";

const NETWORK_IDLE_TIMEOUT_MS = 8_000;
const STABILITY_WINDOW_MS = 600;
const STABILITY_POLL_MS = 150;
const STABILITY_MAX_MS = 8_000;
const SKELETON_MAX_MS = 4_000;

export async function detectFrameworkHints(page: Page): Promise<FrameworkHint[]> {
  return page.evaluate((spaRoots) => {
    const hints = new Set<string>();
    const html = document.documentElement.innerHTML.slice(0, 50_000);
    const scripts = Array.from(document.scripts)
      .map((script) => script.src || script.textContent || "")
      .join("\n")
      .slice(0, 50_000);

    if (
      document.getElementById("__NEXT_DATA__") ||
      document.getElementById("__next") ||
      /__NEXT_DATA__|\/_next\//.test(html + scripts)
    ) {
      hints.add("next");
      hints.add("react");
    }
    if (/remix|__remix/i.test(html + scripts)) {
      hints.add("remix");
      hints.add("react");
    }
    if (
      document.getElementById("__nuxt") ||
      /__NUXT__|nuxt/i.test(html + scripts)
    ) {
      hints.add("nuxt");
      hints.add("vue");
    }
    if (/ng-version|app-root|angular/i.test(html)) hints.add("angular");
    if (/data-svelte|svelte/i.test(html + scripts)) hints.add("svelte");
    if (
      document.querySelector("[data-reactroot], #root") ||
      /react(?:-dom)?(?:\.production|\.development)?(?:\.min)?\.js/i.test(scripts)
    ) {
      hints.add("react");
    }
    if (/vue(?:\.runtime)?(?:\.esm)?(?:\.min)?\.js/i.test(scripts)) {
      hints.add("vue");
    }

    const hasSpaRoot = spaRoots.some((selector) => {
      const el = document.querySelector(selector);
      return Boolean(el && el.childElementCount > 0);
    });
    if (hasSpaRoot && hints.size === 0) hints.add("unknown-spa");
    if (hints.size === 0) hints.add("static");

    return Array.from(hints) as FrameworkHint[];
  }, [...SPA_ROOT_SELECTORS]);
}

export async function readPageIdentity(page: Page): Promise<string> {
  return page.evaluate(() => {
    const canonical =
      document.querySelector('link[rel="canonical"]')?.getAttribute("href") ??
      "";
    return `${window.location.href}::${document.title}::${canonical}`;
  });
}

async function waitForNetworkQuiet(
  page: Page,
  logger: ScanLogger,
): Promise<void> {
  try {
    await page.waitForLoadState("networkidle", {
      timeout: NETWORK_IDLE_TIMEOUT_MS,
    });
  } catch {
    logger.warn("networkidle_timeout", {
      timeoutMs: NETWORK_IDLE_TIMEOUT_MS,
    });
    try {
      await page.waitForLoadState("load", { timeout: 3_000 });
    } catch {
      // Continue — some SPAs never fire a classic load/networkidle.
    }
  }
}

async function waitForSpaRoot(page: Page, logger: ScanLogger): Promise<void> {
  const deadline = Date.now() + 4_000;
  while (Date.now() < deadline) {
    const ready = await page.evaluate((spaRoots) => {
      for (const selector of spaRoots) {
        const el = document.querySelector(selector);
        if (el && (el.childElementCount > 0 || (el.textContent ?? "").trim())) {
          return true;
        }
      }
      // Static / SSR pages without SPA roots are considered ready.
      return !spaRoots.some((selector) => document.querySelector(selector));
    }, [...SPA_ROOT_SELECTORS]);

    if (ready) return;
    await page.waitForTimeout(150);
  }
  logger.warn("spa_root_wait_timeout");
}

async function waitForSkeletonsToSettle(
  page: Page,
  logger: ScanLogger,
): Promise<void> {
  const deadline = Date.now() + SKELETON_MAX_MS;
  let lastCount = Number.POSITIVE_INFINITY;

  while (Date.now() < deadline) {
    const count = await page.evaluate((selectors) => {
      return selectors.reduce((total, selector) => {
        return (
          total +
          Array.from(document.querySelectorAll(selector)).filter((el) => {
            const style = window.getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            return (
              style.display !== "none" &&
              style.visibility !== "hidden" &&
              rect.width > 0 &&
              rect.height > 0
            );
          }).length
        );
      }, 0);
    }, [...SKELETON_SELECTORS]);

    if (count === 0) return;
    if (count >= lastCount && count < 3) {
      // Stuck low-count skeletons (decorative) — proceed.
      logger.warn("skeleton_residual", { count });
      return;
    }
    lastCount = count;
    await page.waitForTimeout(200);
  }
  logger.warn("skeleton_wait_timeout");
}

/**
 * Wait until DOM mutations and layout size stabilize for a quiet window.
 * Prefer this over fixed sleeps for SPAs and animated shells.
 */
export async function waitForVisualStability(
  page: Page,
  logger: ScanLogger,
  options: { maxMs?: number; quietMs?: number } = {},
): Promise<number> {
  const maxMs = options.maxMs ?? STABILITY_MAX_MS;
  const quietMs = options.quietMs ?? STABILITY_WINDOW_MS;
  const started = Date.now();

  await page.evaluate(() => {
    const w = window as Window & {
      __uxrMutations?: number;
      __uxrObserver?: MutationObserver;
    };
    if (w.__uxrObserver) return;
    w.__uxrMutations = 0;
    w.__uxrObserver = new MutationObserver(() => {
      w.__uxrMutations = (w.__uxrMutations ?? 0) + 1;
    });
    w.__uxrObserver.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
  });

  let lastSignature = "";
  let quietStarted = Date.now();

  while (Date.now() - started < maxMs) {
    const signature = await page.evaluate(() => {
      const w = window as Window & { __uxrMutations?: number };
      const root = document.documentElement;
      const body = document.body;
      return [
        w.__uxrMutations ?? 0,
        root.scrollHeight,
        body?.scrollHeight ?? 0,
        root.clientHeight,
        document.readyState,
        document.querySelectorAll("*").length,
      ].join("|");
    });

    if (signature !== lastSignature) {
      lastSignature = signature;
      quietStarted = Date.now();
    } else if (Date.now() - quietStarted >= quietMs) {
      const elapsed = Date.now() - started;
      logger.stage("visual_stability", "completed", {
        detail: `quiet ${quietMs}ms after ${elapsed}ms`,
      });
      return elapsed;
    }

    await page.waitForTimeout(STABILITY_POLL_MS);
  }

  const elapsed = Date.now() - started;
  logger.warn("visual_stability_timeout", { elapsedMs: elapsed });
  return elapsed;
}

export async function stabilizePage(
  page: Page,
  logger: ScanLogger,
): Promise<{ frameworkHints: FrameworkHint[]; visualStabilityMs: number }> {
  logger.stage("stabilize", "started");

  await waitForNetworkQuiet(page, logger);
  await waitForSpaRoot(page, logger);
  await waitForSkeletonsToSettle(page, logger);

  const frameworkHints = await detectFrameworkHints(page);
  const visualStabilityMs = await waitForVisualStability(page, logger);

  logger.stage("stabilize", "completed", {
    frameworkHints,
    visualStabilityMs,
  });

  return { frameworkHints, visualStabilityMs };
}

/** Ensure we are still on the expected page; recover if navigation drifted. */
export async function ensurePageIdentity(
  page: Page,
  expectedIdentity: string,
  expectedUrl: string,
  logger: ScanLogger,
): Promise<{ identity: string; recovered: boolean }> {
  const current = await readPageIdentity(page);
  if (current === expectedIdentity) {
    return { identity: current, recovered: false };
  }

  // Same document path with hash/query churn is often client routing noise —
  // only recover when origin+pathname diverge or title emptied after overlay.
  const currentUrl = await page.url();
  let expectedPath = expectedUrl;
  let currentPath = currentUrl;
  try {
    expectedPath = new URL(expectedUrl).origin + new URL(expectedUrl).pathname;
    currentPath = new URL(currentUrl).origin + new URL(currentUrl).pathname;
  } catch {
    // keep raw
  }

  if (expectedPath === currentPath) {
    return { identity: current, recovered: false };
  }

  logger.warn("page_identity_drift", {
    expectedIdentity,
    current,
    expectedUrl,
    currentUrl,
  });

  await page.goto(expectedUrl, {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });
  await stabilizePage(page, logger);
  const identity = await readPageIdentity(page);
  return { identity, recovered: true };
}
