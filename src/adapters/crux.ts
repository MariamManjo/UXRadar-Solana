import type { ScannerAdapter } from "./types";
import { createMockToolResult } from "./mock-utils";

export class CruxAdapter implements ScannerAdapter {
  readonly id = "crux";
  readonly name = "Chrome UX Report";

  async scan(url: string) {
    return createMockToolResult({
      adapterId: this.id,
      adapterName: this.name,
      url,
      status: "skipped",
      limitations:
        "CrUX API not connected. Origin-level field data unavailable for this URL.",
      rawMetrics: {
        status: "mock_unavailable",
      },
      findingIds: [],
    });
  }
}
