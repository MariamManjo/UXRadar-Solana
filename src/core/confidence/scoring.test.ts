import { describe, expect, it } from "vitest";
import { scoreConfidence } from "@/core/confidence/scoring";

describe("confidence scoring", () => {
  it("scores measured facts at 95–100%", () => {
    const score = scoreConfidence({
      band: "measured",
      hasMeasurement: true,
      isHypothesis: false,
      range: { min: 95, max: 100 },
    });
    expect(score).toBeGreaterThanOrEqual(95);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("scores DOM measurements at 85–95%", () => {
    const score = scoreConfidence({
      band: "dom",
      hasMeasurement: true,
      isHypothesis: false,
      range: { min: 85, max: 95 },
    });
    expect(score).toBeGreaterThanOrEqual(85);
    expect(score).toBeLessThanOrEqual(95);
  });

  it("scores heuristics at 50–80%", () => {
    const score = scoreConfidence({
      band: "heuristic",
      hasMeasurement: false,
      isHypothesis: true,
      range: { min: 50, max: 70 },
    });
    expect(score).toBeGreaterThanOrEqual(50);
    expect(score).toBeLessThanOrEqual(80);
  });
});
