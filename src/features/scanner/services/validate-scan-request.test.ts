import { describe, expect, it } from "vitest";
import { validateScanRequest } from "@/features/scanner/services/validate-scan-request";

describe("validateScanRequest", () => {
  it("accepts a public https URL", () => {
    const result = validateScanRequest({ url: "example.com" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.normalizedUrl).toBe("https://example.com/");
    }
  });

  it("rejects missing url field", () => {
    const result = validateScanRequest({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.stage).toBe("request_body");
    }
  });

  it("rejects localhost URLs before Playwright runs", () => {
    const result = validateScanRequest({ url: "http://127.0.0.1" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.stage).toBe("url_validation");
      expect(result.error).toContain("local or private");
    }
  });
});
