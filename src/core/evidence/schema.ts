import type {
  BoundingBox,
  Evidence,
  EvidenceSource,
  FindingSeverity,
  ViewportName,
} from "./types";

/** Canonical finding categories for Evidence Engine v2. */
export type FindingCategory =
  | "accessibility"
  | "performance"
  | "ux-heuristics"
  | "layout"
  | "navigation"
  | "mobile"
  | "forms";

export const FINDING_CATEGORIES: FindingCategory[] = [
  "accessibility",
  "performance",
  "ux-heuristics",
  "layout",
  "navigation",
  "mobile",
  "forms",
];

export interface FindingMeasurement {
  /** What was measured (plain language). */
  what: string;
  /** Observed value, if applicable. */
  value?: string | number | null;
  /** Unit for the value, if applicable. */
  unit?: string;
}

export interface FindingHeuristic {
  /** Heuristic observation that triggered the rule. */
  observation: string;
  /** Why the heuristic fired. */
  rationale: string;
}

export interface FindingEvidenceDetail {
  /** What evidence supports this finding. */
  whatSupports: string;
  /** Why the issue was detected. */
  whyDetected: string;
  /** How the evidence links to the highlighted screenshot region. */
  visualReference: string;
}

/**
 * Universal finding schema (Evidence Engine v2).
 * `visualEvidence` holds screenshot/DOM artifacts for the existing UI.
 */
export interface FindingV2 {
  id: string;
  title: string;
  category: FindingCategory;
  severity: FindingSeverity;
  confidence: number;
  viewport: ViewportName;
  screenshotId: string | null;
  highlightedRegion: BoundingBox | null;
  domSelector: string | null;
  evidence: FindingEvidenceDetail;
  measurement: FindingMeasurement | null;
  heuristic: FindingHeuristic | null;
  source: EvidenceSource;
  limitation: string;
  recommendation: string;
  developerFix: string;
  /** Screenshot crops and DOM snapshots consumed by the report UI. */
  visualEvidence: Evidence[];
  /** Narrative fields populated by enrichment; optional until enriched. */
  problem?: string;
  whyItMatters?: string;
  businessImpact: string;
  /** Alias of `limitation` for UI compatibility. */
  limitations: string;
  hypothesisOnly: boolean;
  /** Registry rule id that produced this finding. */
  ruleId: string;
}

export type Finding = FindingV2;
