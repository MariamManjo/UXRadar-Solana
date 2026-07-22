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
  critical: "bg-red-500/20 text-red-300 ring-1 ring-red-500/30",
  high: "bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/30",
  medium: "bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/25",
  low: "bg-zinc-500/15 text-zinc-300 ring-1 ring-zinc-500/20",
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
    <div className="grid grid-cols-1 gap-1 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-4">
      <dt className="text-[11px] font-medium text-fg-dim">{label}</dt>
      <dd
        className={`text-[13px] leading-relaxed ${
          emphasis ? "text-fg" : "text-fg-dim"
        }`}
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

  const severityLabel =
    finding.severity === "critical" ? "high" : finding.severity;

  return (
    <article className="overflow-hidden rounded-lg border border-border/80 bg-surface/20">
      {primaryEvidence && (
        <div className="border-b border-border/80 bg-surface-2/40 p-3 sm:p-4">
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
            frameHeight={200}
          />
        </div>
      )}

      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${SEVERITY_STYLES[finding.severity]}`}
            >
              {severityLabel}
            </span>
            <span className="text-[11px] text-fg-dim">
              {formatFindingViewport(finding)}
            </span>
          </div>
          <h4 className="text-[15px] font-medium leading-snug tracking-tight text-fg">
            {finding.title}
          </h4>
        </div>

        <dl className="space-y-3">
          <ScanRow label="Issue">{buildFindingSummaryLine(finding)}</ScanRow>
          <ScanRow label="Why it matters">
            {buildFindingImpactLine(finding)}
          </ScanRow>
          <ScanRow label="Recommendation" emphasis>
            {buildFindingFixLine(finding)}
          </ScanRow>
        </dl>

        <details className="border-t border-border/80 pt-3">
          <summary className="cursor-pointer text-[12px] font-medium text-fg-dim">
            Developer Fix
          </summary>
          <p className="mt-2 font-mono text-[12px] leading-relaxed text-fg">
            {finding.developerFix}
          </p>
        </details>

        {(primaryEvidence?.ruleReference || primaryEvidence?.source) && (
          <details className="border-t border-border/80 pt-3">
            <summary className="cursor-pointer text-[12px] font-medium text-fg-dim">
              Standard
            </summary>
            <div className="mt-2 text-[12px]">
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
          <div className="border-t border-border/80 pt-3">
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
          <div className="space-y-2 border-t border-border/80 pt-3">
            <p className="text-[11px] text-fg-dim">Additional evidence</p>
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
                  frameHeight={160}
                />
              );
            })}
          </div>
        )}

        {developerMode && finding.limitations && (
          <p className="border-t border-border/80 pt-3 text-[11px] leading-relaxed text-fg-dim">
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
