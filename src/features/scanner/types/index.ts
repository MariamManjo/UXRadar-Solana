import type {
  AccessibilityScanResult,
  AxeViolationSnapshot,
  ViewportDomEvidence,
} from "@/core/evidence/types";
import type {
  CaptureDiagnostics,
  PageStructureAnalysis,
} from "@/core/page-structure/types";

export type ViewportName = "desktop" | "tablet" | "mobile";

export type {
  AccessibilityScanResult,
  AxeViolationSnapshot,
  DomElementSnapshot,
  ViewportDomEvidence,
} from "@/core/evidence/types";

export interface ViewportSize {
  width: number;
  height: number;
}

export interface ViewportCapture {
  viewport: ViewportName;
  /** Viewport dimensions used for DOM coordinate mapping. */
  size: ViewportSize;
  /** Actual full-page screenshot pixel dimensions. */
  imageSize: ViewportSize;
  screenshot: string;
  capturedAt: string;
}

export interface PageMetadata {
  title: string;
  description: string | null;
  url: string;
  finalUrl: string;
}

export interface HeadingNode {
  level: number;
  text: string;
}

export interface ButtonInfo {
  text: string;
  type: string | null;
  href: string | null;
  selector: string;
}

export interface NavLink {
  text: string;
  href: string;
}

export interface ComponentMap {
  headings: HeadingNode[];
  buttons: ButtonInfo[];
  navigationLinks: NavLink[];
  visibleText: string;
}

export type ScanErrorType = "console" | "network" | "navigation" | "timeout";

export interface ScanError {
  type: ScanErrorType;
  message: string;
  url?: string;
  timestamp: string;
}

export type WebsiteScanStatus = "completed" | "failed";

export interface WebsiteScan {
  id: string;
  url: string;
  hostname: string;
  startedAt: string;
  completedAt: string;
  metadata: PageMetadata;
  captures: ViewportCapture[];
  html: string;
  componentMap: ComponentMap;
  errors: ScanError[];
  status: WebsiteScanStatus;
  failureReason?: string;
  failureStack?: string;
  domEvidence: ViewportDomEvidence[];
  accessibilityScan: AccessibilityScanResult;
  axeResults: AxeViolationSnapshot[];
  pageStructure: PageStructureAnalysis;
  captureDiagnostics: CaptureDiagnostics;
}

export const SCAN_VIEWPORTS: Array<{
  viewport: ViewportName;
  width: number;
  height: number;
}> = [
  { viewport: "desktop", width: 1440, height: 900 },
  { viewport: "tablet", width: 768, height: 1024 },
  { viewport: "mobile", width: 390, height: 844 },
];

export type ScanTimelineStageId =
  | "opening"
  | "capturing_desktop"
  | "capturing_tablet"
  | "capturing_mobile"
  | "reading_layout"
  | "detecting_components"
  | "preparing_analysis"
  | "complete";

export interface ScanTimelineStage {
  id: ScanTimelineStageId;
  label: string;
}

export const SCAN_TIMELINE_STAGES: ScanTimelineStage[] = [
  { id: "opening", label: "Opening website" },
  { id: "capturing_desktop", label: "Capturing desktop" },
  { id: "capturing_tablet", label: "Capturing tablet" },
  { id: "capturing_mobile", label: "Capturing mobile" },
  { id: "reading_layout", label: "Reading layout" },
  { id: "detecting_components", label: "Detecting components" },
  { id: "preparing_analysis", label: "Preparing analysis" },
  { id: "complete", label: "Complete" },
];
