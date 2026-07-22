export type AttestationFindingDigest = {
  id: string;
  title: string;
  category: string;
  severity: string;
  confidence: number;
  hypothesisOnly: boolean;
};

/** Canonical fields hashed for on-chain attestation (no screenshots). */
export type AttestationPayload = {
  v: 1;
  url: string;
  hostname: string;
  scanId: string;
  reportId: string;
  generatedAt: string;
  findings: AttestationFindingDigest[];
};

export type AttestationRequestBody = {
  url: string;
  hostname: string;
  scanId: string;
  reportId: string;
  generatedAt: string;
  findings: AttestationFindingDigest[];
  hypotheses?: AttestationFindingDigest[];
};

export type AttestationResult = {
  success: true;
  reportHash: string;
  signature: string;
  explorerUrl: string;
  cluster: "devnet" | "mainnet-beta" | "testnet" | "localnet";
  attester: string;
  memo: string;
  attestedAt: string;
  findingCount: number;
};

export type AttestationFailure = {
  success: false;
  error: string;
  details?: Record<string, unknown>;
};

export type VerificationResult = {
  success: true;
  verified: boolean;
  signature: string;
  reportHash: string | null;
  memo: string | null;
  explorerUrl: string;
  cluster: "devnet" | "mainnet-beta" | "testnet" | "localnet";
  slot: number | null;
  blockTime: number | null;
  expectedHash?: string;
  hashMatches?: boolean;
};

export type VerificationFailure = {
  success: false;
  error: string;
  details?: Record<string, unknown>;
};

export type ParsedAttestationMemo = {
  protocol: "UXR1";
  reportHash: string;
  hostname: string;
  findingCount: number;
};
