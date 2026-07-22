import { describe, expect, it } from "vitest";
import { countWords, limitWords } from "@/core/narrative/limit-words";
import { enrichFindingNarrative } from "@/core/narrative/enrich";
import { mockFinding, mockVisualEvidence } from "@/core/evidence/test-helpers";

describe("enrichFindingNarrative", () => {
  it("replaces technical titles with consultant headlines", () => {
    const enriched = enrichFindingNarrative(
      mockFinding({
        id: "finding-missing-labels",
        ruleId: "forms.missing-label",
        title: "Form field missing an accessible label",
        category: "forms",
        severity: "high",
        confidence: 98,
        visualEvidence: [
          mockVisualEvidence({
            findingId: "finding-missing-labels",
            textContent: "Email",
            selector: "input.email",
          }),
        ],
      }),
    );
    expect(enriched.title).toBe("A form field has no clear label");
    expect(enriched.title).not.toMatch(/accessible label/i);
  });

  it("keeps all narrative fields under 60 words", () => {
    const enriched = enrichFindingNarrative(
      mockFinding({ id: "finding-missing-labels", ruleId: "forms.missing-label" }),
    );
    expect(countWords(enriched.problem ?? "")).toBeLessThanOrEqual(60);
    expect(countWords(enriched.whyItMatters ?? "")).toBeLessThanOrEqual(60);
    expect(countWords(enriched.businessImpact)).toBeLessThanOrEqual(60);
    expect(countWords(enriched.recommendation)).toBeLessThanOrEqual(60);
  });

  it("translates axe contrast violations without lighthouse wording", () => {
    const enriched = enrichFindingNarrative(
      mockFinding({
        id: "finding-axe-color-contrast-0",
        ruleId: "accessibility.axe-violation",
        title: "Elements must have sufficient color contrast",
        visualEvidence: [
          mockVisualEvidence({
            findingId: "finding-axe-color-contrast-0",
            textContent:
              "Fix any of the following: Element has insufficient color contrast",
          }),
        ],
      }),
    );

    expect(enriched.title).toMatch(/hard to read/i);
    expect(enriched.problem).toMatch(/low contrast/i);
    expect(enriched.recommendation).not.toMatch(/wcag|lighthouse|contrast ratio/i);
    expect(enriched.title).not.toMatch(/must have sufficient/i);
  });

  it("preserves original developer fix when present", () => {
    const enriched = enrichFindingNarrative(
      mockFinding({
        id: "finding-missing-labels",
        developerFix: "Add label for input.email",
      }),
    );
    expect(enriched.developerFix).toContain("input.email");
  });
});

describe("limitWords", () => {
  it("truncates long copy with ellipsis", () => {
    const long = "word ".repeat(80);
    expect(limitWords(long, 60).endsWith("…")).toBe(true);
  });
});
