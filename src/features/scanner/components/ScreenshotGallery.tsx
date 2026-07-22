"use client";

import { useRef, useState } from "react";
import type { ViewportCapture, ViewportName } from "@/features/scanner/types";
import {
  VIEWPORT_LABELS,
  getImageDimensions,
  getViewportFoldDimensions,
  orderCaptures,
} from "@/features/scanner/lib/viewport-preview";
import { ScreenshotLightbox } from "./ScreenshotLightbox";

type ScreenshotGalleryProps = {
  captures: ViewportCapture[];
  hostname: string;
};

/** Compact preview heights (~45% of prior 520px compact frame). */
const PREVIEW_HEIGHT = 280;

type ViewportPreviewCardProps = {
  capture: ViewportCapture;
  hostname: string;
  onExpand: (trigger: HTMLElement) => void;
};

function ViewportPreviewCard({
  capture,
  hostname,
  onExpand,
}: ViewportPreviewCardProps) {
  const label = VIEWPORT_LABELS[capture.viewport];
  const { width: vpWidth, height: foldHeight } = getViewportFoldDimensions(
    capture.viewport,
  );
  const { width: imageWidth, height: imageHeight } =
    getImageDimensions(capture);

  return (
    <article className="flex min-w-0 flex-col rounded-lg border border-border/80 bg-surface/30 p-3">
      <div className="mb-3">
        <h3 className="text-[12px] font-medium text-fg">{label}</h3>
        <p className="font-mono text-[10px] text-fg-dim">
          {vpWidth} × {foldHeight}
        </p>
      </div>

      <div
        className="relative w-full overflow-hidden rounded-md border border-border bg-bg"
        style={{
          height: PREVIEW_HEIGHT,
          aspectRatio: `${vpWidth} / ${foldHeight}`,
          maxHeight: PREVIEW_HEIGHT,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={capture.screenshot}
          alt={`${label} preview of ${hostname}`}
          className="h-full w-full object-cover object-top"
          width={imageWidth}
          height={imageHeight}
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-bg/90 to-transparent" />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={(event) => onExpand(event.currentTarget)}
          className="rounded-md border border-border px-3 py-1.5 text-[12px] font-medium text-fg transition-colors hover:border-accent hover:text-accent"
        >
          Expand
        </button>
        <button
          type="button"
          onClick={(event) => onExpand(event.currentTarget)}
          className="rounded-md px-3 py-1.5 text-[12px] font-medium text-fg-dim transition-colors hover:text-accent"
        >
          View full page
        </button>
      </div>
    </article>
  );
}

export function ScreenshotGallery({
  captures,
  hostname,
}: ScreenshotGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const orderedCaptures = orderCaptures(captures);

  if (orderedCaptures.length === 0) return null;

  const openLightbox = (viewport: ViewportName, trigger: HTMLElement) => {
    const index = orderedCaptures.findIndex(
      (item) => item.viewport === viewport,
    );
    returnFocusRef.current = trigger;
    setLightboxIndex(index >= 0 ? index : 0);
  };

  return (
    <section className="w-full min-w-0 space-y-4">
      <div>
        <h3 className="text-[15px] font-medium text-fg">Viewport previews</h3>
        <p className="mt-1 text-[12px] text-fg-dim">
          Compact captures of {hostname}. Expand to inspect the full page.
        </p>
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-3">
        {orderedCaptures.map((capture) => (
          <ViewportPreviewCard
            key={capture.viewport}
            capture={capture}
            hostname={hostname}
            onExpand={(trigger) => openLightbox(capture.viewport, trigger)}
          />
        ))}
      </div>

      {lightboxIndex !== null && (
        <ScreenshotLightbox
          captures={orderedCaptures}
          initialIndex={lightboxIndex}
          hostname={hostname}
          returnFocusRef={returnFocusRef}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </section>
  );
}
