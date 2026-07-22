import { describe, expect, it } from "vitest";
import { buildExecutiveSummary } from "./executive-summary";
import { mockFinding } from "@/core/evidence/test-helpers";
import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";

function mockScan(): WebsiteScan {
  return {
    id: "scan-exec",
    url: "https://example.com/",
    hostname: "example.com",
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:00:42.000Z",
    metadata: {
      title: "Example",
      description: null,
      url: "https://example.com/",
      finalUrl: "https://example.com/",
    },
    captures: [
      {
        viewport: "desktop",
        size: { width: 1440, height: 900 },
        imageSize: { width: 1440, height: 900 },
        screenshot: "data:image/png;base64,a",
        capturedAt: "2026-01-01T00:00:10.000Z",
      },
      {
        viewport: "mobile",
        size: { width: 390, height: 844 },
        imageSize: { width: 390, height: 844 },
        screenshot: "data:image/png;base64,b",
        capturedAt: "2026-01-01T00:00:20.000Z",
      },
    ],
    html: "",
    componentMap: {
      headings: [],
      buttons: [],
      navigationLinks: [],
      visibleText: "",
    },
    errors: [],
    status: "completed",
    domEvidence: [],
    accessibilityScan: { status: "completed", violations: [] },
    axeResults: [],
    pageStructure: EMPTY_PAGE_STRUCTURE,
    captureDiagnostics: EMPTY_CAPTURE_DIAGNOSTICS,
  };
}

function mockReport(findings: EvidenceReport["findings"]): EvidenceReport {
  return {
    id: "report-exec",
    scanId: "scan-exec",
    hostname: "example.com",
    generatedAt: "2026-01-01T00:00:42.000Z",
    reportHash: "a".repeat(64),
    pageFocus: {
      pageType: "landing",
      confidence: 80,
      recommendedGoals: [],
    },
    findings,
    hypotheses: [],
    timeline: [],
  };
}

describe("buildExecutiveSummary", () => {
  it("scores a clean report at 100 with an encouraging summary", () => {
    const summary = buildExecutiveSummary(mockScan(), mockReport([]));
    expect(summary.healthScore).toBe(100);
    expect(summary.totalFindings).toBe(0);
    expect(summary.durationSeconds).toBe(42);
    expect(summary.summary).toMatch(/solid|well/i);
  });

  it("deducts deterministically for high mobile findings", () => {
    const first = buildExecutiveSummary(
      mockScan(),
      mockReport([
        mockFinding({
          id: "finding-small-tap-target__a",
          category: "mobile",
          severity: "high",
          hypothesisOnly: false,
        }),
        mockFinding({
          id: "finding-small-tap-target__b",
          category: "mobile",
          severity: "medium",
          hypothesisOnly: false,
        }),
      ]),
    );
    const second = buildExecutiveSummary(
      mockScan(),
      mockReport([
        mockFinding({
          id: "finding-small-tap-target__a",
          category: "mobile",
          severity: "high",
          hypothesisOnly: false,
        }),
        mockFinding({
          id: "finding-small-tap-target__b",
          category: "mobile",
          severity: "medium",
          hypothesisOnly: false,
        }),
      ]),
    );

    expect(first.healthScore).toBe(second.healthScore);
    expect(first.healthScore).toBe(100 - 12 - 6);
    expect(first.severity).toEqual({ high: 1, medium: 1, low: 0 });
    expect(
      first.categories.find((item) => item.id === "mobile")?.score,
    ).toBeLessThan(100);
    expect(first.summary).toMatch(/mobile/i);
  });
});
