import { describe, expect, it } from "vitest";
import type { EvidenceReport } from "@/core/evidence/types";
import {
  computeFoldFrameHeight,
  countFindingsForViewport,
  getViewportFoldDimensions,
  isMobileSpecificReport,
  resolveDefaultViewport,
} from "./viewport-preview";

describe("viewport-preview", () => {
  it("preserves viewport fold aspect ratio for card frames", () => {
    const desktop = getViewportFoldDimensions("desktop");
    const width = 720;
    const height = computeFoldFrameHeight("desktop", width);
    expect(height).toBeCloseTo(width * (desktop.height / desktop.width), 1);
  });

  it("counts findings per viewport", () => {
    const report = {
      findings: [
        { id: "a", viewport: "mobile" },
        { id: "b", viewport: "desktop" },
      ],
      hypotheses: [],
    } as unknown as EvidenceReport;

    expect(countFindingsForViewport(report, "mobile")).toBe(1);
    expect(countFindingsForViewport(report, "desktop")).toBe(1);
    expect(countFindingsForViewport(report, "tablet")).toBe(0);
  });

  it("defaults to mobile for mobile-specific reports on desktop", () => {
    const report = {
      findings: [
        {
          id: "tap-target-small",
          category: "mobile",
          viewport: "mobile",
        },
      ],
      hypotheses: [],
    } as unknown as EvidenceReport;

    expect(isMobileSpecificReport(report)).toBe(true);
    expect(resolveDefaultViewport(report, true)).toBe("mobile");
  });

  it("defaults to desktop for desktop users without mobile issues", () => {
    const report = {
      findings: [
        {
          id: "heading",
          category: "accessibility",
          viewport: "desktop",
        },
      ],
      hypotheses: [],
    } as unknown as EvidenceReport;

    expect(resolveDefaultViewport(report, true)).toBe("desktop");
  });
});
