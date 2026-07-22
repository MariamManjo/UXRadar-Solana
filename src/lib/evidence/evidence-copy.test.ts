import { describe, expect, it } from "vitest";
import {
  buildCollapsedEvidenceSummary,
  buildFindingFixLine,
  buildFindingImpactLine,
  buildFindingSummaryLine,
  buildWhyFlaggedSentence,
} from "@/lib/evidence/evidence-copy";
import { enrichFindingNarrative } from "@/core/narrative/enrich";
import { mockFinding, mockVisualEvidence } from "@/core/evidence/test-helpers";

const tapTargetFinding = mockFinding({
  id: "finding-small-tap-target-a.cta",
  ruleId: "mobile.small-tap-target",
  title: "Tap target measures 14×50px",
  category: "mobile",
  viewport: "mobile",
  visualEvidence: [
    mockVisualEvidence({
      viewport: "mobile",
      selector: "a.feedback",
      boundingBox: { x: 10, y: 20, width: 50, height: 14 },
      textContent: "feedback",
      domSnapshot: '<a class="feedback">feedback</a>',
    }),
  ],
  recommendation: "Increase interactive targets to at least 44×44px.",
  businessImpact: "Undersized targets may increase mis-taps on mobile.",
  developerFix: "Set min-height and min-width to 44px",
  limitation: "Measured at 390px viewport only.",
});

const ctaFinding = mockFinding({
  id: "finding-cta-competition",
  visualEvidence: [
    mockVisualEvidence({
      selector: "section.hero",
      boundingBox: { x: 0, y: 80, width: 1200, height: 400 },
      textContent: "5 primary-style CTAs detected",
    }),
  ],
});

describe("evidence-copy", () => {
  it("uses consultant problem copy instead of pixel measurements", () => {
    const enriched = enrichFindingNarrative(tapTargetFinding);
    const sentence = buildFindingSummaryLine(enriched);

    expect(sentence).not.toMatch(/\d+×\d+px/);
    expect(sentence).toContain("difficult to tap");
    expect(buildWhyFlaggedSentence(enriched)).toContain("difficult to tap");
  });

  it("combines why-it-matters and business impact for the impact row", () => {
    const enriched = enrichFindingNarrative(tapTargetFinding);
    const impact = buildFindingImpactLine(enriched);

    expect(impact).toMatch(/thumb|hesitate|missed taps|mobile/i);
    expect(impact).not.toMatch(/44×44/);
  });

  it("references highlighted screenshot in evidence summary", () => {
    const enriched = enrichFindingNarrative(tapTargetFinding);
    expect(buildCollapsedEvidenceSummary(enriched)).toContain("feedback");
    expect(enriched.visualEvidence[0]?.textContent).toMatch(/highlighted area/i);
  });

  it("rewrites CTA competition in human language", () => {
    const enriched = enrichFindingNarrative(ctaFinding);

    expect(enriched.title).not.toMatch(/CTAs detected/i);
    expect(buildFindingSummaryLine(enriched)).toContain("competing actions");
    expect(buildFindingFixLine(enriched)).toMatch(/one primary action/i);
  });
});
