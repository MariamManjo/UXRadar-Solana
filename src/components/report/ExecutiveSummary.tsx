"use client";

import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import { buildExecutiveSummary } from "@/lib/report/executive-summary";

type ExecutiveSummaryProps = {
  scan: WebsiteScan;
  report: EvidenceReport;
};

function scoreTone(score: number): string {
  if (score >= 85) return "text-accent";
  if (score >= 65) return "text-amber-300";
  return "text-orange-300";
}

export function ExecutiveSummary({ scan, report }: ExecutiveSummaryProps) {
  const summary = buildExecutiveSummary(scan, report);

  return (
    <section
      aria-labelledby="executive-summary-heading"
      className="space-y-6 border-b border-border pb-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-fg-dim">
            Executive summary
          </p>
          <h3
            id="executive-summary-heading"
            className="mt-1 text-[15px] font-medium text-fg"
          >
            UX health at a glance
          </h3>
        </div>
        <div className="text-right">
          <p className={`text-3xl font-semibold tracking-tight ${scoreTone(summary.healthScore)}`}>
            {summary.healthScore}
          </p>
          <p className="text-[11px] text-fg-dim">UX Health Score</p>
        </div>
      </div>

      <p className="max-w-2xl text-[14px] leading-relaxed text-fg-dim">
        {summary.summary}
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {summary.categories.map((category) => (
          <div
            key={category.id}
            className="rounded-lg border border-border/80 bg-surface/40 px-3 py-3"
          >
            <p className="text-[11px] text-fg-dim">{category.label}</p>
            <p className={`mt-1 text-xl font-semibold ${scoreTone(category.score)}`}>
              {category.score}
            </p>
            <p className="mt-1 text-[11px] text-fg-dim">
              {category.findingCount} finding
              {category.findingCount === 1 ? "" : "s"}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-fg-dim">
        <p>
          <span className="text-fg">High</span> {summary.severity.high}
        </p>
        <p>
          <span className="text-fg">Medium</span> {summary.severity.medium}
        </p>
        <p>
          <span className="text-fg">Low</span> {summary.severity.low}
        </p>
        <p>
          <span className="text-fg">Findings</span> {summary.totalFindings}
        </p>
        <p>
          <span className="text-fg">Duration</span>{" "}
          {summary.durationSeconds > 0
            ? `${summary.durationSeconds}s`
            : "—"}
        </p>
        <p>
          <span className="text-fg">Viewports</span>{" "}
          {summary.viewports.length > 0
            ? summary.viewports
                .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
                .join(" / ")
            : "None"}
        </p>
      </div>
    </section>
  );
}
