import {
  HEURISTIC_CONFIDENCE,
  HYPOTHESIS_THRESHOLD,
  MEASURED_CONFIDENCE,
  DOM_CONFIDENCE,
} from "./scoring";

/** @deprecated Use scoring bands directly. Kept for rule call-site compatibility. */
export const CONFIDENCE = {
  STANDARDS: MEASURED_CONFIDENCE.max,
  DOM_SCREENSHOT: DOM_CONFIDENCE.max,
  VISUAL_HEURISTIC: HEURISTIC_CONFIDENCE.max - 5,
  AI_INTERPRETATION: HEURISTIC_CONFIDENCE.min + 10,
  HYPOTHESIS_THRESHOLD,
} as const;

export type ConfidenceTier =
  | "measured"
  | "dom"
  | "heuristic"
  | "hypothesis";

export { HYPOTHESIS_THRESHOLD } from "./scoring";

export function getConfidenceTier(score: number): ConfidenceTier {
  if (score >= MEASURED_CONFIDENCE.min) return "measured";
  if (score >= DOM_CONFIDENCE.min) return "dom";
  if (score >= HEURISTIC_CONFIDENCE.min) return "heuristic";
  return "hypothesis";
}

export function shouldShowByDefault(confidence: number): boolean {
  return confidence >= HYPOTHESIS_THRESHOLD;
}

export function confidenceLabel(score: number): string {
  const tier = getConfidenceTier(score);
  const labels: Record<ConfidenceTier, string> = {
    measured: "Measured fact",
    dom: "DOM measurement",
    heuristic: "Heuristic observation",
    hypothesis: "Hypothesis requiring validation",
  };
  return `${score}% · ${labels[tier]}`;
}
