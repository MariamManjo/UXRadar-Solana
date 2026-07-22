"use client";

import type { EvidenceReport } from "@/core/evidence/types";
import { PAGE_TYPE_LABELS, type PageType } from "@/features/goals/types";

type PageFocusSectionProps = {
  report: EvidenceReport;
};

export function PageFocusSection({ report }: PageFocusSectionProps) {
  const pageType = report.pageFocus.pageType as PageType;
  const pageLabel = PAGE_TYPE_LABELS[pageType] ?? report.pageFocus.pageType;

  return (
    <section className="border-b border-border pb-4">
      <div>
        <p className="text-[13px] font-medium text-fg">
          {pageLabel}{" "}
          <span className="font-normal text-fg-dim">
            ({report.pageFocus.confidence}% confidence)
          </span>
        </p>
        <p className="mt-1 text-[12px] text-fg-dim">
          Detected automatically during the scan. Findings below already reflect
          this page type.
        </p>
      </div>

      {report.pageFocus.recommendedGoals.length > 0 ? (
        <div className="mt-5">
          <p className="text-[11px] text-fg-dim">Recommended focus</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {report.pageFocus.recommendedGoals.map((goal) => (
              <span
                key={goal.id}
                className="rounded-full bg-accent-dim px-3 py-1 text-[12px] text-accent"
              >
                {goal.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
