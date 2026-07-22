import type { AuditReport } from "@/lib/audit/schemas";
import { AuditReportSchema, TOOL_VERSION } from "@/lib/audit/schemas";
import { AxeAccessibilityAdapter } from "./axe-accessibility";
import { AIInterpretationAdapter } from "./ai-interpretation";
import { CruxAdapter } from "./crux";
import { LighthouseAdapter } from "./lighthouse";
import { MOCK_FINDING_CATALOG } from "./mock-utils";
import { PageSpeedAdapter } from "./pagespeed";
import { PlaywrightScanner } from "./playwright-scanner";
import type { ScanOptions, ScannerAdapter } from "./types";

export const ADAPTERS: ScannerAdapter[] = [
  new PlaywrightScanner(),
  new AxeAccessibilityAdapter(),
  new LighthouseAdapter(),
  new PageSpeedAdapter(),
  new CruxAdapter(),
  new AIInterpretationAdapter(),
];

export { MOCK_FINDING_CATALOG } from "./mock-utils";
export type { ScannerAdapter, ScanOptions } from "./types";

function buildEvidenceBreakdown(findings: AuditReport["findings"]) {
  return {
    objectiveMeasurements: findings.filter(
      (f) => f.evidenceType === "objective_measurement",
    ).length,
    publishedStandards: findings.filter(
      (f) => f.evidenceType === "published_standard",
    ).length,
    expertHeuristics: findings.filter(
      (f) => f.evidenceType === "expert_heuristic",
    ).length,
    businessHypotheses: findings.filter(
      (f) => f.evidenceType === "business_hypothesis",
    ).length,
  };
}

const DISCLAIMERS = [
  "This is an evidence-based audit, not a certification of compliance or conversion outcomes.",
  "Automated accessibility checks do not replace manual WCAG conformance review.",
  "AI-generated interpretations are hypotheses requiring manual validation.",
  "Lab performance metrics may differ from real-user field data.",
] as const;

const EXECUTIVE_SUMMARY =
  "This report combines automatically detected measurements, standards-aligned checks, expert heuristics, and business hypotheses. Items marked as requiring validation should be confirmed before prioritization.";

export async function runMockAudit(
  url: string,
  options?: ScanOptions,
): Promise<AuditReport> {
  const hostname = new URL(url).hostname;
  const toolResults = await Promise.all(
    ADAPTERS.map((adapter) => adapter.scan(url, options)),
  );

  const findingsMap = new Map<string, AuditReport["findings"][0]>();
  for (const result of toolResults) {
    for (const finding of result.findings) {
      findingsMap.set(finding.id, finding);
    }
  }
  const findings = Array.from(findingsMap.values());

  const report: AuditReport = {
    id: `audit-${Date.now()}`,
    url,
    hostname,
    goal: options?.goal ?? "general",
    auditedAt: new Date().toISOString(),
    toolVersion: TOOL_VERSION,
    executiveSummary: EXECUTIVE_SUMMARY,
    toolResults,
    findings,
    evidenceBreakdown: buildEvidenceBreakdown(findings),
    disclaimers: [...DISCLAIMERS],
  };

  return AuditReportSchema.parse(report);
}

export function getSampleAuditReport(
  url = "https://acme-product.com",
  goal = "general",
): AuditReport {
  const hostname = new URL(url).hostname;
  const findings = Object.values(MOCK_FINDING_CATALOG);

  return AuditReportSchema.parse({
    id: "audit-sample",
    url,
    hostname,
    goal,
    auditedAt: "2026-07-10T12:00:00.000Z",
    toolVersion: TOOL_VERSION,
    executiveSummary: EXECUTIVE_SUMMARY,
    toolResults: [],
    findings,
    evidenceBreakdown: buildEvidenceBreakdown(findings),
    disclaimers: [...DISCLAIMERS],
  });
}
