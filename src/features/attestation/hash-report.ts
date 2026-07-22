import { createHash } from "node:crypto";
import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import type {
  AttestationFindingDigest,
  AttestationPayload,
  AttestationRequestBody,
} from "./types";

function toDigest(finding: {
  id: string;
  title: string;
  category: string;
  severity: string;
  confidence: number;
  hypothesisOnly: boolean;
}): AttestationFindingDigest {
  return {
    id: finding.id,
    title: finding.title,
    category: finding.category,
    severity: finding.severity,
    confidence: finding.confidence,
    hypothesisOnly: finding.hypothesisOnly,
  };
}

export function buildAttestationPayload(
  input: AttestationRequestBody,
): AttestationPayload {
  const findings = [...input.findings, ...(input.hypotheses ?? [])]
    .map(toDigest)
    .sort((a, b) => a.id.localeCompare(b.id));

  return {
    v: 1,
    url: input.url,
    hostname: input.hostname,
    scanId: input.scanId,
    reportId: input.reportId,
    generatedAt: input.generatedAt,
    findings,
  };
}

export function attestationPayloadFromScan(
  scan: WebsiteScan,
  report: EvidenceReport,
): AttestationPayload {
  return buildAttestationPayload({
    url: scan.url,
    hostname: scan.hostname,
    scanId: scan.id,
    reportId: report.id,
    generatedAt: report.generatedAt,
    findings: report.findings.map(toDigest),
    hypotheses: report.hypotheses.map(toDigest),
  });
}

/** Stable SHA-256 hex digest of the canonical attestation payload. */
export function hashAttestationPayload(payload: AttestationPayload): string {
  const canonical = JSON.stringify(payload);
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

export function hashAttestationRequest(
  input: AttestationRequestBody,
): { payload: AttestationPayload; reportHash: string } {
  const payload = buildAttestationPayload(input);
  return { payload, reportHash: hashAttestationPayload(payload) };
}
