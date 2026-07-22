import type { ScannerAdapter } from "./types";
import { createMockToolResult } from "./mock-utils";

export class AIInterpretationAdapter implements ScannerAdapter {
  readonly id = "ai-interpretation";
  readonly name = "AI Interpretation Layer";

  async scan(url: string, options?: { goal?: string }) {
    return createMockToolResult({
      adapterId: this.id,
      adapterName: this.name,
      url,
      status: "success",
      limitations:
        "Interpretations are hypotheses derived from heuristics and page context. All outputs require manual validation before acting on business decisions.",
      rawMetrics: {
        model: "mock",
        goal: options?.goal ?? "general",
      },
      findingIds: ["finding-cta-hierarchy", "finding-trust-signals"],
    });
  }
}
