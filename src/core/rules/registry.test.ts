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
    expect(getRuleByFindingId("finding-axe-color-contrast__desktop__n0")?.id).toBe(
      "accessibility.axe-violation",
    );
    expect(
      getRuleByFindingId("finding-small-tap-target__mobile__button__n0")?.category,
    ).toBe("mobile");
    expect(
      getRuleByFindingId("finding-missing-alt__desktop__img.hero__n0")?.id,
    ).toBe("accessibility.missing-alt");
  });

  it("includes confidence ranges on every rule", () => {
    for (const rule of RULE_REGISTRY) {
      expect(rule.confidenceRange.min).toBeGreaterThanOrEqual(50);
      expect(rule.confidenceRange.max).toBeLessThanOrEqual(100);
      expect(rule.confidenceRange.min).toBeLessThanOrEqual(rule.confidenceRange.max);
    }
  });
});
