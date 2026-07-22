export type EvidenceSource =
  | "dom_inspection"
  | "playwright_screenshot"
  | "accessibility_scan"
  | "lighthouse"
  | "css_inspection"
  | "html_attributes"
  | "computed_styles"
  | "page_text"
  | "navigation_structure"
  | "visual_heuristic";

export type ViewportName = "desktop" | "tablet" | "mobile";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RuleReference {
  id: string;
  label: string;
  standard: string;
  url: string;
}

export interface Evidence {
  id: string;
  findingId: string;
  category: string;
  severity: FindingSeverity;
  confidence: number;
  source: EvidenceSource;
  viewport: ViewportName;
  selector: string;
  boundingBox: BoundingBox | null;
  screenshot: string | null;
  domSnapshot: string | null;
  computedStyles: Record<string, string> | null;
  textContent: string | null;
  ruleReference: RuleReference | null;
  timestamp: string;
}

export type FindingSeverity = "critical" | "high" | "medium" | "low";

export type {
  Finding,
  FindingCategory,
  FindingEvidenceDetail,
  FindingHeuristic,
  FindingMeasurement,
  FindingV2,
} from "./schema";

export { FINDING_CATEGORIES } from "./schema";

export interface ReportPageFocus {
  pageType: string;
  confidence: number;
  recommendedGoals: Array<{ id: string; label: string }>;
}

export interface EvidenceReport {
  id: string;
  scanId: string;
  hostname: string;
  generatedAt: string;
  /** SHA-256 of the canonical attestation payload (computed server-side). */
  reportHash: string;
  pageFocus: ReportPageFocus;
  findings: import("./schema").Finding[];
  hypotheses: import("./schema").Finding[];
  timeline: PipelineTimelineEvent[];
}

export interface PipelineTimelineEvent {
  id: string;
  label: string;
  timestamp: string;
  status: "completed" | "skipped" | "failed";
}

export interface DomElementSnapshot {
  selector: string;
  boundingBox: BoundingBox;
  computedStyles: Record<string, string>;
  textContent: string;
  outerHTML: string;
  viewport: ViewportName;
}

export interface AxeViolationSnapshot {
  id: string;
  impact: string | null;
  description: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: Array<{
    html: string;
    target: string[];
    failureSummary: string | null;
  }>;
}

export interface AccessibilityScanResult {
  status: "completed" | "failed";
  error?: string;
  violations: AxeViolationSnapshot[];
}

export interface ViewportDomEvidence {
  viewport: ViewportName;
  elements: DomElementSnapshot[];
}

/** Returns visual artifacts for UI components (screenshot highlighting). */
export function getFindingVisualEvidence(
  finding: import("./schema").Finding,
): Evidence[] {
  return finding.visualEvidence;
}
