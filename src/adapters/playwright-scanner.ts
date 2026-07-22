import type { ScannerAdapter } from "./types";
import { createMockToolResult } from "./mock-utils";

export class PlaywrightScanner implements ScannerAdapter {
  readonly id = "playwright";
  readonly name = "Playwright DOM Scanner";

  async scan(url: string) {
    return createMockToolResult({
      adapterId: this.id,
      adapterName: this.name,
      url,
      status: "success",
      limitations:
        "DOM structure and layout measurements only. Does not evaluate subjective design quality.",
      rawMetrics: {
        domNodes: 847,
        interactiveElements: 34,
        viewportWidth: 1440,
        viewportHeight: 900,
      },
      findingIds: ["finding-tap-targets", "finding-form-labels"],
    });
  }
}
