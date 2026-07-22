import "server-only";

import AxeBuilder from "@axe-core/playwright";
import type { Page } from "playwright";
import type {
  AccessibilityScanResult,
  AxeViolationSnapshot,
} from "@/core/evidence/types";

function mapViolations(
  violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"],
): AxeViolationSnapshot[] {
  return violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact ?? null,
    description: violation.description,
    help: violation.help,
    helpUrl: violation.helpUrl,
    tags: violation.tags,
    nodes: violation.nodes.map((node) => ({
      html: node.html,
      target: node.target.map(String),
      failureSummary: node.failureSummary ?? null,
    })),
  }));
}

export async function runAccessibilityScan(
  page: Page,
): Promise<AccessibilityScanResult> {
  try {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    return {
      status: "completed",
      violations: mapViolations(results.violations),
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Accessibility scan failed";

    return {
      status: "failed",
      error: message,
      violations: [],
    };
  }
}
