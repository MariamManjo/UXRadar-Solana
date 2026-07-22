"use client";

import type { ScanTimelineStage } from "@/features/scanner/types";

type ScanTimelineProps = {
  stages: ScanTimelineStage[];
  activeStageIndex: number;
};

export function ScanTimeline({ stages, activeStageIndex }: ScanTimelineProps) {
  const activeStage = stages[activeStageIndex];

  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <p className="text-[13px] text-fg-dim">Scanning</p>
      <p className="text-[15px] text-fg">{activeStage?.label ?? "Starting"}</p>
    </div>
  );
}
