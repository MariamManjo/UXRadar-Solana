import type { WebsiteScan, ViewportName } from "@/features/scanner/types";
import { classifyPage } from "@/features/goals/page-classifier";
import { shouldShowByDefault } from "@/core/confidence/levels";
import { enrichFindingsNarrative } from "@/core/narrative/enrich";
import { createRuleContext, runEvidenceRules } from "@/core/rules";
import { buildAttestationPayload, hashAttestationPayload } from "@/features/attestation/hash-report";
import type { EvidenceReport, Finding, PipelineTimelineEvent } from "./types";

function captureTimestamp(
  scan: WebsiteScan,
  viewport: ViewportName,
): string {
  return (
    scan.captures.find((capture) => capture.viewport === viewport)
      ?.capturedAt ?? scan.completedAt
  );
}

export function buildTimeline(scan: WebsiteScan): PipelineTimelineEvent[] {
  const desktopAt = captureTimestamp(scan, "desktop");
  const tabletAt = captureTimestamp(scan, "tablet");
  const mobileAt = captureTimestamp(scan, "mobile");

  return [
    {
      id: "page-opened",
      label: "Page opened",
      timestamp: scan.startedAt,
      status: "completed",
    },
    {
      id: "dom-loaded",
      label: "DOM loaded",
      timestamp: desktopAt,
      status: "completed",
    },
    {
      id: "accessibility-scanned",
      label: "Accessibility scanned",
      timestamp: desktopAt,
      status:
        scan.accessibilityScan.status === "failed"
          ? "failed"
          : "completed",
    },
    {
      id: "desktop-screenshot",
      label: "Desktop screenshot",
      timestamp: desktopAt,
      status: "completed",
    },
    {
      id: "tablet-screenshot",
      label: "Tablet screenshot",
      timestamp: tabletAt,
      status: "completed",
    },
    {
      id: "mobile-screenshot",
      label: "Mobile screenshot",
      timestamp: mobileAt,
      status: "completed",
    },
    {
      id: "heuristic-analysis",
      label: "Heuristic analysis",
      timestamp: scan.completedAt,
      status: "completed",
    },
    {
      id: "report-generated",
      label: "Report generated",
      timestamp: scan.completedAt,
      status: "completed",
    },
  ];
}

function partitionFindings(findings: Finding[]): {
  findings: Finding[];
  hypotheses: Finding[];
} {
  const visible: Finding[] = [];
  const hypotheses: Finding[] = [];

  for (const finding of findings) {
    if (finding.hypothesisOnly || !shouldShowByDefault(finding.confidence)) {
      hypotheses.push(finding);
    } else {
      visible.push(finding);
    }
  }

  return { findings: visible, hypotheses };
}

export function buildEvidenceReport(scan: WebsiteScan): EvidenceReport {
  const classification = classifyPage(scan);
  const allFindings = enrichFindingsNarrative(
    runEvidenceRules(
      createRuleContext(scan, classification, scan.completedAt),
    ),
  );

  const { findings, hypotheses } = partitionFindings(allFindings);

  const reportId = `report-${scan.id}`;
  const attestationPayload = buildAttestationPayload({
    url: scan.url,
    hostname: scan.hostname,
    scanId: scan.id,
    reportId,
    generatedAt: scan.completedAt,
    findings,
    hypotheses,
  });
  const reportHash = hashAttestationPayload(attestationPayload);

  return {
    id: reportId,
    scanId: scan.id,
    hostname: scan.hostname,
    generatedAt: scan.completedAt,
    reportHash,
    pageFocus: {
      pageType: classification.pageType,
      confidence: classification.confidence,
      recommendedGoals: classification.recommendedGoals
        .filter((item) => item.recommended)
        .map((item) => ({ id: item.goal.id, label: item.goal.label })),
    },
    findings,
    hypotheses,
    timeline: buildTimeline(scan),
  };
}
