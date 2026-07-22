import { describe, expect, it } from "vitest";
import { CONFIDENCE, shouldShowByDefault } from "@/core/confidence/levels";

describe("confidence levels", () => {
  it("shows findings at or above 50% by default", () => {
    expect(shouldShowByDefault(CONFIDENCE.STANDARDS)).toBe(true);
    expect(shouldShowByDefault(CONFIDENCE.DOM_SCREENSHOT)).toBe(true);
    expect(shouldShowByDefault(CONFIDENCE.VISUAL_HEURISTIC)).toBe(true);
    expect(shouldShowByDefault(CONFIDENCE.AI_INTERPRETATION)).toBe(true);
    expect(shouldShowByDefault(49)).toBe(false);
  });
});
