import type { Page } from "playwright";
import type { ScanLogger } from "./logger";
import {
  CONSENT_ACTION_SELECTORS,
  OVERLAY_ROOT_SELECTORS,
} from "./selectors";

export type OverlayDismissalResult = {
  dismissed: string[];
  hidden: string[];
  warnings: string[];
};

async function tryClickSelector(
  page: Page,
  selector: string,
): Promise<boolean> {
  const locator = page.locator(selector).first();
  const count = await locator.count();
  if (count === 0) return false;

  try {
    const visible = await locator.isVisible({ timeout: 400 });
    if (!visible) return false;
    await locator.click({ timeout: 1_200, force: false });
    return true;
  } catch {
    try {
      await locator.click({ timeout: 800, force: true });
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Attempt to clear cookie banners, consent dialogs, install prompts, and
 * generic dismissible overlays without site-specific logic.
 */
export async function dismissBlockingOverlays(
  page: Page,
  logger: ScanLogger,
): Promise<OverlayDismissalResult> {
  logger.stage("overlays", "started");
  const dismissed: string[] = [];
  const hidden: string[] = [];
  const warnings: string[] = [];

  // Escape often closes drawers / lightboxes.
  try {
    await page.keyboard.press("Escape");
  } catch {
    // ignore
  }

  for (const selector of CONSENT_ACTION_SELECTORS) {
    const clicked = await tryClickSelector(page, selector);
    if (clicked) {
      dismissed.push(selector);
      await page.waitForTimeout(250);
    }
  }

  // Hide remaining high-coverage overlays that still block the page.
  const hideResult = await page.evaluate((overlaySelectors) => {
    const hiddenLocal: string[] = [];
    const warningsLocal: string[] = [];
    const viewportArea = Math.max(window.innerWidth * window.innerHeight, 1);

    const candidates = new Set<Element>();
    for (const selector of overlaySelectors) {
      document.querySelectorAll(selector).forEach((el) => candidates.add(el));
    }

    // Also consider fixed/sticky high z-index layers covering most of the viewport.
    document.querySelectorAll("body *").forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.position !== "fixed" && style.position !== "sticky") return;
      const z = Number.parseInt(style.zIndex || "0", 10);
      if (!Number.isFinite(z) || z < 100) return;
      const rect = el.getBoundingClientRect();
      const area = Math.max(rect.width, 0) * Math.max(rect.height, 0);
      if (area / viewportArea < 0.35) return;
      candidates.add(el);
    });

    for (const el of candidates) {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const area = Math.max(rect.width, 0) * Math.max(rect.height, 0);
      if (area / viewportArea < 0.2) continue;
      if (style.display === "none" || style.visibility === "hidden") continue;

      // Never hide the main document landmarks.
      const tag = el.tagName.toLowerCase();
      if (tag === "main" || tag === "html" || tag === "body") continue;
      if (el.id === "__next" || el.id === "root" || el.id === "app") continue;

      const text = (el.textContent ?? "").toLowerCase();
      const looksLikeGate =
        /log in|sign in|subscribe|newsletter|cookie|consent|privacy|install app|download the app|age/i.test(
          text,
        );
      const looksLikeDialog =
        el.getAttribute("role") === "dialog" ||
        el.getAttribute("aria-modal") === "true";

      if (!looksLikeGate && !looksLikeDialog && area / viewportArea < 0.45) {
        continue;
      }

      (el as HTMLElement).style.setProperty("display", "none", "important");
      (el as HTMLElement).style.setProperty("visibility", "hidden", "important");
      (el as HTMLElement).style.setProperty("pointer-events", "none", "important");
      hiddenLocal.push(
        el.id
          ? `#${el.id}`
          : el.className
            ? `${tag}.${String(el.className).toString().split(/\s+/).slice(0, 2).join(".")}`
            : tag,
      );
    }

    // Unlock scroll if a modal left body locked.
    document.documentElement.style.removeProperty("overflow");
    document.body?.style.removeProperty("overflow");
    document.documentElement.classList.remove("no-scroll", "overflow-hidden");
    document.body?.classList.remove("no-scroll", "overflow-hidden");

    if (hiddenLocal.length > 0) {
      warningsLocal.push(
        `Hid ${hiddenLocal.length} blocking overlay(s) after consent click attempts.`,
      );
    }

    return { hiddenLocal, warningsLocal };
  }, [...OVERLAY_ROOT_SELECTORS]);

  hidden.push(...hideResult.hiddenLocal);
  warnings.push(...hideResult.warningsLocal);

  logger.stage("overlays", "completed", {
    dismissed: dismissed.length,
    hidden: hidden.length,
  });

  return { dismissed, hidden, warnings };
}
