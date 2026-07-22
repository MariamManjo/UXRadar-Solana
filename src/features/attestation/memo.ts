import type { ParsedAttestationMemo } from "./types";

const MEMO_PREFIX = "UXR1";

/**
 * Compact on-chain memo: UXR1|<sha256>|<hostname>|<findingCount>
 * Stays well under Solana memo size limits.
 */
export function encodeAttestationMemo(input: {
  reportHash: string;
  hostname: string;
  findingCount: number;
}): string {
  const host = input.hostname.replace(/\|/g, "").slice(0, 64);
  return `${MEMO_PREFIX}|${input.reportHash}|${host}|${input.findingCount}`;
}

export function parseAttestationMemo(
  memo: string,
): ParsedAttestationMemo | null {
  const parts = memo.split("|");
  if (parts.length !== 4) {
    return null;
  }

  const [protocol, reportHash, hostname, countRaw] = parts;
  if (protocol !== MEMO_PREFIX) {
    return null;
  }

  if (!/^[a-f0-9]{64}$/i.test(reportHash)) {
    return null;
  }

  const findingCount = Number.parseInt(countRaw, 10);
  if (!Number.isFinite(findingCount) || findingCount < 0) {
    return null;
  }

  return {
    protocol: "UXR1",
    reportHash: reportHash.toLowerCase(),
    hostname,
    findingCount,
  };
}
