import { describe, expect, it } from "vitest";
import {
  buildAttestationPayload,
  hashAttestationPayload,
  hashAttestationRequest,
} from "./hash-report";
import { encodeAttestationMemo, parseAttestationMemo } from "./memo";

const sampleRequest = {
  url: "https://example.com/",
  hostname: "example.com",
  scanId: "scan-1",
  reportId: "report-1",
  generatedAt: "2026-07-22T12:00:00.000Z",
  findings: [
    {
      id: "f-2",
      title: "Missing H1",
      category: "layout",
      severity: "medium",
      confidence: 0.8,
      hypothesisOnly: false,
    },
    {
      id: "f-1",
      title: "Small tap targets",
      category: "mobile",
      severity: "high",
      confidence: 0.9,
      hypothesisOnly: false,
    },
  ],
  hypotheses: [
    {
      id: "h-1",
      title: "Weak social proof",
      category: "ux-heuristics",
      severity: "low",
      confidence: 0.4,
      hypothesisOnly: true,
    },
  ],
};

describe("hashAttestationPayload", () => {
  it("is deterministic and sorts findings by id", () => {
    const a = hashAttestationRequest(sampleRequest);
    const b = hashAttestationRequest({
      ...sampleRequest,
      findings: [...sampleRequest.findings].reverse(),
    });

    expect(a.reportHash).toBe(b.reportHash);
    expect(a.reportHash).toMatch(/^[a-f0-9]{64}$/);
    expect(a.payload.findings.map((f) => f.id)).toEqual(["f-1", "f-2", "h-1"]);
  });

  it("changes when finding content changes", () => {
    const base = hashAttestationPayload(buildAttestationPayload(sampleRequest));
    const changed = hashAttestationPayload(
      buildAttestationPayload({
        ...sampleRequest,
        findings: [
          {
            ...sampleRequest.findings[0],
            severity: "critical",
          },
          sampleRequest.findings[1],
        ],
      }),
    );

    expect(changed).not.toBe(base);
  });
});

describe("attestation memo", () => {
  it("round-trips encode/parse", () => {
    const reportHash =
      "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const memo = encodeAttestationMemo({
      reportHash,
      hostname: "example.com",
      findingCount: 3,
    });

    expect(memo).toBe(`UXR1|${reportHash}|example.com|3`);
    expect(parseAttestationMemo(memo)).toEqual({
      protocol: "UXR1",
      reportHash,
      hostname: "example.com",
      findingCount: 3,
    });
  });

  it("rejects malformed memos", () => {
    expect(parseAttestationMemo("nope")).toBeNull();
    expect(parseAttestationMemo("UXR1|bad|host|1")).toBeNull();
  });
});
