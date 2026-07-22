"use client";

import type { WebsiteScan } from "@/features/scanner/types";
import type { EvidenceReport } from "@/core/evidence/types";
import { ScanPipelineTimeline } from "@/components/timeline/ScanPipelineTimeline";

type ScanStatusSummaryProps = {
  scan: WebsiteScan;
  report: EvidenceReport;
  developerMode: boolean;
};

function getScanDurationSeconds(scan: WebsiteScan): number {
  const start = new Date(scan.startedAt).getTime();
  const end = new Date(scan.completedAt).getTime();
  if (!start || !end || end <= start) return 0;
  return Math.round((end - start) / 1000);
}

export function ScanStatusSummary({
  scan,
  report,
  developerMode,
}: ScanStatusSummaryProps) {
  const seconds = getScanDurationSeconds(scan);

  return (
    <div className="space-y-1">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-fg">
        <li className="flex items-center gap-2">
          <span className="text-accent" aria-hidden>
            ✓
          </span>
          Page captured
        </li>
        <li className="flex items-center gap-2">
          <span className="text-accent" aria-hidden>
            ✓
          </span>
          Screenshots generated
        </li>
        <li className="flex items-center gap-2">
          <span className="text-accent" aria-hidden>
            ✓
          </span>
          UX analysis complete
        </li>
      </ul>
      <p className="text-[11px] text-fg-dim">
        Completed in {seconds > 0 ? `${seconds} seconds` : "under a minute"}
      </p>

      {developerMode && (
        <details className="border-t border-border pt-4">
          <summary className="cursor-pointer text-[11px] text-fg-dim">
            Developer scan pipeline
          </summary>
          <div className="mt-3">
            <ScanPipelineTimeline events={report.timeline} />
          </div>
        </details>
      )}
    </div>
  );
}
