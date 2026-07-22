import type { WebsiteScan } from "@/features/scanner/types";
import type {
  AxeViolationSnapshot,
  DomElementSnapshot,
  Evidence,
  Finding,
  FindingEvidenceDetail,
  FindingHeuristic,
  FindingMeasurement,
  ViewportDomEvidence,
} from "@/core/evidence/types";
import type { PageClassification } from "@/features/goals/types";
import type {
  CaptureDiagnostics,
  PageStructureAnalysis,
} from "@/core/page-structure/types";
import { EMPTY_CAPTURE_DIAGNOSTICS, EMPTY_PAGE_STRUCTURE } from "@/core/page-structure/types";
import { buildFinding, screenshotIdForViewport } from "@/core/evidence/finding-builder";
import { cropScreenshot, getScreenshotForViewport } from "@/core/evidence/crop";
import { getRuleByFindingId, getRuleById } from "@/core/rules/registry";

export type RuleContext = {
  scan: WebsiteScan;
  domEvidence: ViewportDomEvidence[];
  axeViolations: AxeViolationSnapshot[];
  pageStructure: PageStructureAnalysis;
  captureDiagnostics: CaptureDiagnostics;
  classification: PageClassification;
  timestamp: string;
};

export function createRuleContext(
  scan: WebsiteScan,
  classification: PageClassification,
  timestamp: string,
): RuleContext {
  return {
    scan,
    domEvidence: scan.domEvidence,
    axeViolations: scan.axeResults,
    pageStructure: scan.pageStructure ?? EMPTY_PAGE_STRUCTURE,
    captureDiagnostics: scan.captureDiagnostics ?? EMPTY_CAPTURE_DIAGNOSTICS,
    classification,
    timestamp,
  };
}

export function createEvidence(
  partial: Omit<Evidence, "id" | "timestamp"> & { id?: string },
  timestamp: string,
): Evidence {
  return {
    ...partial,
    id: partial.id ?? `ev-${Math.random().toString(36).slice(2, 10)}`,
    timestamp,
  };
}

export function desktopElements(ctx: RuleContext): DomElementSnapshot[] {
  return (
    ctx.domEvidence.find((item) => item.viewport === "desktop")?.elements ?? []
  );
}

export function tabletElements(ctx: RuleContext): DomElementSnapshot[] {
  return (
    ctx.domEvidence.find((item) => item.viewport === "tablet")?.elements ?? []
  );
}

export function mobileElements(ctx: RuleContext): DomElementSnapshot[] {
  return (
    ctx.domEvidence.find((item) => item.viewport === "mobile")?.elements ?? []
  );
}

export function elementsForViewport(
  ctx: RuleContext,
  viewport: Evidence["viewport"],
): DomElementSnapshot[] {
  return (
    ctx.domEvidence.find((item) => item.viewport === viewport)?.elements ?? []
  );
}

export function attachScreenshot(
  ctx: RuleContext,
  evidence: Evidence,
  box: Evidence["boundingBox"],
  viewport: Evidence["viewport"],
): Evidence {
  const shot = getScreenshotForViewport(ctx.scan.captures, viewport);
  if (!shot || !box) {
    return { ...evidence, screenshot: shot?.screenshot ?? null };
  }
  return {
    ...evidence,
    screenshot: cropScreenshot(shot.screenshot, box, shot.width, shot.height),
  };
}

export type FindingDraft = {
  id?: string;
  ruleId?: string;
  title: string;
  severity: Finding["severity"];
  visualEvidence: Evidence[];
  viewport?: Evidence["viewport"];
  domSelector?: string | null;
  highlightedRegion?: Evidence["boundingBox"];
  measurement?: FindingMeasurement | null;
  heuristic?: FindingHeuristic | null;
  evidence?: FindingEvidenceDetail;
  limitation: string;
  recommendation: string;
  developerFix: string;
  businessImpact: string;
  hypothesisOnly?: boolean;
  confidenceOverride?: number;
};

export function finalizeFinding(ctx: RuleContext, draft: FindingDraft): Finding {
  const id = draft.id ?? `finding-${Math.random().toString(36).slice(2, 10)}`;
  const rule =
    (draft.ruleId ? getRuleById(draft.ruleId) : undefined) ??
    getRuleByFindingId(id);

  if (!rule) {
    throw new Error(`No registry rule found for finding id: ${id}`);
  }

  const primary = draft.visualEvidence[0];
  const viewport = draft.viewport ?? primary?.viewport ?? "desktop";
  const domSelector = draft.domSelector ?? primary?.selector ?? null;
  const highlightedRegion =
    draft.highlightedRegion ?? primary?.boundingBox ?? null;

  const evidenceDetail: FindingEvidenceDetail = draft.evidence ?? {
    whatSupports:
      primary?.textContent ??
      "DOM snapshot and screenshot crop of the highlighted region.",
    whyDetected:
      draft.measurement?.what ??
      draft.heuristic?.rationale ??
      rule.description,
    visualReference:
      "The highlighted region in the screenshot corresponds to the reported control or section.",
  };

  return buildFinding({
    rule,
    id,
    title: draft.title,
    severity: draft.severity,
    viewport,
    screenshotId: screenshotIdForViewport(ctx.scan.id, viewport),
    highlightedRegion,
    domSelector,
    visualEvidence: draft.visualEvidence,
    measurement: draft.measurement ?? null,
    heuristic: draft.heuristic ?? null,
    evidence: evidenceDetail,
    limitation: draft.limitation,
    recommendation: draft.recommendation,
    developerFix: draft.developerFix,
    businessImpact: draft.businessImpact,
    hypothesisOnly: draft.hypothesisOnly,
    confidenceOverride: draft.confidenceOverride,
    sourceOverride: primary?.source,
  });
}

export function filterFindingsWithEvidence(findings: Finding[]): Finding[] {
  return findings.filter(
    (finding) =>
      finding.visualEvidence.length > 0 &&
      (finding.hypothesisOnly ||
        finding.highlightedRegion !== null ||
        finding.visualEvidence.some((item) => item.boundingBox !== null)),
  );
}

export function extractElementId(selector: string): string | null {
  const match = selector.match(/#([A-Za-z][\w-]*)/);
  return match?.[1] ?? null;
}

export function htmlHasLabelFor(html: string, selector: string): boolean {
  const id = extractElementId(selector);
  if (!id) return false;
  return (
    html.includes(`for="${id}"`) ||
    html.includes(`for='${id}'`) ||
    (html.includes(`id="${id}"`) && html.includes("<label"))
  );
}

export function parsePx(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}
