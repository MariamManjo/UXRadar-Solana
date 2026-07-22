"use client";

import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";

type ReportSummaryHeaderProps = {
  scan: WebsiteScan;
  report: EvidenceReport;
};

function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function ReportSummaryHeader({ scan, report }: ReportSummaryHeaderProps) {
  const totalFindings = report.findings.length + report.hypotheses.length;
  const highCount = [...report.findings, ...report.hypotheses].filter(
    (finding) =>
      finding.severity === "high" || finding.severity === "critical",
  ).length;

  return (
    <header className="border-b border-border pb-5">
      <p className="text-[11px] uppercase tracking-[0.12em] text-fg-dim">
        {scan.hostname}
      </p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-fg sm:text-2xl">
        UX report
      </h2>
      <p className="mt-2 text-[13px] text-fg-dim">
        {totalFindings} finding{totalFindings !== 1 ? "s" : ""}
        {highCount > 0 ? ` · ${highCount} high priority` : ""}
        {" · "}
        {formatTimestamp(scan.completedAt)}
      </p>
      <a
        href="#solana-attestation"
        className="mt-3 inline-block text-[12px] text-fg-dim underline-offset-2 hover:text-accent hover:underline"
      >
        Optional: verify on Solana ↓
      </a>
    </header>
  );
}
