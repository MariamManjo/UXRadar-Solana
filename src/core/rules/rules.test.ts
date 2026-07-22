import { describe, expect, it } from "vitest";
import { classifyPage } from "@/features/goals/page-classifier";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";
import { createRuleContext, runEvidenceRules } from "@/core/rules";
import type { WebsiteScan } from "@/features/scanner/types";

function mockScan(overrides: Partial<WebsiteScan> = {}): WebsiteScan {
  return {
    id: "scan-rules",
    url: "https://example.com",
    hostname: "example.com",
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:00:01.000Z",
    metadata: {
      title: "Welcome",
      description: "Product landing",
      url: "https://example.com",
      finalUrl: "https://example.com",
    },
    captures: [
      {
        viewport: "desktop",
        size: { width: 1440, height: 900 },
        imageSize: { width: 1440, height: 2000 },
        screenshot: "data:image/png;base64,abc",
        capturedAt: "2026-01-01T00:00:01.000Z",
      },
    ],
    html: "<html><body><h1>Welcome</h1></body></html>",
    componentMap: {
      headings: [{ level: 1, text: "Welcome" }],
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

describe("runEvidenceRules", () => {
  it("flags missing footer with evidence", () => {
    const scan = mockScan();
    const classification = classifyPage(scan);
    const findings = runEvidenceRules(
      createRuleContext(scan, classification, scan.completedAt),
    );

    const footer = findings.find((f) => f.id === "finding-missing-footer");
    expect(footer).toBeDefined();
    expect(footer?.highlightedRegion).not.toBeNull();
    expect(footer?.measurement ?? footer?.heuristic).toBeTruthy();
    expect(footer?.evidence.whatSupports.length).toBeGreaterThan(0);
    expect(footer?.limitation.length).toBeGreaterThan(0);
  });

  it("detects small mobile tap targets", () => {
    const scan = mockScan({
      domEvidence: [
        {
          viewport: "mobile",
          elements: [
            {
              selector: "button.cta",
              boundingBox: { x: 10, y: 10, width: 30, height: 30 },
              computedStyles: { width: "30px", height: "30px" },
              textContent: "Go",
              outerHTML: '<button class="cta">Go</button>',
              viewport: "mobile",
            },
          ],
        },
      ],
    });
    const classification = classifyPage(scan);
    const findings = runEvidenceRules(
      createRuleContext(scan, classification, scan.completedAt),
    );

    expect(
      findings.some((finding) => finding.id.startsWith("finding-small-tap-target")),
    ).toBe(true);
  });
});
