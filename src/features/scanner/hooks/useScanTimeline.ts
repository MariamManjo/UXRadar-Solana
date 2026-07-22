"use client";

import { useEffect, useState } from "react";
import type { ScanTimelineStageId } from "@/features/scanner/types";
import { SCAN_TIMELINE_STAGES } from "@/features/scanner/types";

const STAGE_DURATION_MS = 1400;

type UseScanTimelineOptions = {
  isRunning: boolean;
  isComplete: boolean;
};

export function useScanTimeline({
  isRunning,
  isComplete,
}: UseScanTimelineOptions) {
  const [progressIndex, setProgressIndex] = useState(0);

  useEffect(() => {
    if (!isRunning || isComplete) return;

    const timer = window.setInterval(() => {
      setProgressIndex((current) => {
        const maxIndex = SCAN_TIMELINE_STAGES.length - 2;
        if (current >= maxIndex) return current;
        return current + 1;
      });
    }, STAGE_DURATION_MS);

    return () => window.clearInterval(timer);
  }, [isRunning, isComplete]);

  const activeStageIndex = isComplete
    ? SCAN_TIMELINE_STAGES.length - 1
    : isRunning
      ? progressIndex
      : 0;

  const activeStageId: ScanTimelineStageId =
    SCAN_TIMELINE_STAGES[activeStageIndex]?.id ?? "opening";

  return {
    stages: SCAN_TIMELINE_STAGES,
    activeStageIndex,
    activeStageId,
  };
}
