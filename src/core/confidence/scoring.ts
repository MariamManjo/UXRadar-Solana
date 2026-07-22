import type { EvidenceSource } from "@/core/evidence/types";

/** Measured facts (standards-backed scans): 95–100% */
export const MEASURED_CONFIDENCE = { min: 95, max: 100 } as const;

/** DOM + layout measurements: 85–95% */
export const DOM_CONFIDENCE = { min: 85, max: 95 } as const;

/** Heuristic observations: 50–80% */
export const HEURISTIC_CONFIDENCE = { min: 50, max: 80 } as const;

export const HYPOTHESIS_THRESHOLD = 50;

export type ConfidenceBand = "measured" | "dom" | "heuristic";

export function confidenceBandForSource(source: EvidenceSource): ConfidenceBand {
  switch (source) {
    case "accessibility_scan":
    case "html_attributes":
      return "measured";
    case "dom_inspection":
    case "computed_styles":
    case "css_inspection":
    case "playwright_screenshot":
      return "dom";
    default:
      return "heuristic";
  }
}

export function scoreConfidence(input: {
  band: ConfidenceBand;
  hasMeasurement: boolean;
  isHypothesis: boolean;
  range?: { min: number; max: number };
}): number {
  const range = input.range ?? bandRange(input.band);

  if (input.band === "measured" && input.hasMeasurement) {
    return clamp(range.max, MEASURED_CONFIDENCE.min, MEASURED_CONFIDENCE.max);
  }

  if (input.band === "dom" && input.hasMeasurement) {
    return clamp(Math.round((range.min + range.max) / 2), DOM_CONFIDENCE.min, DOM_CONFIDENCE.max);
  }

  if (input.isHypothesis) {
    return clamp(range.min, HEURISTIC_CONFIDENCE.min, HEURISTIC_CONFIDENCE.max);
  }

  return clamp(range.max - 5, HEURISTIC_CONFIDENCE.min, HEURISTIC_CONFIDENCE.max);
}

function bandRange(band: ConfidenceBand): { min: number; max: number } {
  switch (band) {
    case "measured":
      return MEASURED_CONFIDENCE;
    case "dom":
      return DOM_CONFIDENCE;
    case "heuristic":
      return HEURISTIC_CONFIDENCE;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
