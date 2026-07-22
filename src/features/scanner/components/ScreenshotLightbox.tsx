"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import type { BoundingBox } from "@/core/evidence/types";
import type { ViewportCapture } from "@/features/scanner/types";
import { VIEWPORT_LABELS } from "@/features/scanner/lib/viewport-preview";

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5] as const;

type ZoomMode = "fit-width" | "actual-size" | number;

type ScreenshotLightboxProps = {
  captures: ViewportCapture[];
  initialIndex: number;
  hostname: string;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
  highlightBox?: BoundingBox | null;
  highlightImageSize?: { width: number; height: number } | null;
};

function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
) {
  useEffect(() => {
    if (!active || !containerRef.current) return;

    const root = containerRef.current;
    const selector =
      'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const nodes = Array.from(
        root.querySelectorAll<HTMLElement>(selector),
      ).filter((node) => !node.hasAttribute("disabled"));

      if (nodes.length === 0) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [active, containerRef]);
}

function resolveDisplayWidth(
  zoom: ZoomMode,
  contentWidth: number,
  imageWidth: number,
): number {
  if (contentWidth <= 0) return imageWidth;
  if (zoom === "fit-width") return contentWidth;
  if (zoom === "actual-size") return imageWidth;
  return imageWidth * zoom;
}

function getZoomPercent(
  zoom: ZoomMode,
  contentWidth: number,
  imageWidth: number,
): number {
  if (imageWidth <= 0) return 100;
  const width = resolveDisplayWidth(zoom, contentWidth, imageWidth);
  return Math.round((width / imageWidth) * 100);
}

function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function nextZoomStep(current: ZoomMode, direction: 1 | -1): ZoomMode {
  const scale =
    typeof current === "number"
      ? current
      : current === "actual-size"
        ? 1
        : 0.75;

  const index = ZOOM_STEPS.findIndex((step) => step >= scale - 0.001);
  const baseIndex = index === -1 ? ZOOM_STEPS.length - 1 : index;
  const nextIndex = Math.max(
    0,
    Math.min(ZOOM_STEPS.length - 1, baseIndex + direction),
  );
  return ZOOM_STEPS[nextIndex];
}

function IssueHighlightOverlay({
  box,
  scale,
}: {
  box: BoundingBox;
  scale: number;
}) {
  return (
    <div
      className="pointer-events-none absolute border-2 border-accent bg-accent/5"
      style={{
        left: box.x * scale,
        top: box.y * scale,
        width: box.width * scale,
        height: box.height * scale,
        boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
      }}
      aria-hidden
    />
  );
}

export function ScreenshotLightbox({
  captures,
  initialIndex,
  hostname,
  onClose,
  returnFocusRef,
  highlightBox = null,
  highlightImageSize = null,
}: ScreenshotLightboxProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const savedScrollY = useRef(0);
  const dragState = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  const isClient = useIsClient();
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState<ZoomMode>("fit-width");
  const [contentWidth, setContentWidth] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const capture = captures[index];
  const label = capture ? VIEWPORT_LABELS[capture.viewport] : "Screenshot";
  const imageSize = capture?.imageSize ?? capture?.size;

  const handleClose = useCallback(() => {
    onClose();
    requestAnimationFrame(() => {
      returnFocusRef?.current?.focus();
    });
  }, [onClose, returnFocusRef]);

  const selectIndex = useCallback((next: number) => {
    setIndex(next);
    setZoom("fit-width");
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
  }, []);

  const zoomIn = useCallback(() => {
    setZoom((current) => {
      if (current === "fit-width") return 1;
      if (current === "actual-size") return 1.25;
      return nextZoomStep(current, 1);
    });
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((current) => {
      if (current === "fit-width") return 0.75;
      if (current === "actual-size") return 0.75;
      return nextZoomStep(current, -1);
    });
  }, []);

  useEffect(() => {
    savedScrollY.current = window.scrollY;
    const { style } = document.body;
    const previous = {
      overflow: style.overflow,
      position: style.position,
      top: style.top,
      width: style.width,
    };

    style.overflow = "hidden";
    style.position = "fixed";
    style.top = `-${savedScrollY.current}px`;
    style.width = "100%";

    return () => {
      style.overflow = previous.overflow;
      style.position = previous.position;
      style.top = previous.top;
      style.width = previous.width;
      window.scrollTo(0, savedScrollY.current);
    };
  }, []);

  useEffect(() => {
    backButtonRef.current?.focus();
  }, []);

  useFocusTrap(dialogRef, true);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;

    const updateSize = () => setContentWidth(node.clientWidth);
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      if (event.deltaY < 0) zoomIn();
      else zoomOut();
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [zoomIn, zoomOut]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomIn();
      }
      if (event.key === "-") {
        event.preventDefault();
        zoomOut();
      }
      if (event.key === "0") {
        event.preventDefault();
        setZoom("fit-width");
        scrollRef.current?.scrollTo({ top: 0, left: 0 });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose, zoomIn, zoomOut]);

  const handlePanStart = useCallback(
    (event: React.MouseEvent) => {
      if (!imageSize || !scrollRef.current) return;
      const displayWidth = resolveDisplayWidth(
        zoom,
        contentWidth,
        imageSize.width,
      );
      if (displayWidth <= contentWidth) return;

      dragState.current = {
        active: true,
        startX: event.clientX,
        startY: event.clientY,
        scrollLeft: scrollRef.current.scrollLeft,
        scrollTop: scrollRef.current.scrollTop,
      };
      setIsDragging(true);
    },
    [contentWidth, imageSize, zoom],
  );

  const handlePanMove = useCallback((event: React.MouseEvent) => {
    if (!dragState.current.active || !scrollRef.current) return;
    const dx = event.clientX - dragState.current.startX;
    const dy = event.clientY - dragState.current.startY;
    scrollRef.current.scrollLeft = dragState.current.scrollLeft - dx;
    scrollRef.current.scrollTop = dragState.current.scrollTop - dy;
  }, []);

  const handlePanEnd = useCallback(() => {
    dragState.current.active = false;
    setIsDragging(false);
  }, []);

  const handleDoubleClick = useCallback(() => {
    setZoom((current) =>
      current === "fit-width" ? "actual-size" : "fit-width",
    );
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
  }, []);

  if (!isClient || !capture || !imageSize) return null;

  const displayWidth = resolveDisplayWidth(zoom, contentWidth, imageSize.width);
  const zoomPercent = getZoomPercent(zoom, contentWidth, imageSize.width);
  const imageScale = imageSize.width > 0 ? displayWidth / imageSize.width : 1;
  const canPan = displayWidth > contentWidth;

  const showHighlight =
    highlightBox &&
    highlightImageSize &&
    highlightImageSize.width === imageSize.width &&
    highlightImageSize.height === imageSize.height;

  const content = (
    <div className="fixed inset-0 z-[200]">
      <button
        type="button"
        className="absolute inset-0 bg-black/85"
        aria-label="Close inspector"
        onClick={handleClose}
      />

      <div
        ref={dialogRef}
        className="relative flex h-full flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="sticky top-0 z-20 flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 bg-[#08080a] px-3 py-2 sm:gap-3 sm:px-4">
          <button
            ref={backButtonRef}
            type="button"
            onClick={handleClose}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded border border-border px-3 text-[12px] font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span aria-hidden>←</span>
            <span>Back to report</span>
          </button>

          <div
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-md border border-border p-0.5 [scrollbar-width:none]"
            role="tablist"
            aria-label="Viewport"
          >
            {captures.map((item, captureIndex) => {
              const active = captureIndex === index;
              return (
                <button
                  key={item.viewport}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectIndex(captureIndex)}
                  className={`min-h-11 shrink-0 rounded px-3 text-[11px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                    active
                      ? "bg-accent-dim font-medium text-accent"
                      : "text-fg-dim hover:text-fg"
                  }`}
                >
                  {VIEWPORT_LABELS[item.viewport]}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={zoomOut}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border text-[16px] text-fg hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              aria-label="Zoom out"
            >
              −
            </button>
            <span className="min-w-[3rem] text-center font-mono text-[11px] text-fg-dim">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={zoomIn}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border text-[16px] text-fg hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom("fit-width");
                scrollRef.current?.scrollTo({ top: 0, left: 0 });
              }}
              className={`hidden min-h-11 rounded border px-2.5 text-[11px] sm:inline-flex sm:items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                zoom === "fit-width"
                  ? "border-accent bg-accent-dim text-accent"
                  : "border-border text-fg-dim hover:text-fg"
              }`}
            >
              Fit width
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom("actual-size");
                scrollRef.current?.scrollTo({ top: 0, left: 0 });
              }}
              className={`hidden min-h-11 rounded border px-2.5 text-[11px] sm:inline-flex sm:items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                zoom === "actual-size"
                  ? "border-accent bg-accent-dim text-accent"
                  : "border-border text-fg-dim hover:text-fg"
              }`}
            >
              Actual size
            </button>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded border border-border px-3 text-[18px] leading-none text-fg transition-colors hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            aria-label="Close inspector"
          >
            ×
          </button>
        </header>

        <p id={titleId} className="sr-only">
          {label} full-page screenshot of {hostname}, {imageSize.width} by{" "}
          {imageSize.height} pixels
        </p>

        <div
          ref={scrollRef}
          className={`viewport-preview-scroll min-h-0 flex-1 overflow-auto px-3 py-4 sm:px-6 ${
            canPan ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
          }`}
          onMouseDown={handlePanStart}
          onMouseMove={handlePanMove}
          onMouseUp={handlePanEnd}
          onMouseLeave={handlePanEnd}
        >
          <div
            className="relative mx-auto"
            style={{ width: displayWidth > 0 ? displayWidth : "100%" }}
            onDoubleClick={handleDoubleClick}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={capture.screenshot}
              alt={`${label} full-page screenshot of ${hostname}`}
              className="block h-auto w-full select-none"
              style={{ width: displayWidth > 0 ? displayWidth : "100%" }}
              width={imageSize.width}
              height={imageSize.height}
              draggable={false}
            />
            {showHighlight && (
              <IssueHighlightOverlay box={highlightBox} scale={imageScale} />
            )}
          </div>
        </div>

        <footer className="shrink-0 border-t border-white/10 bg-[#08080a] px-4 py-2 text-center text-[11px] text-fg-dim">
          {label} · {imageSize.width} × {imageSize.height}px · {zoomPercent}%
          {showHighlight ? " · Issue highlighted" : ""}
        </footer>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
