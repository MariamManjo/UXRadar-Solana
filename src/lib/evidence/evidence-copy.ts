import type { Evidence, Finding } from "@/core/evidence/types";
import { getFindingVisualEvidence } from "@/core/evidence/types";
import { limitWords } from "@/core/narrative/limit-words";

const VIEWPORT_WIDTHS: Record<Evidence["viewport"], number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

function formatViewportLabel(viewport: Evidence["viewport"]): string {
  const label = viewport.charAt(0).toUpperCase() + viewport.slice(1);
  return `${label} · ${VIEWPORT_WIDTHS[viewport]}px`;
}

export function formatFindingViewport(finding: Finding): string {
  const viewport =
    finding.viewport ??
    getFindingVisualEvidence(finding)[0]?.viewport ??
    "desktop";
  return formatViewportLabel(viewport);
}

export function buildCollapsedEvidenceSummary(finding: Finding): string {
  const primary = getFindingVisualEvidence(finding)[0];
  if (!primary) return finding.recommendation;

  const text = primary.textContent?.trim();
  if (text && text.length >= 3) {
    return text.replace(/\.\s*see highlighted area in screenshot\.?/i, "").trim();
  }

  return finding.problem ?? finding.evidence.whatSupports ?? finding.recommendation;
}

export function buildFindingSummaryLine(finding: Finding): string {
  if (finding.problem) {
    return limitWords(finding.problem, 60);
  }

  const primary = getFindingVisualEvidence(finding)[0];
  const text = primary?.textContent?.trim();
  if (text && text.length >= 3 && !looksTechnical(text)) {
    return limitWords(text.endsWith(".") ? text : `${text}.`, 60);
  }

  return limitWords(finding.title, 60);
}

export function buildFindingImpactLine(finding: Finding): string {
  const parts = [finding.whyItMatters, finding.businessImpact].filter(Boolean);
  if (parts.length > 0) {
    return limitWords(parts.join(" "), 60);
  }
  return limitWords(finding.businessImpact, 60);
}

export function buildFindingFixLine(finding: Finding): string {
  return limitWords(finding.recommendation, 60);
}

export function buildWhyFlaggedSentence(finding: Finding): string {
  if (finding.problem) {
    const parts = [finding.problem];
    if (finding.whyItMatters) parts.push(finding.whyItMatters);
    return parts.join(" ");
  }

  const primary = getFindingVisualEvidence(finding)[0];
  if (!primary) {
    return finding.evidence.whyDetected || finding.recommendation;
  }

  const text = primary.textContent?.trim();
  if (text && text.length > 8 && !looksTechnical(text)) {
    return text.endsWith(".") ? text : `${text}.`;
  }

  return finding.recommendation;
}

function looksTechnical(text: string): boolean {
  return (
    /\d+×\d+px/i.test(text) ||
    /below the recommended/i.test(text) ||
    /flagged against/i.test(text) ||
    /primary-style ctas/i.test(text)
  );
}
