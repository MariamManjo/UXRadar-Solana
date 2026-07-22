import type { Page } from "playwright";
import type { CaptureDiagnostics } from "@/core/page-structure/types";
import { createScanLogger } from "@/features/scanner/pipeline/logger";
import { warmScrollAndReset } from "@/features/scanner/pipeline/scroll-warmup";

/**
 * Back-compat entry used by older call sites.
 * Prefer the full viewport pipeline in `capture-viewport.ts`.
 */
export async function preparePageForCapture(
  page: Page,
): Promise<CaptureDiagnostics> {
  const logger = createScanLogger("prepare-capture");
  return warmScrollAndReset(page, logger);
}
