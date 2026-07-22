import type { Evidence, Finding } from "@/core/evidence/types";
import { getFindingVisualEvidence } from "@/core/evidence/types";

export type NarrativeContext = {
  elementLabel: string | null;
  viewportLabel: string;
  ctaCount: number | null;
  navLinkCount: number | null;
  fontSize: string | null;
  tapWidth: number | null;
  tapHeight: number | null;
  axeRuleId: string | null;
};

const VIEWPORT_LABELS: Record<Evidence["viewport"], string> = {
  desktop: "desktop view",
  tablet: "tablet view",
  mobile: "mobile view",
};

export function quoteLabel(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return "this element";
  if (trimmed.length > 40) return "this text";
  return `“${trimmed}”`;
}

function looksTechnical(text: string): boolean {
  return (
    /\d+×\d+px/i.test(text) ||
    /wcag|aria|contrast ratio|must have|element's/i.test(text) ||
    /detected|measures|font size|line-height/i.test(text) ||
    /primary-style ctas/i.test(text) ||
    /nav links/i.test(text) ||
    /see highlighted/i.test(text)
  );
}

export function buildNarrativeContext(finding: Finding): NarrativeContext {
  const primary = getFindingVisualEvidence(finding)[0];
  const text = primary?.textContent ?? finding.evidence.whatSupports ?? "";

  const ctaMatch = text.match(/(\d+)\s+primary-style ctas/i);
  const navMatch = text.match(/(\d+)\s+nav links/i);

  let elementLabel: string | null = null;
  const rawLabel = primary?.textContent?.trim();
  if (rawLabel && !looksTechnical(rawLabel) && rawLabel.length <= 50) {
    elementLabel = rawLabel.replace(/\.\s*see highlighted.*/i, "").trim();
  }

  const axeRuleId = extractAxeRuleId(finding);

  return {
    elementLabel,
    viewportLabel: primary ? VIEWPORT_LABELS[primary.viewport] : "page view",
    ctaCount: ctaMatch ? Number.parseInt(ctaMatch[1], 10) : null,
    navLinkCount: navMatch ? Number.parseInt(navMatch[1], 10) : null,
    fontSize: primary?.computedStyles?.fontSize ?? null,
    tapWidth: primary?.boundingBox?.width ?? null,
    tapHeight: primary?.boundingBox?.height ?? null,
    axeRuleId,
  };
}

/** Resolve axe rule id from measurement (preferred) or finding id (legacy/new). */
export function extractAxeRuleId(finding: Finding): string | null {
  if (!finding.id.startsWith("finding-axe-")) {
    return null;
  }

  const measured = finding.measurement?.value;
  // Prefer axe rule ids stored as measurement strings (not numeric counts).
  if (
    typeof measured === "string" &&
    measured.trim() &&
    !/^\d+(\.\d+)?$/.test(measured.trim())
  ) {
    return measured.trim();
  }

  const rest = finding.id.slice("finding-axe-".length);
  // New format: finding-axe-{rule}__viewport__selector__fp__n0
  const fromSegments = rest.split("__")[0] ?? rest;
  // Legacy format: finding-axe-color-contrast-0
  return fromSegments.replace(/-n?\d+$/, "") || fromSegments;
}
