import { z } from "zod";

export const TOOL_VERSION = "0.2.0";

export const EvidenceTypeSchema = z.enum([
  "objective_measurement",
  "published_standard",
  "expert_heuristic",
  "business_hypothesis",
]);

export const EvidenceLabelSchema = z.enum([
  "verified_automatically",
  "standards_based",
  "expert_heuristic",
  "hypothesis_requiring_validation",
]);

export const SeveritySchema = z.enum([
  "critical",
  "high",
  "medium",
  "low",
  "informational",
]);

export const ConfidenceSchema = z.enum(["high", "medium", "low"]);

export const ViewportSchema = z.enum(["desktop", "mobile", "tablet"]);

export const FindingCategorySchema = z.enum([
  "clarity",
  "usability",
  "mobile",
  "accessibility",
  "trust",
  "conversion",
  "performance",
]);

export const ScreenshotRegionSchema = z.object({
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
  width: z.number().positive(),
  height: z.number().positive(),
  viewport: ViewportSchema,
});

export const AuditSourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  adapterId: z.string(),
  version: z.string().optional(),
});

export const StandardReferenceSchema = z.object({
  id: z.string(),
  name: z.string(),
  criterion: z.string(),
  url: z.string().url().optional(),
  level: z.enum(["A", "AA", "AAA"]).optional(),
});

export const PsychologyPrincipleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  requiresValidation: z.literal(true),
});

export const AuditEvidenceSchema = z.object({
  type: EvidenceTypeSchema,
  label: EvidenceLabelSchema,
  exactEvidence: z.string(),
  measuredValue: z.string().optional(),
  measuredUnit: z.string().optional(),
  screenshotRegion: ScreenshotRegionSchema.optional(),
});

export const AuditFindingSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: FindingCategorySchema,
  severity: SeveritySchema,
  confidence: ConfidenceSchema,
  evidenceType: EvidenceTypeSchema,
  evidenceLabel: EvidenceLabelSchema,
  exactEvidence: z.string(),
  affectedElement: z.string(),
  affectedViewport: ViewportSchema,
  detectionMethod: z.string(),
  source: AuditSourceSchema,
  standardReference: StandardReferenceSchema.optional(),
  psychologyPrinciple: PsychologyPrincipleSchema.optional(),
  recommendation: z.string(),
  businessHypothesis: z.string(),
  limitations: z.string(),
  requiresManualVerification: z.boolean(),
  auditTimestamp: z.string().datetime(),
  toolVersion: z.string(),
  screenshotRegion: ScreenshotRegionSchema.optional(),
  measuredValue: z.string().optional(),
  measuredUnit: z.string().optional(),
});

export const ToolResultSchema = z.object({
  adapterId: z.string(),
  adapterName: z.string(),
  status: z.enum(["success", "partial", "failed", "skipped"]),
  findings: z.array(AuditFindingSchema),
  rawMetrics: z.record(z.string(), z.unknown()).optional(),
  limitations: z.string().optional(),
  completedAt: z.string().datetime(),
});

export const AuditReportSchema = z.object({
  id: z.string(),
  url: z.string().url(),
  hostname: z.string(),
  goal: z.string(),
  auditedAt: z.string().datetime(),
  toolVersion: z.string(),
  executiveSummary: z.string(),
  toolResults: z.array(ToolResultSchema),
  findings: z.array(AuditFindingSchema),
  evidenceBreakdown: z.object({
    objectiveMeasurements: z.number().int().nonnegative(),
    publishedStandards: z.number().int().nonnegative(),
    expertHeuristics: z.number().int().nonnegative(),
    businessHypotheses: z.number().int().nonnegative(),
  }),
  disclaimers: z.array(z.string()),
});

export type EvidenceType = z.infer<typeof EvidenceTypeSchema>;
export type EvidenceLabel = z.infer<typeof EvidenceLabelSchema>;
export type Severity = z.infer<typeof SeveritySchema>;
export type Confidence = z.infer<typeof ConfidenceSchema>;
export type Viewport = z.infer<typeof ViewportSchema>;
export type FindingCategory = z.infer<typeof FindingCategorySchema>;
export type ScreenshotRegion = z.infer<typeof ScreenshotRegionSchema>;
export type AuditSource = z.infer<typeof AuditSourceSchema>;
export type StandardReference = z.infer<typeof StandardReferenceSchema>;
export type PsychologyPrinciple = z.infer<typeof PsychologyPrincipleSchema>;
export type AuditEvidence = z.infer<typeof AuditEvidenceSchema>;
export type AuditFinding = z.infer<typeof AuditFindingSchema>;
export type ToolResult = z.infer<typeof ToolResultSchema>;
export type AuditReport = z.infer<typeof AuditReportSchema>;

export const EVIDENCE_LABEL_DISPLAY: Record<EvidenceLabel, string> = {
  verified_automatically: "Verified automatically",
  standards_based: "Standards-based",
  expert_heuristic: "Expert heuristic",
  hypothesis_requiring_validation: "Hypothesis requiring validation",
};

export const EVIDENCE_TYPE_DISPLAY: Record<EvidenceType, string> = {
  objective_measurement: "Objective measurement",
  published_standard: "Published standard",
  expert_heuristic: "Expert heuristic",
  business_hypothesis: "Business hypothesis",
};
