import "server-only";

import {
  explorerTxUrl,
  fetchTransactionMemo,
  resolveCluster,
} from "./solana-client";
import { parseAttestationMemo } from "./memo";
import type { VerificationFailure, VerificationResult } from "./types";

export async function verifyAttestationOnSolana(input: {
  signature: string;
  expectedHash?: string;
}): Promise<VerificationResult | VerificationFailure> {
  const signature = input.signature.trim();
  if (!signature) {
    return {
      success: false,
      error: "Transaction signature is required.",
    };
  }

  try {
    const cluster = resolveCluster();
    const { memo, slot, blockTime } = await fetchTransactionMemo({
      signature,
      cluster,
    });

    if (!memo) {
      return {
        success: true,
        verified: false,
        signature,
        reportHash: null,
        memo: null,
        explorerUrl: explorerTxUrl(signature, cluster),
        cluster,
        slot,
        blockTime,
        expectedHash: input.expectedHash,
        hashMatches: false,
      };
    }

    const parsed = parseAttestationMemo(memo);
    if (!parsed) {
      return {
        success: true,
        verified: false,
        signature,
        reportHash: null,
        memo,
        explorerUrl: explorerTxUrl(signature, cluster),
        cluster,
        slot,
        blockTime,
        expectedHash: input.expectedHash,
        hashMatches: false,
      };
    }

    const hashMatches = input.expectedHash
      ? parsed.reportHash === input.expectedHash.toLowerCase()
      : true;

    return {
      success: true,
      verified: hashMatches,
      signature,
      reportHash: parsed.reportHash,
      memo,
      explorerUrl: explorerTxUrl(signature, cluster),
      cluster,
      slot,
      blockTime,
      expectedHash: input.expectedHash,
      hashMatches,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to verify Solana attestation.",
      details: {
        signature,
        exception:
          error instanceof Error
            ? { name: error.name, message: error.message }
            : error,
      },
    };
  }
}
