import { describe, expect, it } from "vitest";
import { RULE_REGISTRY, getRuleByFindingId } from "@/core/rules/registry";

describe("rule registry", () => {
  it("defines metadata for every static finding id", () => {
    expect(RULE_REGISTRY.length).toBeGreaterThanOrEqual(18);
    expect(getRuleByFindingId("finding-missing-labels")?.category).toBe("forms");
    expect(getRuleByFindingId("finding-cta-competition")?.category).toBe(
      "ux-heuristics",
    );
  });

  it("resolves dynamic finding ids", () => {
    expect(getRuleByFindingId("finding-axe-color-contrast-0")?.id).toBe(
      "accessibility.axe-violation",
    );
    expect(getRuleByFindingId("finding-small-tap-target-a.cta")?.category).toBe(
      "mobile",
    );
  });

  it("includes confidence ranges on every rule", () => {
    for (const rule of RULE_REGISTRY) {
      expect(rule.confidenceRange.min).toBeGreaterThanOrEqual(50);
      expect(rule.confidenceRange.max).toBeLessThanOrEqual(100);
      expect(rule.confidenceRange.min).toBeLessThanOrEqual(rule.confidenceRange.max);
    }
  });
});
