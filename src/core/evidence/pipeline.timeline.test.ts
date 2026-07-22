import { describe, expect, it } from "vitest";
import { buildTimeline } from "@/core/evidence/pipeline";
import type { WebsiteScan } from "@/features/scanner/types";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";

function mockScan(
  accessibilityScan: WebsiteScan["accessibilityScan"],
): WebsiteScan {
  return {
    id: "scan-test",
    url: "https://example.com",
    hostname: "example.com",
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:00:05.000Z",
    metadata: {
      title: "Example",
      description: null,
      url: "https://example.com",
      finalUrl: "https://example.com",
    },
    captures: [
      {
        viewport: "desktop",
        size: { width: 1440, height: 900 },
        imageSize: { width: 1440, height: 3600 },
        screenshot: "data:image/png;base64,abc",
        capturedAt: "2026-01-01T00:00:02.000Z",
      },
    ],
    html: "",
    componentMap: {
      headings: [],
      buttons: [],
      navigationLinks: [],
      visibleText: "",
    },
    errors: [],
    status: "completed",
    domEvidence: [],
    accessibilityScan,
    axeResults: accessibilityScan.violations,
    pageStructure: EMPTY_PAGE_STRUCTURE,
    captureDiagnostics: EMPTY_CAPTURE_DIAGNOSTICS,
  };
}

describe("buildTimeline accessibility status", () => {
  it("marks accessibility as failed when the scan fails", () => {
    const timeline = buildTimeline(
      mockScan({
        status: "failed",
        error: "module is not defined",
        violations: [],
      }),
    );

    const accessibility = timeline.find(
      (event) => event.id === "accessibility-scanned",
    );
    expect(accessibility?.status).toBe("failed");
  });
});
