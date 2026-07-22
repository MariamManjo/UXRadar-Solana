"use client";

import { useRef, useState, type ReactNode } from "react";
import type { BoundingBox, Finding } from "@/core/evidence/types";
import { getFindingVisualEvidence } from "@/core/evidence/types";
import type { ViewportCapture } from "@/features/scanner/types";
import {
  buildFindingFixLine,
  buildFindingImpactLine,
  buildFindingSummaryLine,
  formatFindingViewport,
} from "@/lib/evidence/evidence-copy";
import { EvidenceViewer } from "@/components/evidence/EvidenceViewer";
import { ScreenshotLightbox } from "@/features/scanner/components/ScreenshotLightbox";

const SEVERITY_STYLES: Record<Finding["severity"], string> = {
  critical: "bg-red-500/15 text-red-400",
  high: "bg-orange-500/15 text-orange-400",
  medium: "bg-amber-500/15 text-amber-400",
  low: "bg-surface text-fg-dim",
};

type FindingCardProps = {
  finding: Finding;
  developerMode: boolean;
  captures: ViewportCapture[];
  hostname: string;
};

function ScanRow({
  label,
  children,
  emphasis = false,
}: {
  label: string;
  children: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div className="grid grid-cols-[4.25rem_minmax(0,1fr)] items-baseline gap-x-3 gap-y-0">
      <dt className="text-[10px] font-medium uppercase tracking-wide text-fg-dim">
        {label}
      </dt>
      <dd
        className={`text-[12px] leading-snug ${emphasis ? "text-fg" : "text-fg-dim"}`}
      >
        {children}
      </dd>
    </div>
  );
}

export function FindingCard({
  finding,
  developerMode,
  captures,
  hostname,
}: FindingCardProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const visualEvidence = getFindingVisualEvidence(finding);
  const primaryEvidence = visualEvidence[0];
  const primaryViewport = primaryEvidence?.viewport ?? "desktop";
  const orderedCaptures = ["desktop", "tablet", "mobile"] as const;
  const galleryCaptures = orderedCaptures
    .map((viewport) => captures.find((item) => item.viewport === viewport))
    .filter((item): item is ViewportCapture => item !== undefined);
  const capture = captures.find((item) => item.viewport === primaryViewport);
  const captureIndex = galleryCaptures.findIndex(
    (item) => item.viewport === primaryViewport,
  );

  const highlightBox: BoundingBox | null =
    primaryEvidence?.boundingBox ?? null;
  const imageSize = capture?.imageSize ?? capture?.size;

  const openFullCapture = () => {
    if (!capture || captureIndex < 0) return;
    returnFocusRef.current = document.activeElement as HTMLElement;
    setLightboxIndex(captureIndex);
  };

  return (
    <article className="overflow-hidden rounded-sm border border-border">
      {primaryEvidence && (
        <div className="border-b border-border bg-surface/30 p-2 sm:p-3">
          <EvidenceViewer
            evidence={primaryEvidence}
            developerMode={false}
            fullScreenshot={capture?.screenshot}
            viewportWidth={capture?.size.width}
            viewportHeight={capture?.size.height}
            imageWidth={imageSize?.width}
            imageHeight={imageSize?.height}
            onOpenFullCapture={
              capture && captureIndex >= 0 ? openFullCapture : undefined
            }
            compact
            hideHeader
            frameHeight={260}
          />
        </div>
      )}

      <div className="space-y-2.5 px-3 py-3 sm:px-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={`rounded px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide ${SEVERITY_STYLES[finding.severity]}`}
          >
            {finding.severity}
          </span>
          <h4 className="text-[14px] font-medium leading-snug text-fg">
            {finding.title}
          </h4>
          <span className="text-[10px] text-fg-dim">
            {formatFindingViewport(finding)}
          </span>
        </div>

        <dl className="space-y-1.5">
          <ScanRow label="Problem">
            {buildFindingSummaryLine(finding)}
          </ScanRow>
          <ScanRow label="Impact">
            {buildFindingImpactLine(finding)}
          </ScanRow>
          <ScanRow label="Fix" emphasis>
            {buildFindingFixLine(finding)}
          </ScanRow>
        </dl>

        <details className="border-t border-border pt-2">
          <summary className="cursor-pointer text-[11px] font-medium text-fg-dim">
            Developer fix
          </summary>
          <p className="mt-1.5 font-mono text-[11px] leading-snug text-fg">
            {finding.developerFix}
          </p>
        </details>

        {(primaryEvidence?.ruleReference || primaryEvidence?.source) && (
          <details className="border-t border-border pt-2">
            <summary className="cursor-pointer text-[11px] font-medium text-fg-dim">
              Standard
            </summary>
            <div className="mt-1.5 text-[12px]">
              {primaryEvidence.ruleReference ? (
                <a
                  href={primaryEvidence.ruleReference.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline"
                >
                  {primaryEvidence.ruleReference.standard}:{" "}
                  {primaryEvidence.ruleReference.label}
                </a>
              ) : (
                <span className="text-fg-dim">
                  {primaryEvidence.source.replaceAll("_", " ")}
                </span>
              )}
            </div>
          </details>
        )}

        {developerMode && primaryEvidence && (
          <div className="border-t border-border pt-2">
            <EvidenceViewer
              evidence={primaryEvidence}
              developerMode={developerMode}
              fullScreenshot={capture?.screenshot}
              viewportWidth={capture?.size.width}
              viewportHeight={capture?.size.height}
              imageWidth={imageSize?.width}
              imageHeight={imageSize?.height}
              compact
              hideHeader
              hideVisual
            />
          </div>
        )}

        {developerMode && visualEvidence.length > 1 && (
          <div className="space-y-2 border-t border-border pt-2">
            <p className="text-[10px] text-fg-dim">Additional evidence</p>
            {visualEvidence.slice(1).map((item) => {
              const itemCapture = captures.find(
                (c) => c.viewport === item.viewport,
              );
              const itemImageSize =
                itemCapture?.imageSize ?? itemCapture?.size;
              return (
                <EvidenceViewer
                  key={item.id}
                  evidence={item}
                  developerMode={developerMode}
                  fullScreenshot={itemCapture?.screenshot}
                  viewportWidth={itemCapture?.size.width}
                  viewportHeight={itemCapture?.size.height}
                  imageWidth={itemImageSize?.width}
                  imageHeight={itemImageSize?.height}
                  compact
                  frameHeight={180}
                />
              );
            })}
          </div>
        )}

        {developerMode && finding.limitations && (
          <p className="border-t border-border pt-2 text-[10px] leading-snug text-fg-dim">
            {finding.limitations}
          </p>
        )}
      </div>

      {lightboxIndex !== null && galleryCaptures.length > 0 && (
        <ScreenshotLightbox
          captures={galleryCaptures}
          initialIndex={lightboxIndex}
          hostname={hostname}
          returnFocusRef={returnFocusRef}
          highlightBox={highlightBox}
          highlightImageSize={imageSize ?? null}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </article>
  );
}
