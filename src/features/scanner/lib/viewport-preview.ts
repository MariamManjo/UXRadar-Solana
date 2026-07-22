import type { EvidenceReport } from "@/core/evidence/types";
import type { ViewportCapture, ViewportName } from "@/features/scanner/types";

export const VIEWPORT_ORDER: ViewportName[] = ["desktop", "tablet", "mobile"];

export const VIEWPORT_LABELS: Record<ViewportName, string> = {
  desktop: "Desktop",
  tablet: "Tablet",
  mobile: "Mobile",
};

export const VIEWPORT_WIDTHS: Record<ViewportName, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

/** Visible fold height for overview previews (page pixels). */
export const FOLD_CROP_HEIGHT: Record<ViewportName, number> = {
  desktop: 900,
  tablet: 1024,
  mobile: 844,
};

export function orderCaptures(
  captures: ViewportCapture[],
): ViewportCapture[] {
  return VIEWPORT_ORDER.map((viewport) =>
    captures.find((capture) => capture.viewport === viewport),
  ).filter((capture): capture is ViewportCapture => capture !== undefined);
}

export function getViewportFoldDimensions(viewport: ViewportName): {
  width: number;
  height: number;
} {
  return {
    width: VIEWPORT_WIDTHS[viewport],
    height: FOLD_CROP_HEIGHT[viewport],
  };
}

export function countFindingsForViewport(
  report: EvidenceReport,
  viewport: ViewportName,
): number {
  const all = [...report.findings, ...report.hypotheses];
  return all.filter((finding) => finding.viewport === viewport).length;
}

export function isMobileSpecificReport(report: EvidenceReport): boolean {
  const all = [...report.findings, ...report.hypotheses];
  return all.some((finding) => {
    return (
      finding.category === "mobile" ||
      finding.viewport === "mobile" ||
      finding.id.includes("mobile") ||
      finding.id.includes("tap-target")
    );
  });
}

export function resolveDefaultViewport(
  report: EvidenceReport,
  isDesktopUser: boolean,
): ViewportName {
  if (isMobileSpecificReport(report)) return "mobile";
  if (isDesktopUser) return "desktop";
  return "mobile";
}

export function getImageDimensions(capture: ViewportCapture): {
  width: number;
  height: number;
} {
  return {
    width: capture.imageSize?.width ?? capture.size.width,
    height: capture.imageSize?.height ?? capture.size.height,
  };
}

/** Fold frame height for a card at a given width (preserves viewport aspect). */
export function computeFoldFrameHeight(
  viewport: ViewportName,
  cardWidth: number,
): number {
  const { width, height } = getViewportFoldDimensions(viewport);
  if (cardWidth <= 0 || width <= 0) return 200;
  return cardWidth * (height / width);
}
