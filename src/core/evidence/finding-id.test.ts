import { describe, expect, it } from "vitest";
import {
  buildFindingId,
  ensureUniqueFindingIds,
  evidenceFingerprint,
  uniqueFindingReactKey,
} from "./finding-id";
import { runMobileAccessibilityRules } from "@/core/rules/accessibility-rules";
import { createRuleContext } from "@/core/rules/context";
import type { WebsiteScan } from "@/features/scanner/types";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";
import { classifyPage } from "@/features/goals/page-classifier";

function mockScanWithTwoSmallButtons(): WebsiteScan {
  return {
    id: "scan-dup-keys",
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
        viewport: "mobile",
        size: { width: 390, height: 844 },
        imageSize: { width: 390, height: 844 },
        screenshot: "data:image/png;base64,abc",
        capturedAt: "2026-01-01T00:00:04.000Z",
      },
    ],
    html: "<html></html>",
    componentMap: {
      headings: [],
      buttons: [],
      navigationLinks: [],
      visibleText: "Welcome",
    },
    errors: [],
    status: "completed",
    domEvidence: [
      {
        viewport: "mobile",
        elements: [
          {
            selector: "button",
            boundingBox: { x: 10, y: 20, width: 30, height: 20 },
            computedStyles: { width: "30px", height: "20px" },
            textContent: "Buy",
            outerHTML: "<button class='a'>Buy</button>",
            viewport: "mobile",
          },
          {
            selector: "button",
            boundingBox: { x: 50, y: 80, width: 28, height: 18 },
            computedStyles: { width: "28px", height: "18px" },
            textContent: "Sell",
            outerHTML: "<button class='b'>Sell</button>",
            viewport: "mobile",
          },
        ],
      },
    ],
    accessibilityScan: { status: "completed", violations: [] },
    axeResults: [],
    pageStructure: EMPTY_PAGE_STRUCTURE,
    captureDiagnostics: EMPTY_CAPTURE_DIAGNOSTICS,
  };
}

describe("finding-id", () => {
  it("builds deterministic IDs from rule + evidence identity", () => {
    const first = buildFindingId({
      ruleKey: "finding-small-tap-target",
      viewport: "mobile",
      selector: "button",
      fingerprint: "10x20x30x20",
      occurrence: 0,
    });
    const second = buildFindingId({
      ruleKey: "finding-small-tap-target",
      viewport: "mobile",
      selector: "button",
      fingerprint: "10x20x30x20",
      occurrence: 0,
    });

    expect(first).toBe(second);
    expect(first).toContain("finding-small-tap-target");
    expect(first).toContain("mobile");
    expect(first).toContain("button");
    expect(first).toContain("10x20x30x20");
    expect(first).toContain("n0");
  });

  it("fingerprints different elements with the same selector differently", () => {
    const a = evidenceFingerprint({
      selector: "button",
      boundingBox: { x: 10, y: 20, width: 30, height: 20 },
      domSnapshot: "<button class='a'>Buy</button>",
    });
    const b = evidenceFingerprint({
      selector: "button",
      boundingBox: { x: 50, y: 80, width: 28, height: 18 },
      domSnapshot: "<button class='b'>Sell</button>",
    });
    expect(a).not.toBe(b);
  });

  it("assigns unique IDs for two findings from the same rule on different elements", () => {
    const scan = mockScanWithTwoSmallButtons();
    const classification = classifyPage(scan);
    const ctx = createRuleContext(scan, classification, scan.completedAt);
    const findings = runMobileAccessibilityRules(ctx);

    expect(findings.length).toBeGreaterThanOrEqual(2);
    const ids = findings.map((finding) => finding.id);
    expect(new Set(ids).size).toBe(ids.length);

    const [first, second] = findings;
    expect(first?.id).toContain("finding-small-tap-target");
    expect(second?.id).toContain("finding-small-tap-target");
    expect(first?.id).not.toBe(second?.id);
    expect(first?.domSelector).toBe("button");
    expect(second?.domSelector).toBe("button");
  });

  it("ensureUniqueFindingIds is deterministic for legacy duplicates", () => {
    const input = [
      { id: "finding-dup" },
      { id: "finding-dup" },
      { id: "finding-ok" },
    ];
    const once = ensureUniqueFindingIds(input);
    const twice = ensureUniqueFindingIds(input);
    expect(once.map((item) => item.id)).toEqual(twice.map((item) => item.id));
    expect(once.map((item) => item.id)).toEqual([
      "finding-dup__n0",
      "finding-dup__n1",
      "finding-ok",
    ]);
  });

  it("uniqueFindingReactKey falls back without relying on index alone", () => {
    const used = new Set<string>();
    const a = uniqueFindingReactKey({ id: "same" }, 0, used);
    const b = uniqueFindingReactKey({ id: "same" }, 1, used);
    expect(a).toBe("same");
    expect(b).toBe("same__react-1-1");
    expect(a).not.toBe(b);
  });
});
