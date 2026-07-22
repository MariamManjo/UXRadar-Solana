"use client";

import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import { EvidenceReportPanel } from "@/components/report/EvidenceReportPanel";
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
    <div className="w-full min-w-0 space-y-6 animate-fade-in overflow-x-hidden">
      <ReportSummaryHeader scan={scan} report={report} />
      <SolanaAttestationPanel scan={scan} report={report} />
      <ScreenshotGallery captures={scan.captures} hostname={scan.hostname} />
      <PageFocusSection report={report} />
      <EvidenceReportPanel scan={scan} report={report} />
    </div>
  );
}
