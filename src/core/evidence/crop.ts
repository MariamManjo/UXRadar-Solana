import type { BoundingBox, ViewportName } from "@/core/evidence/types";

export function cropScreenshot(
  screenshotDataUrl: string,
  box: BoundingBox,
  viewportWidth: number,
  viewportHeight: number,
): string | null {
  if (!screenshotDataUrl.startsWith("data:image/png;base64,")) {
    return null;
  }

  const padding = 8;
  const x = Math.max(0, box.x - padding);
  const y = Math.max(0, box.y - padding);
  const width = Math.min(box.width + padding * 2, viewportWidth - x);
  const height = Math.min(box.height + padding * 2, viewportHeight - y);

  if (width <= 0 || height <= 0) return null;

  // Return metadata crop descriptor; client renders overlay from bounding box.
  // Server-side image cropping would need sharp — keep crop coords in evidence.
  return JSON.stringify({ x, y, width, height, source: screenshotDataUrl });
}

export function getScreenshotForViewport(
  captures: Array<{ viewport: ViewportName; screenshot: string; size: { width: number; height: number } }>,
  viewport: ViewportName,
): { screenshot: string; width: number; height: number } | null {
  const capture = captures.find((c) => c.viewport === viewport);
  if (!capture) return null;
  return {
    screenshot: capture.screenshot,
    width: capture.size.width,
    height: capture.size.height,
  };
}

export interface CropDescriptor {
  x: number;
  y: number;
  width: number;
  height: number;
  source: string;
}

export function parseCropDescriptor(
  screenshot: string | null,
): CropDescriptor | null {
  if (!screenshot || !screenshot.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(screenshot) as CropDescriptor;
    if (parsed.source && typeof parsed.x === "number") return parsed;
  } catch {
    return null;
  }
  return null;
}
