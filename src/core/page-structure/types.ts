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
};
