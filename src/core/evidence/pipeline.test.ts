import { describe, expect, it } from "vitest";
import { buildEvidenceReport } from "@/core/evidence/pipeline";
import type { WebsiteScan } from "@/features/scanner/types";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";

function mockScan(overrides: Partial<WebsiteScan> = {}): WebsiteScan {
  return {
    id: "scan-test",
    url: "https://example.com",
    hostname: "example.com",
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:00:05.000Z",
    metadata: {
      title: "Example",
      description: null,
      url: "https://example.com",
      finalUrl: "https://example.com",
    },
    captures: [
      {
        viewport: "desktop",
        size: { width: 1440, height: 900 },
        imageSize: { width: 1440, height: 900 },
        screenshot: "data:image/png;base64,abc",
        capturedAt: "2026-01-01T00:00:02.000Z",
      },
      {
        viewport: "tablet",
        size: { width: 768, height: 1024 },
        imageSize: { width: 768, height: 1024 },
        screenshot: "data:image/png;base64,def",
        capturedAt: "2026-01-01T00:00:03.000Z",
      },
      {
        viewport: "mobile",
        size: { width: 390, height: 844 },
        imageSize: { width: 390, height: 844 },
        screenshot: "data:image/png;base64,ghi",
        capturedAt: "2026-01-01T00:00:04.000Z",
      },
    ],
    html: "<html></html>",
    componentMap: {
      headings: [],
      buttons: [],
      navigationLinks: [],
      visibleText: "Welcome to our product",
    },
    errors: [],
    status: "completed",
    domEvidence: [],
    accessibilityScan: { status: "completed", violations: [] },
    axeResults: [],
    pageStructure: EMPTY_PAGE_STRUCTURE,
    captureDiagnostics: EMPTY_CAPTURE_DIAGNOSTICS,
    ...overrides,
  };
}

describe("buildEvidenceReport", () => {
  it("never returns findings without evidence", () => {
    const report = buildEvidenceReport(mockScan());
    for (const finding of [...report.findings, ...report.hypotheses]) {
      expect(finding.visualEvidence.length).toBeGreaterThan(0);
      expect(finding.evidence.whatSupports.length).toBeGreaterThan(0);
      expect(finding.limitation.length).toBeGreaterThan(0);
    }
  });

  it("detects missing alt with evidence", () => {
    const report = buildEvidenceReport(
      mockScan({
        domEvidence: [
          {
            viewport: "desktop",
            elements: [
              {
                selector: "img.hero",
                boundingBox: { x: 10, y: 20, width: 200, height: 100 },
                computedStyles: { width: "200px", height: "100px" },
                textContent: "",
                outerHTML: '<img class="hero" src="/hero.png">',
                viewport: "desktop",
              },
            ],
          },
        ],
      }),
    );

    const altFinding = report.findings.find((f) =>
      f.id.startsWith("finding-missing-alt"),
    );
    expect(altFinding).toBeDefined();
    expect(altFinding?.visualEvidence[0]?.domSnapshot).toContain("<img");
  });

  it("places trust hypotheses in hypotheses section", () => {
    const report = buildEvidenceReport(
      mockScan({
        componentMap: {
          headings: [],
          buttons: [],
          navigationLinks: [],
          visibleText: "Buy now. Limited offer.",
        },
      }),
    );

    const trust = report.hypotheses.find(
      (f) => f.id === "finding-missing-trust-signals",
    );
    expect(trust).toBeDefined();
    expect(trust?.hypothesisOnly).toBe(true);
  });

  it("builds an 8-step timeline", () => {
    const report = buildEvidenceReport(mockScan());
    expect(report.timeline).toHaveLength(8);
    expect(report.timeline[0]?.label).toBe("Page opened");
    expect(report.timeline.at(-1)?.label).toBe("Report generated");
  });

  it("includes a server-side report hash and page focus", () => {
    const report = buildEvidenceReport(mockScan());
    expect(report.reportHash).toMatch(/^[a-f0-9]{64}$/);
    expect(report.pageFocus.pageType).toBeTruthy();
    expect(Array.isArray(report.pageFocus.recommendedGoals)).toBe(true);
  });
});
