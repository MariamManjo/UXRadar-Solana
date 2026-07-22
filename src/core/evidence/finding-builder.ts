import {
  confidenceBandForSource,
  scoreConfidence,
} from "@/core/confidence/scoring";
import type { RuleDefinition } from "@/core/rules/registry";
import type {
  FindingEvidenceDetail,
  FindingHeuristic,
  FindingMeasurement,
  FindingV2,
} from "./schema";
import type {
  BoundingBox,
  Evidence,
  EvidenceSource,
  FindingSeverity,
  ViewportName,
} from "./types";

export type BuildFindingInput = {
  rule: RuleDefinition;
  id: string;
  title: string;
  severity: FindingSeverity;
  viewport: ViewportName;
  screenshotId: string | null;
  highlightedRegion: BoundingBox | null;
  domSelector: string | null;
  visualEvidence: Evidence[];
  measurement: FindingMeasurement | null;
  heuristic: FindingHeuristic | null;
  evidence: FindingEvidenceDetail;
  limitation: string;
  recommendation: string;
  developerFix: string;
  businessImpact: string;
  hypothesisOnly?: boolean;
  confidenceOverride?: number;
  sourceOverride?: EvidenceSource;
};

export function screenshotIdForViewport(
  scanId: string,
  viewport: ViewportName,
): string {
  return `${viewport}-${scanId}`;
}

export function buildFinding(input: BuildFindingInput): FindingV2 {
  const source = input.sourceOverride ?? input.rule.source;
  const band = confidenceBandForSource(source);
  const hasMeasurement = input.measurement !== null;
  const isHypothesis = input.hypothesisOnly === true;

  const confidence =
    input.confidenceOverride ??
    scoreConfidence({
      band,
      hasMeasurement,
      isHypothesis,
      range: input.rule.confidenceRange,
    });

  return {
    id: input.id,
    ruleId: input.rule.id,
    title: input.title,
    category: input.rule.category,
    severity: input.severity,
    confidence,
    viewport: input.viewport,
    screenshotId: input.screenshotId,
    highlightedRegion: input.highlightedRegion,
    domSelector: input.domSelector,
    evidence: input.evidence,
    measurement: input.measurement,
    heuristic: input.heuristic,
    source,
    limitation: input.limitation,
    limitations: input.limitation,
    recommendation: input.recommendation,
    developerFix: input.developerFix,
    businessImpact: input.businessImpact,
    visualEvidence: input.visualEvidence,
    hypothesisOnly: isHypothesis,
  };
}
