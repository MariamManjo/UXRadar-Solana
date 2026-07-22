import type { ScannerAdapter } from "./types";
import { createMockToolResult } from "./mock-utils";

export class PageSpeedAdapter implements ScannerAdapter {
  readonly id = "pagespeed";
  readonly name = "PageSpeed Insights API";

  async scan(url: string) {
    return createMockToolResult({
      adapterId: this.id,
      adapterName: this.name,
      url,
      status: "partial",
      limitations:
        "API integration not connected. Returning representative lab metrics for UI development.",
      rawMetrics: {
        speedIndex: 4.1,
        fcpMs: 1800,
        status: "mock",
      },
      findingIds: ["finding-lcp-slow"],
    });
  }
}
