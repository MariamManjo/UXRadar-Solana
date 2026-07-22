import type {
  AttestationFailure,
  AttestationResult,
  VerificationFailure,
  VerificationResult,
} from "@/features/attestation/types";

export async function requestAttestation(
  scanId: string,
): Promise<AttestationResult> {
  const response = await fetch("/api/attest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scanId }),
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
