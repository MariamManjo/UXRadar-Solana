import "server-only";

import {
  explorerTxUrl,
  resolveCluster,
  sendMemoTransaction,
} from "./solana-client";
import { hashAttestationRequest } from "./hash-report";
import { encodeAttestationMemo } from "./memo";
import type {
  AttestationFailure,
  AttestationRequestBody,
  AttestationResult,
} from "./types";

export async function attestReportOnSolana(
  input: AttestationRequestBody,
): Promise<AttestationResult | AttestationFailure> {
  try {
    const { payload, reportHash } = hashAttestationRequest(input);
    const memo = encodeAttestationMemo({
      reportHash,
      hostname: payload.hostname,
      findingCount: payload.findings.length,
    });

    const cluster = resolveCluster();
    const { signature, attester } = await sendMemoTransaction({ memo, cluster });

    return {
      success: true,
      reportHash,
      signature,
      explorerUrl: explorerTxUrl(signature, cluster),
      cluster,
      attester,
      memo,
      attestedAt: new Date().toISOString(),
      findingCount: payload.findings.length,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to attest report on Solana.",
      details: {
        exception:
          error instanceof Error
            ? { name: error.name, message: error.message }
            : error,
      },
    };
  }
}
