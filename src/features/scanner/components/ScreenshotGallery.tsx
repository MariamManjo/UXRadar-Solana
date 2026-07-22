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

/** Fixed screenshot area inside compact cards. */
const COMPACT_FRAME_HEIGHT = 520;
const TABLET_IMAGE_MAX_WIDTH = 760;
const MOBILE_IMAGE_MAX_WIDTH = 390;

type DesktopViewportCardProps = {
  capture: ViewportCapture;
  hostname: string;
  onInspect: (trigger: HTMLElement) => void;
  className?: string;
};

function DesktopViewportCard({
  capture,
  hostname,
  onInspect,
  className = "",
}: DesktopViewportCardProps) {
  const label = VIEWPORT_LABELS[capture.viewport];
  const { width: vpWidth, height: foldHeight } = getViewportFoldDimensions(
    capture.viewport,
  );
  const { width: imageWidth, height: imageHeight } =
    getImageDimensions(capture);

  return (
    <article className={`flex min-w-0 flex-col ${className}`}>
      <div className="mb-4">
        <h3 className="text-[12px] font-medium text-fg">{label}</h3>
        <p className="font-mono text-[10px] text-fg-dim">
          {vpWidth} × {foldHeight}
        </p>
      </div>

      <div
        className="viewport-preview-scroll w-full min-w-0 overflow-x-hidden overflow-y-auto rounded-sm border border-border bg-bg"
        style={{ aspectRatio: `${vpWidth} / ${foldHeight}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={capture.screenshot}
          alt={`${label} screenshot of ${hostname}`}
          className="block h-auto w-full"
          width={imageWidth}
          height={imageHeight}
          draggable={false}
        />
      </div>

      <button
        type="button"
        onClick={(event) => onInspect(event.currentTarget)}
        className="mt-3 inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded border border-border px-3 text-[12px] font-medium text-fg transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Inspect full page
      </button>
    </article>
  );
}

type CompactViewportCardProps = {
  capture: ViewportCapture;
  hostname: string;
  onInspect: (trigger: HTMLElement) => void;
};

function CompactViewportCard({
  capture,
  hostname,
  onInspect,
}: CompactViewportCardProps) {
  const label = VIEWPORT_LABELS[capture.viewport];
  const { width: vpWidth, height: foldHeight } = getViewportFoldDimensions(
    capture.viewport,
  );
  const { width: imageWidth, height: imageHeight } =
    getImageDimensions(capture);
  const isMobile = capture.viewport === "mobile";
  const imageMaxWidth = isMobile
    ? MOBILE_IMAGE_MAX_WIDTH
    : TABLET_IMAGE_MAX_WIDTH;

  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className="mb-4 shrink-0">
        <h3 className="text-[12px] font-medium text-fg">{label}</h3>
        <p className="font-mono text-[10px] text-fg-dim">
          {vpWidth} × {foldHeight}
        </p>
      </div>

      <div
        className="viewport-preview-scroll flex shrink-0 items-start justify-center overflow-x-hidden overflow-y-auto rounded-sm border border-border bg-bg"
        style={{ height: COMPACT_FRAME_HEIGHT }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={capture.screenshot}
          alt={`${label} screenshot of ${hostname}`}
          className="block h-auto w-full"
          style={{ maxWidth: imageMaxWidth }}
          width={imageWidth}
          height={imageHeight}
          draggable={false}
        />
      </div>

      <div className="min-h-3 flex-1 max-sm:hidden" aria-hidden />

      <button
        type="button"
        onClick={(event) => onInspect(event.currentTarget)}
        className="mt-3 inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded border border-border px-3 text-[12px] font-medium text-fg transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:mt-0"
      >
        Inspect full page
      </button>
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
  const desktopCapture = orderedCaptures.find(
    (item) => item.viewport === "desktop",
  );
  const tabletCapture = orderedCaptures.find(
    (item) => item.viewport === "tablet",
  );
  const mobileCapture = orderedCaptures.find(
    (item) => item.viewport === "mobile",
  );
  const compactCaptures = [tabletCapture, mobileCapture].filter(
    (item): item is ViewportCapture => item !== undefined,
  );

  if (orderedCaptures.length === 0) return null;

  const openLightbox = (viewport: ViewportName, trigger: HTMLElement) => {
    const index = orderedCaptures.findIndex(
      (item) => item.viewport === viewport,
    );
    returnFocusRef.current = trigger;
    setLightboxIndex(index >= 0 ? index : 0);
  };

  return (
    <div className="w-full min-w-0 space-y-3">
      <div>
        <h3 className="text-[13px] font-medium text-fg">Viewport comparison</h3>
        <p className="mt-0.5 text-[11px] text-fg-dim">{hostname}</p>
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] xl:items-start">
        {desktopCapture && (
          <DesktopViewportCard
            capture={desktopCapture}
            hostname={hostname}
            onInspect={(trigger) => openLightbox("desktop", trigger)}
            className="min-w-0 md:col-span-2 xl:col-span-1"
          />
        )}

        {compactCaptures.length > 0 && (
          <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 sm:grid-cols-2 sm:items-stretch md:col-span-2 xl:col-span-1">
            {compactCaptures.map((capture) => (
              <div
                key={capture.viewport}
                className="flex min-h-0 min-w-0 flex-col sm:h-[620px]"
              >
                <CompactViewportCard
                  capture={capture}
                  hostname={hostname}
                  onInspect={(trigger) =>
                    openLightbox(capture.viewport, trigger)
                  }
                />
              </div>
            ))}
          </div>
        )}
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
    </div>
  );
}
