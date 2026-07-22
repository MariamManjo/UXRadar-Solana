import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/attestation/attest", () => ({
  attestReportOnSolana: vi.fn(),
}));

vi.mock("@/features/attestation/verify", () => ({
  verifyAttestationOnSolana: vi.fn(),
}));

import { POST as attestPost } from "@/app/api/attest/route";
import { GET as verifyGet, POST as verifyPost } from "@/app/api/verify/route";
import { attestReportOnSolana } from "@/features/attestation/attest";
import { verifyAttestationOnSolana } from "@/features/attestation/verify";

const validBody = {
  url: "https://example.com/",
  hostname: "example.com",
  scanId: "scan-1",
  reportId: "report-1",
  generatedAt: "2026-07-22T12:00:00.000Z",
  findings: [
    {
      id: "f-1",
      title: "Missing alt",
      category: "accessibility",
      severity: "high",
      confidence: 0.95,
      hypothesisOnly: false,
    },
  ],
};

describe("POST /api/attest", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 for invalid payloads", async () => {
    const response = await attestPost(
      new Request("http://localhost/api/attest", {
        method: "POST",
        body: JSON.stringify({ url: "not-a-url" }),
      }),
    );

    expect(response.status).toBe(400);
    expect(attestReportOnSolana).not.toHaveBeenCalled();
  });

  it("returns attestation result on success", async () => {
    vi.mocked(attestReportOnSolana).mockResolvedValue({
      success: true,
      reportHash: "a".repeat(64),
      signature: "sig123",
      explorerUrl: "https://explorer.solana.com/tx/sig123?cluster=devnet",
      cluster: "devnet",
      attester: "Attester111",
      memo: `UXR1|${"a".repeat(64)}|example.com|1`,
      attestedAt: "2026-07-22T12:01:00.000Z",
      findingCount: 1,
    });

    const response = await attestPost(
      new Request("http://localhost/api/attest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validBody),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.signature).toBe("sig123");
  });
});

describe("/api/verify", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("verifies via POST", async () => {
    vi.mocked(verifyAttestationOnSolana).mockResolvedValue({
      success: true,
      verified: true,
      signature: "sig123",
      reportHash: "a".repeat(64),
      memo: `UXR1|${"a".repeat(64)}|example.com|1`,
      explorerUrl: "https://explorer.solana.com/tx/sig123?cluster=devnet",
      cluster: "devnet",
      slot: 1,
      blockTime: 1,
      hashMatches: true,
    });

    const response = await verifyPost(
      new Request("http://localhost/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signature: "sig12345678901234567890123456789012",
          expectedHash: "a".repeat(64),
        }),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.verified).toBe(true);
  });

  it("verifies via GET", async () => {
    vi.mocked(verifyAttestationOnSolana).mockResolvedValue({
      success: true,
      verified: true,
      signature: "sig123",
      reportHash: "a".repeat(64),
      memo: null,
      explorerUrl: "https://explorer.solana.com/tx/sig123?cluster=devnet",
      cluster: "devnet",
      slot: null,
      blockTime: null,
    });

    const response = await verifyGet(
      new Request(
        "http://localhost/api/verify?signature=sig12345678901234567890123456789012",
      ),
    );

    expect(response.status).toBe(200);
  });
});
