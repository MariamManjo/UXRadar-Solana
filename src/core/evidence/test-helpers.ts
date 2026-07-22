import type { Evidence, Finding } from "@/core/evidence/types";

export function mockVisualEvidence(
  overrides: Partial<Evidence> = {},
): Evidence {
  return {
    id: "ev-test",
    findingId: "finding-test",
    category: "accessibility",
    severity: "medium",
    confidence: 90,
    source: "dom_inspection",
    viewport: "desktop",
    selector: "button.cta",
    boundingBox: { x: 10, y: 20, width: 120, height: 40 },
    screenshot: null,
    domSnapshot: null,
    computedStyles: null,
    textContent: "Get started",
    ruleReference: null,
    timestamp: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function mockFinding(overrides: Partial<Finding> = {}): Finding {
  const visual = mockVisualEvidence();
  return {
    id: "finding-test",
    ruleId: "ux-heuristics.cta-competition",
    title: "Test finding",
    category: "ux-heuristics",
    severity: "medium",
    confidence: 70,
    viewport: "desktop",
    screenshotId: "desktop-scan-test",
    highlightedRegion: visual.boundingBox,
    domSelector: visual.selector,
    evidence: {
      whatSupports: "DOM inspection of CTA controls.",
      whyDetected: "Multiple primary-style CTAs were counted.",
      visualReference: "Highlighted hero region in desktop screenshot.",
    },
    measurement: {
      what: "Counted CTA keyword matches.",
      value: 4,
    },
    heuristic: {
      observation: "Competing calls to action in hero.",
      rationale: "More than three primary CTAs reduce focus.",
    },
    source: "dom_inspection",
    limitation: "Keyword heuristics may misclassify nav links.",
    limitations: "Keyword heuristics may misclassify nav links.",
    recommendation: "Use one primary CTA.",
    developerFix: "Demote secondary buttons.",
    businessImpact: "Split attention lowers conversion.",
    visualEvidence: [visual],
    hypothesisOnly: false,
    ...overrides,
  };
}
