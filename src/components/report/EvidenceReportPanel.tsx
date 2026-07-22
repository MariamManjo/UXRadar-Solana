"use client";

import { useState } from "react";
import type { EvidenceReport, Finding } from "@/core/evidence/types";
import { uniqueFindingReactKey } from "@/core/evidence/finding-id";
import type { WebsiteScan } from "@/features/scanner/types";
import { DeveloperModeToggle } from "@/components/report/DeveloperModeToggle";
import { FindingCard } from "@/components/report/FindingCard";
import { ScanStatusSummary } from "@/components/report/ScanStatusSummary";

type EvidenceReportPanelProps = {
  scan: WebsiteScan;
  report: EvidenceReport;
};

function assignUniqueKeys(findings: Finding[], indexOffset = 0): string[] {
  const usedKeys = new Set<string>();
  return findings.map((finding, index) =>
    uniqueFindingReactKey(finding, indexOffset + index, usedKeys),
  );
}

export function EvidenceReportPanel({ scan, report }: EvidenceReportPanelProps) {
  const [developerMode, setDeveloperMode] = useState(false);
  const totalFindings = report.findings.length + report.hypotheses.length;
  const findingKeys = assignUniqueKeys(report.findings);
  const hypothesisKeys = assignUniqueKeys(
    report.hypotheses,
    report.findings.length,
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h3 className="text-[15px] font-medium text-fg">Findings</h3>
          <p className="mt-1 text-[12px] text-fg-dim">
            {totalFindings} issue{totalFindings !== 1 ? "s" : ""} with evidence
          </p>
        </div>
        <DeveloperModeToggle
          enabled={developerMode}
          onChange={setDeveloperMode}
        />
      </div>

      <ScanStatusSummary
        scan={scan}
        report={report}
        developerMode={developerMode}
      />

      <div className="space-y-5">
        {report.findings.length === 0 && report.hypotheses.length === 0 && (
          <p className="text-[13px] text-fg-dim">
            No issues detected with sufficient evidence.
          </p>
        )}

        {report.findings.map((finding, index) => (
          <FindingCard
            key={findingKeys[index]}
            finding={finding}
            developerMode={developerMode}
            captures={scan.captures}
            hostname={scan.hostname}
          />
        ))}

        {report.hypotheses.length > 0 && (
          <div className="space-y-5 border-t border-border pt-6">
            <p className="text-[12px] text-fg-dim">
              Hypotheses requiring validation
            </p>
            {report.hypotheses.map((finding, index) => (
              <FindingCard
                key={hypothesisKeys[index]}
                finding={finding}
                developerMode={developerMode}
                captures={scan.captures}
                hostname={scan.hostname}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
