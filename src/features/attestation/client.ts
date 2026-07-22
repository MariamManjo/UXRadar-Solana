import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import type {
  AttestationFailure,
  AttestationFindingDigest,
  AttestationResult,
  VerificationFailure,
  VerificationResult,
} from "@/features/attestation/types";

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

export function buildAttestationClientPayload(
  scan: WebsiteScan,
  report: EvidenceReport,
) {
  return {
    url: scan.url,
    hostname: scan.hostname,
    scanId: scan.id,
    reportId: report.id,
    generatedAt: report.generatedAt,
    findings: report.findings.map(toDigest),
    hypotheses: report.hypotheses.map(toDigest),
  };
}

export async function requestAttestation(
  scan: WebsiteScan,
  report: EvidenceReport,
): Promise<AttestationResult> {
  const response = await fetch("/api/attest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildAttestationClientPayload(scan, report)),
  });

  const data = (await response.json()) as AttestationResult | AttestationFailure;

  if (!response.ok || !data.success) {
    const failure = data as AttestationFailure;
    throw new Error(failure.error || "Attestation failed.");
  }

  return data;
}

export async function requestVerification(input: {
  signature: string;
  expectedHash?: string;
}): Promise<VerificationResult> {
  const response = await fetch("/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = (await response.json()) as
    | VerificationResult
    | VerificationFailure;

  if (!response.ok || !data.success) {
    const failure = data as VerificationFailure;
    throw new Error(failure.error || "Verification failed.");
  }

  return data;
}
