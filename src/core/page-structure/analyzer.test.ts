import { describe, expect, it } from "vitest";
import { getSection, hasSectionType } from "./analyzer";
import type { PageStructureAnalysis } from "./types";

function structure(
  sections: PageStructureAnalysis["sections"],
): PageStructureAnalysis {
  return {
    sections,
    detectedTypes: [...new Set(sections.map((section) => section.type))],
    primaryCta: null,
  };
}

describe("page structure helpers", () => {
  it("detects section types", () => {
    const analysis = structure([
      {
        type: "navigation",
        selector: "nav",
        label: "Navigation",
        confidence: 90,
        boundingBox: { x: 0, y: 0, width: 1440, height: 72 },
      },
      {
        type: "hero",
        selector: "section.hero",
        label: "Hero",
        confidence: 88,
        boundingBox: { x: 0, y: 72, width: 1440, height: 500 },
      },
    ]);

    expect(hasSectionType(analysis, "navigation")).toBe(true);
    expect(hasSectionType(analysis, "pricing")).toBe(false);
    expect(getSection(analysis, "hero")?.selector).toBe("section.hero");
  });
});
