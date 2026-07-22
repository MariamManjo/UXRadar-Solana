import type { BoundingBox } from "@/core/evidence/types";

export type PageSectionType =
  | "navigation"
  | "hero"
  | "cta"
  | "pricing"
  | "testimonials"
  | "faq"
  | "footer"
  | "content";

export interface DetectedSection {
  type: PageSectionType;
  selector: string;
  label: string;
  confidence: number;
  boundingBox: BoundingBox;
}

export interface PrimaryCta {
  selector: string;
  text: string;
  boundingBox: BoundingBox;
}

export interface PageStructureAnalysis {
  sections: DetectedSection[];
  detectedTypes: PageSectionType[];
  primaryCta: PrimaryCta | null;
}

export interface CaptureDiagnostics {
  lazyImagesTriggered: number;
  scrollDepthPx: number;
  hasStickyHeader: boolean;
  hasInfiniteScroll: boolean;
  preScrollHeight: number;
  postScrollHeight: number;
  captureWarnings: string[];
  /** Optional extended pipeline diagnostics (present on resilient scans). */
  stages?: Array<{
    stage: string;
    viewport?: string;
    status: string;
    startedAt: string;
    endedAt?: string;
    durationMs?: number;
    detail?: string;
    attempt?: number;
  }>;
  overlaysDismissed?: string[];
  frameworkHints?: string[];
  navigationRecoveries?: number;
  retries?: number;
  finalUrl?: string;
  visualStabilityMs?: number;
  pageIdentity?: string;
}

export const EMPTY_PAGE_STRUCTURE: PageStructureAnalysis = {
  sections: [],
  detectedTypes: [],
  primaryCta: null,
};

export const EMPTY_CAPTURE_DIAGNOSTICS: CaptureDiagnostics = {
  lazyImagesTriggered: 0,
  scrollDepthPx: 0,
  hasStickyHeader: false,
  hasInfiniteScroll: false,
  preScrollHeight: 0,
  postScrollHeight: 0,
  captureWarnings: [],
  stages: [],
  overlaysDismissed: [],
  frameworkHints: [],
  navigationRecoveries: 0,
  retries: 0,
  finalUrl: "",
  visualStabilityMs: 0,
  pageIdentity: "",
};
