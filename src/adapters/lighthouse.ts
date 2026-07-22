import type { ScannerAdapter } from "./types";
import { createMockToolResult } from "./mock-utils";

export class LighthouseAdapter implements ScannerAdapter {
  readonly id = "lighthouse";
  readonly name = "Lighthouse";

  async scan(url: string) {
    return createMockToolResult({
      adapterId: this.id,
      adapterName: this.name,
      url,
      status: "success",
      limitations:
        "Lab data from a simulated environment. Does not reflect real-user network conditions.",
      rawMetrics: {
        performanceScore: 62,
        lcpMs: 3200,
        cls: 0.14,
        tbtMs: 480,
        lighthouseVersion: "12.1.0",
      },
      findingIds: ["finding-lcp-slow"],
    });
  }
}
