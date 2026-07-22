import { describe, expect, it } from "vitest";
import { assertPublicHttpUrl } from "@/features/scanner/services/url-guard";

describe("url-guard", () => {
  it("accepts public https URLs", () => {
    expect(assertPublicHttpUrl("example.com")).toBe("https://example.com/");
  });

  it("rejects localhost", () => {
    expect(() => assertPublicHttpUrl("http://localhost:3000")).toThrow();
  });

  it("rejects private IP addresses", () => {
    expect(() => assertPublicHttpUrl("http://192.168.1.1")).toThrow();
  });
});
