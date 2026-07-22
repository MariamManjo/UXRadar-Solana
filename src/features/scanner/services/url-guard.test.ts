import { afterEach, describe, expect, it } from "vitest";
import { assertPublicHttpUrl } from "@/features/scanner/services/url-guard";

describe("url-guard", () => {
  afterEach(() => {
    delete process.env.UXRADAR_ALLOW_LOCAL_SCAN;
  });

  it("accepts public https URLs", () => {
    expect(assertPublicHttpUrl("example.com")).toBe("https://example.com/");
  });

  it("rejects localhost", () => {
    expect(() => assertPublicHttpUrl("http://localhost:3000")).toThrow();
  });

  it("rejects private IP addresses", () => {
    expect(() => assertPublicHttpUrl("http://192.168.1.1")).toThrow();
  });

  it("allows local addresses when UXRADAR_ALLOW_LOCAL_SCAN=1", () => {
    process.env.UXRADAR_ALLOW_LOCAL_SCAN = "1";
    expect(assertPublicHttpUrl("http://127.0.0.1:3456/x")).toContain(
      "127.0.0.1",
    );
  });
});
