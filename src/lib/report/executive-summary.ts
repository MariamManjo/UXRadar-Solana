import type { EvidenceReport, Finding } from "@/core/evidence/types";
import type { FindingCategory } from "@/core/evidence/schema";
import type { WebsiteScan } from "@/features/scanner/types";

export type ScoreCategoryId =
  | "accessibility"
  | "mobile"
  | "desktop"
  | "conversion";

export type CategoryScore = {
  id: ScoreCategoryId;
  label: string;
  score: number;
  findingCount: number;
};

export type SeverityCounts = {
  high: number;
  medium: number;
  low: number;
};

export type ExecutiveSummaryModel = {
  healthScore: number;
  categories: CategoryScore[];
  severity: SeverityCounts;
  totalFindings: number;
  durationSeconds: number;
  viewports: Array<"desktop" | "tablet" | "mobile">;
  summary: string;
  weakestCategory: CategoryScore | null;
};

const SEVERITY_PENALTY: Record<Finding["severity"], number> = {
  critical: 18,
  high: 12,
  medium: 6,
  low: 3,
};

const CATEGORY_MAP: Record<ScoreCategoryId, FindingCategory[]> = {
  accessibility: ["accessibility", "forms"],
  mobile: ["mobile"],
  desktop: ["layout", "navigation", "performance"],
  conversion: ["ux-heuristics"],
};

const CATEGORY_LABELS: Record<ScoreCategoryId, string> = {
  accessibility: "Accessibility",
  mobile: "Mobile UX",
  desktop: "Desktop UX",
  conversion: "Conversion",
};

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function findingPenalty(finding: Finding): number {
  const base = SEVERITY_PENALTY[finding.severity] ?? 4;
  return finding.hypothesisOnly ? base * 0.5 : base;
}

function scoreFromFindings(findings: Finding[]): number {
  if (findings.length === 0) return 100;
  const totalPenalty = findings.reduce(
    (sum, finding) => sum + findingPenalty(finding),
    0,
  );
  return clampScore(100 - totalPenalty);
}

function allFindings(report: EvidenceReport): Finding[] {
  return [...report.findings, ...report.hypotheses];
}

function findingsForCategory(
  findings: Finding[],
  categoryId: ScoreCategoryId,
): Finding[] {
  const matched = CATEGORY_MAP[categoryId];
  return findings.filter((finding) => matched.includes(finding.category));
}

function buildSeverityCounts(findings: Finding[]): SeverityCounts {
  const counts: SeverityCounts = { high: 0, medium: 0, low: 0 };
  for (const finding of findings) {
    if (finding.severity === "critical" || finding.severity === "high") {
      counts.high += 1;
    } else if (finding.severity === "medium") {
      counts.medium += 1;
    } else {
      counts.low += 1;
    }
  }
  return counts;
}

function buildSummary(input: {
  healthScore: number;
  severity: SeverityCounts;
  categories: CategoryScore[];
  totalFindings: number;
}): string {
  if (input.totalFindings === 0) {
    return "Overall the website looks solid from this scan. No high-confidence issues were flagged with evidence.";
  }

  const weakest = [...input.categories].sort(
    (a, b) => a.score - b.score || b.findingCount - a.findingCount,
  )[0];

  if (input.healthScore >= 85) {
    const opportunity =
      weakest && weakest.findingCount > 0
        ? ` The biggest opportunity is improving ${weakest.label.toLowerCase()}.`
        : "";
    return `Overall the website performs well.${opportunity}`;
  }

  if (input.severity.high > 0 && weakest && weakest.findingCount > 0) {
    return `The scan found ${input.severity.high} high-priority issue${
      input.severity.high === 1 ? "" : "s"
    }. The biggest opportunity is improving ${weakest.label.toLowerCase()}.`;
  }

  if (weakest && weakest.findingCount > 0) {
    return `Overall the site is usable, with the clearest gaps in ${weakest.label.toLowerCase()}.`;
  }

  return `The scan identified ${input.totalFindings} evidence-backed finding${
    input.totalFindings === 1 ? "" : "s"
  } worth reviewing.`;
}

function scanDurationSeconds(scan: WebsiteScan): number {
  const start = new Date(scan.startedAt).getTime();
  const end = new Date(scan.completedAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return 0;
  }
  return Math.max(1, Math.round((end - start) / 1000));
}

/** Deterministic executive summary derived only from existing scan/report data. */
export function buildExecutiveSummary(
  scan: WebsiteScan,
  report: EvidenceReport,
): ExecutiveSummaryModel {
  const findings = allFindings(report);
  const categories = (
    Object.keys(CATEGORY_LABELS) as ScoreCategoryId[]
  ).map((id) => {
    const scoped = findingsForCategory(findings, id);
    return {
      id,
      label: CATEGORY_LABELS[id],
      score: scoreFromFindings(scoped),
      findingCount: scoped.length,
    };
  });

  const severity = buildSeverityCounts(findings);
  const healthScore = scoreFromFindings(findings);
  const weakestCategory =
    [...categories]
      .filter((item) => item.findingCount > 0)
      .sort((a, b) => a.score - b.score)[0] ?? null;

  const viewports = (
    ["desktop", "tablet", "mobile"] as const
  ).filter((viewport) =>
    scan.captures.some((capture) => capture.viewport === viewport),
  );

  return {
    healthScore,
    categories,
    severity,
    totalFindings: findings.length,
    durationSeconds: scanDurationSeconds(scan),
    viewports,
    summary: buildSummary({
      healthScore,
      severity,
      categories,
      totalFindings: findings.length,
    }),
    weakestCategory,
  };
}
