import type { ScannerAdapter } from "./types";
import { createMockToolResult } from "./mock-utils";

export class AxeAccessibilityAdapter implements ScannerAdapter {
  readonly id = "axe";
  readonly name = "axe-core Accessibility";

  async scan(url: string) {
    return createMockToolResult({
      adapterId: this.id,
      adapterName: this.name,
      url,
      status: "success",
      limitations:
        "Automated checks cover approximately 30–40% of WCAG success criteria. Manual review is required for full conformance assessment.",
      rawMetrics: {
        violations: 2,
        passes: 41,
        incomplete: 3,
        engineVersion: "4.10.2",
      },
      findingIds: ["finding-contrast-ratio", "finding-form-labels"],
    });
  }
}
