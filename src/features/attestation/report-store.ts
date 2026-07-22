import type { AttestationPayload } from "./types";

type StoredAttestation = {
  payload: AttestationPayload;
  reportHash: string;
  createdAt: number;
};

const TTL_MS = 2 * 60 * 60 * 1000;
const store = new Map<string, StoredAttestation>();

function pruneExpired(now = Date.now()): void {
  for (const [scanId, entry] of store) {
    if (now - entry.createdAt > TTL_MS) {
      store.delete(scanId);
    }
  }
}

/** Remember the canonical attestation digest produced at scan time. */
export function rememberAttestationDigest(input: {
  scanId: string;
  payload: AttestationPayload;
  reportHash: string;
}): void {
  pruneExpired();
  store.set(input.scanId, {
    payload: input.payload,
    reportHash: input.reportHash,
    createdAt: Date.now(),
  });
}

export function getAttestationDigest(
  scanId: string,
): StoredAttestation | null {
  pruneExpired();
  return store.get(scanId) ?? null;
}

/** Test helper — clears in-memory digests. */
export function clearAttestationDigests(): void {
  store.clear();
}
