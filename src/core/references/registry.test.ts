import { describe, expect, it } from "vitest";
import { getReference, resolveAxeReference } from "@/core/references/registry";

describe("reference registry", () => {
  it("returns WCAG references by id", () => {
    const ref = getReference("wcag-2.2-1.1.1");
    expect(ref).not.toBeNull();
    expect(ref?.standard).toBe("WCAG 2.2");
    expect(ref?.url).toContain("w3.org");
  });

  it("resolves axe tags to references", () => {
    const ref = resolveAxeReference(["wcag2aa"]);
    expect(ref?.standard).toBe("WCAG 2.2");
  });

  it("returns null for unknown ids", () => {
    expect(getReference("unknown-id")).toBeNull();
  });
});
