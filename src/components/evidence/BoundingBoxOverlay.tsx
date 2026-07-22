"use client";

import type { BoundingBox } from "@/core/evidence/types";

type BoundingBoxOverlayProps = {
  box: BoundingBox;
  containerWidth: number;
  containerHeight: number;
  label?: string;
};

export function BoundingBoxOverlay({
  box,
  containerWidth,
  containerHeight,
  label,
}: BoundingBoxOverlayProps) {
  const scaleX = containerWidth > 0 ? 100 / containerWidth : 0;
  const scaleY = containerHeight > 0 ? 100 / containerHeight : 0;

  return (
    <div
      className="pointer-events-none absolute border-[3px] border-highlight-border bg-highlight/30 animate-highlight"
      style={{
        left: `${box.x * scaleX}%`,
        top: `${box.y * scaleY}%`,
        width: `${box.width * scaleX}%`,
        height: `${box.height * scaleY}%`,
        boxShadow:
          "0 0 0 1px rgba(94, 234, 212, 0.55), 0 0 18px rgba(94, 234, 212, 0.25)",
      }}
      aria-hidden
    >
      {label && (
        <span className="absolute -top-5 left-0 rounded bg-surface px-1 font-mono text-[9px] text-accent">
          {label}
        </span>
      )}
    </div>
  );
}
