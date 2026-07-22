"use client";

import type { Evidence } from "@/core/evidence/types";
import { parseCropDescriptor } from "@/core/evidence/crop";
import { EvidenceHighlightFrame } from "./EvidenceHighlightFrame";

const VIEWPORT_WIDTHS: Record<Evidence["viewport"], number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

const SOURCE_LABELS: Record<Evidence["source"], string> = {
  dom_inspection: "DOM inspection",
  playwright_screenshot: "Screenshot",
  accessibility_scan: "Accessibility scan",
  lighthouse: "Lighthouse",
  css_inspection: "CSS inspection",
  html_attributes: "HTML attributes",
  computed_styles: "Computed styles",
  page_text: "Page text",
  navigation_structure: "Navigation",
  visual_heuristic: "Visual heuristic",
};

type EvidenceViewerProps = {
  evidence: Evidence;
  developerMode: boolean;
  fullScreenshot?: string | null;
  viewportWidth?: number;
  viewportHeight?: number;
  imageWidth?: number;
  imageHeight?: number;
  onOpenFullCapture?: () => void;
  compact?: boolean;
  hideHeader?: boolean;
  hideVisual?: boolean;
  frameHeight?: number;
};

function extractAriaAttributes(domSnapshot: string | null): string | null {
  if (!domSnapshot) return null;
  const matches = domSnapshot.match(/\saria-[a-z-]+="[^"]*"/gi);
  if (!matches || matches.length === 0) return null;
  return matches.join(" ");
}

export function EvidenceViewer({
  evidence,
  developerMode,
  fullScreenshot,
  viewportWidth = 1440,
  viewportHeight = 900,
  imageWidth,
  imageHeight,
  onOpenFullCapture,
  compact = false,
  hideHeader = false,
  hideVisual = false,
  frameHeight,
}: EvidenceViewerProps) {
  const crop = parseCropDescriptor(evidence.screenshot);
  const imageSrc =
    crop?.source ?? fullScreenshot ?? evidence.screenshot ?? null;
  const highlightBox = crop
    ? { x: crop.x, y: crop.y, width: crop.width, height: crop.height }
    : evidence.boundingBox;
  const displayWidth = imageWidth ?? viewportWidth;
  const displayHeight = imageHeight ?? viewportHeight;

  const viewportLabel = `${evidence.viewport.charAt(0).toUpperCase()}${evidence.viewport.slice(1)} · ${VIEWPORT_WIDTHS[evidence.viewport]}px`;

  return (
    <div className={compact ? "min-w-0" : "space-y-2"}>
      {imageSrc && !hideVisual && (
        <EvidenceHighlightFrame
          imageSrc={imageSrc}
          boundingBox={highlightBox}
          imageWidth={displayWidth}
          imageHeight={displayHeight}
          viewportLabel={viewportLabel}
          onOpenFullCapture={onOpenFullCapture}
          frameHeight={frameHeight ?? (compact ? 200 : 240)}
          showHeader={!hideHeader}
        />
      )}

      {developerMode && (
        <details className="border-t border-border pt-2">
          <summary className="cursor-pointer text-[11px] font-medium text-fg-dim">
            Technical evidence
          </summary>
          <dl className="mt-3 space-y-3 text-[12px]">
            <div>
              <dt className="text-fg-dim">ARIA</dt>
              <dd className="mt-0.5 font-mono text-[11px] text-fg">
                {extractAriaAttributes(evidence.domSnapshot) ?? "Not captured"}
              </dd>
            </div>
            <div>
              <dt className="text-fg-dim">DOM selector</dt>
              <dd className="mt-0.5 font-mono text-[11px] text-fg">
                {evidence.selector}
              </dd>
            </div>
            <div>
              <dt className="text-fg-dim">XPath</dt>
              <dd className="mt-0.5 font-mono text-[11px] text-fg-dim">
                Not captured
              </dd>
            </div>
            <div>
              <dt className="text-fg-dim">CSS selector</dt>
              <dd className="mt-0.5 font-mono text-[11px] text-fg">
                {evidence.selector}
              </dd>
            </div>
            {evidence.computedStyles && (
              <div>
                <dt className="text-fg-dim">Computed styles</dt>
                <dd className="mt-0.5 max-h-32 overflow-auto font-mono text-[10px] text-fg-dim">
                  {JSON.stringify(evidence.computedStyles, null, 2)}
                </dd>
              </div>
            )}
            {evidence.ruleReference && (
              <div>
                <dt className="text-fg-dim">WCAG reference</dt>
                <dd className="mt-0.5 text-fg">
                  <a
                    href={evidence.ruleReference.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline"
                  >
                    {evidence.ruleReference.standard}:{" "}
                    {evidence.ruleReference.label}
                  </a>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-fg-dim">Source</dt>
              <dd className="mt-0.5 text-fg">
                {SOURCE_LABELS[evidence.source]}
              </dd>
            </div>
            {evidence.domSnapshot && (
              <div>
                <dt className="text-fg-dim">DOM snapshot</dt>
                <dd className="mt-0.5 max-h-32 overflow-auto font-mono text-[10px] whitespace-pre-wrap text-fg-dim">
                  {evidence.domSnapshot}
                </dd>
              </div>
            )}
          </dl>
        </details>
      )}
    </div>
  );
}
