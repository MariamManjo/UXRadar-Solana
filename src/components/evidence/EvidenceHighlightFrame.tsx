"use client";

import { useEffect, useRef, useState } from "react";
import type { BoundingBox } from "@/core/evidence/types";

type EvidenceHighlightFrameProps = {
  imageSrc: string;
  boundingBox: BoundingBox | null;
  imageWidth: number;
  imageHeight: number;
  viewportLabel: string;
  onOpenFullCapture?: () => void;
  frameHeight?: number;
  showHeader?: boolean;
};

function computeFocusLayout(
  box: BoundingBox,
  imageWidth: number,
  imageHeight: number,
  containerWidth: number,
  containerHeight: number,
  padding = 36,
) {
  const focusX = Math.max(0, box.x - padding);
  const focusY = Math.max(0, box.y - padding);
  const focusW = Math.min(imageWidth - focusX, box.width + padding * 2);
  const focusH = Math.min(imageHeight - focusY, box.height + padding * 2);

  const scale = Math.max(
    containerWidth / Math.max(focusW, 1),
    containerHeight / Math.max(focusH, 1),
  );

  const imgW = imageWidth * scale;
  const imgH = imageHeight * scale;
  const offsetX = -focusX * scale + (containerWidth - focusW * scale) / 2;
  const offsetY = -focusY * scale + (containerHeight - focusH * scale) / 2;

  return {
    imgW,
    imgH,
    offsetX,
    offsetY,
    highlightLeft: box.x * scale + offsetX,
    highlightTop: box.y * scale + offsetY,
    highlightWidth: box.width * scale,
    highlightHeight: box.height * scale,
  };
}

export function EvidenceHighlightFrame({
  imageSrc,
  boundingBox,
  imageWidth,
  imageHeight,
  viewportLabel,
  onOpenFullCapture,
  frameHeight = 220,
  showHeader = true,
}: EvidenceHighlightFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(400);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const update = () => setContainerWidth(node.clientWidth || 400);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-w-0 space-y-1">
      {showHeader && (
        <FrameHeader
          viewportLabel={viewportLabel}
          onOpenFullCapture={onOpenFullCapture}
        />
      )}
      <div
        ref={containerRef}
        className="relative w-full min-w-0 overflow-hidden rounded-sm bg-surface-2"
        style={{ height: frameHeight }}
      >
        {!boundingBox ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageSrc}
            alt="Evidence screenshot"
            className="h-full w-full object-contain object-top"
          />
        ) : (
          <HighlightedRegion
            imageSrc={imageSrc}
            box={boundingBox}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            containerWidth={containerWidth}
            containerHeight={frameHeight}
          />
        )}
      </div>
      {!showHeader && onOpenFullCapture && (
        <button
          type="button"
          onClick={onOpenFullCapture}
          className="text-[11px] text-fg-dim transition-colors hover:text-accent"
        >
          View full page
        </button>
      )}
    </div>
  );
}

function HighlightedRegion({
  imageSrc,
  box,
  imageWidth,
  imageHeight,
  containerWidth,
  containerHeight,
}: {
  imageSrc: string;
  box: BoundingBox;
  imageWidth: number;
  imageHeight: number;
  containerWidth: number;
  containerHeight: number;
}) {
  const layout = computeFocusLayout(
    box,
    imageWidth,
    imageHeight,
    containerWidth,
    containerHeight,
  );

  const arrowTargetX = layout.highlightLeft + layout.highlightWidth / 2;
  const showArrow = layout.highlightTop > 28;

  return (
    <>
      <div
        className="absolute"
        style={{
          width: layout.imgW,
          height: layout.imgH,
          left: layout.offsetX,
          top: layout.offsetY,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt="Highlighted evidence region"
          className="block h-full w-full"
          draggable={false}
        />
      </div>

      <div
        className="pointer-events-none absolute animate-highlight border-[3px] border-highlight-border bg-highlight/35"
        style={{
          left: layout.highlightLeft,
          top: layout.highlightTop,
          width: layout.highlightWidth,
          height: layout.highlightHeight,
          boxShadow:
            "0 0 0 2px rgba(94, 234, 212, 0.55), 0 0 20px rgba(94, 234, 212, 0.28), 0 0 0 9999px rgba(0, 0, 0, 0.78)",
        }}
        aria-hidden
      />

      {showArrow && (
        <div
          className="pointer-events-none absolute z-10 text-accent"
          style={{
            left: arrowTargetX - 8,
            top: 6,
          }}
          aria-hidden
        >
          <svg width="16" height="20" viewBox="0 0 16 20" fill="currentColor">
            <path d="M8 20 L0 8 h5 V0 h6 v8 h5 Z" />
          </svg>
        </div>
      )}
    </>
  );
}

function FrameHeader({
  viewportLabel,
  onOpenFullCapture,
}: {
  viewportLabel: string;
  onOpenFullCapture?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-fg-dim">{viewportLabel}</span>
      {onOpenFullCapture && (
        <button
          type="button"
          onClick={onOpenFullCapture}
          className="text-[10px] text-fg-dim transition-colors hover:text-accent"
        >
          View full page
        </button>
      )}
    </div>
  );
}
