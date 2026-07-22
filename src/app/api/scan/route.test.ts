import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/scan/route";

const runPlaywrightScan = vi.fn();

vi.mock("@/features/scanner/services/playwright-scanner", () => ({
  runPlaywrightScan: (...args: unknown[]) => runPlaywrightScan(...args),
}));

describe("POST /api/scan", () => {
  beforeEach(() => {
    runPlaywrightScan.mockReset();
  });

  it("returns 400 when url validation fails before Playwright runs", async () => {
    const response = await POST(
      new Request("http://localhost/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "http://localhost:3000" }),
      }),
    );

    expect(response.status).toBe(400);
    expect(runPlaywrightScan).not.toHaveBeenCalled();

    const payload = await response.json();
    expect(payload).toMatchObject({
      success: false,
      stage: "url_validation",
    });
  });

  it("returns 422 with playwright_scan stage when the scan fails", async () => {
    runPlaywrightScan.mockResolvedValue({
      id: "scan-fail",
      url: "https://example.com/",
      hostname: "example.com",
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T00:00:01.000Z",
      metadata: {
        title: "",
        description: null,
        url: "https://example.com/",
        finalUrl: "https://example.com/",
      },
      captures: [],
      html: "",
      componentMap: {
        headings: [],
        buttons: [],
        navigationLinks: [],
        visibleText: "",
      },
      errors: [
        {
          type: "navigation",
          message: "desktop: Timeout 45000ms exceeded",
          timestamp: "2026-01-01T00:00:01.000Z",
        },
      ],
      status: "failed",
      failureReason: "desktop: Timeout 45000ms exceeded",
      failureStack: "Error: desktop: Timeout 45000ms exceeded",
      domEvidence: [],
      accessibilityScan: {
        status: "failed",
        error: "desktop: Timeout 45000ms exceeded",
        violations: [],
      },
      axeResults: [],
      pageStructure: {
        sections: [],
        detectedTypes: [],
        primaryCta: null,
      },
      captureDiagnostics: {
        lazyImagesTriggered: 0,
        scrollDepthPx: 0,
        hasStickyHeader: false,
        hasInfiniteScroll: false,
        preScrollHeight: 0,
        postScrollHeight: 0,
        captureWarnings: [],
      },
    });

    const response = await POST(
      new Request("http://localhost/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com" }),
      }),
    );

    expect(response.status).toBe(422);

    const payload = await response.json();
    expect(payload).toEqual({
      success: false,
      stage: "playwright_scan",
      error: "desktop: Timeout 45000ms exceeded",
      details: expect.objectContaining({
        parsedUrl: "https://example.com/",
        failureReason: "desktop: Timeout 45000ms exceeded",
        captureCount: 0,
      }),
    });
  });
});
