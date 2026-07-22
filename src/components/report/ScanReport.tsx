"use client";

import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import { EvidenceReportPanel } from "@/components/report/EvidenceReportPanel";
import { ExecutiveSummary } from "@/components/report/ExecutiveSummary";
import { PageFocusSection } from "@/components/report/PageFocusSection";
import { ReportSummaryHeader } from "@/components/report/ReportSummaryHeader";
import { SolanaAttestationPanel } from "@/components/report/SolanaAttestationPanel";
import { ScreenshotGallery } from "@/features/scanner/components/ScreenshotGallery";

type ScanReportProps = {
  scan: WebsiteScan;
  report: EvidenceReport;
};

export function ScanReport({ scan, report }: ScanReportProps) {
  return (
    <div className="w-full min-w-0 space-y-10 animate-fade-in overflow-x-hidden sm:space-y-12">
      <ReportSummaryHeader scan={scan} report={report} />
      <ExecutiveSummary scan={scan} report={report} />
      <ScreenshotGallery captures={scan.captures} hostname={scan.hostname} />
      <PageFocusSection report={report} />
      <EvidenceReportPanel scan={scan} report={report} />
      <SolanaAttestationPanel scan={scan} report={report} />
    </div>
  );
}
