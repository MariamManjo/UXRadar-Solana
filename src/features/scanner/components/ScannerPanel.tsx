"use client";

import { useEffect, useRef } from "react";
import { ScanReport } from "@/components/report/ScanReport";
import { ScanTimeline } from "./ScanTimeline";
import { useScanTimeline } from "../hooks/useScanTimeline";
import { useWebsiteScan } from "../hooks/useWebsiteScan";

type ScannerPanelProps = {
  url: string;
  active: boolean;
  onComplete: () => void;
};

export function ScannerPanel({ url, active, onComplete }: ScannerPanelProps) {
  const { scan, report, error, startScan, isScanning, isComplete } =
    useWebsiteScan();
  const { stages, activeStageIndex } = useScanTimeline({
    isRunning: isScanning,
    isComplete,
  });
  const startedRef = useRef(false);

  useEffect(() => {
    if (!active || startedRef.current) return;
    startedRef.current = true;
    void startScan(url);
  }, [active, url, startScan]);

  useEffect(() => {
    if (isComplete && scan) {
      onComplete();
    }
  }, [isComplete, scan, onComplete]);

  if (!active && !scan) return null;

  return (
    <section className="border-t border-border px-5 py-16 lg:px-10">
      <div className="mx-auto max-w-[1280px] min-w-0 overflow-x-hidden">
        {isScanning && (
          <div className="mb-12 animate-fade-in">
            <ScanTimeline
              stages={stages}
              activeStageIndex={activeStageIndex}
            />
          </div>
        )}

        {error && (
          <p className="mb-8 text-[14px] text-red-400" role="alert">
            {error}
          </p>
        )}

        {scan && scan.status === "completed" && report && (
          <ScanReport scan={scan} report={report} />
        )}
      </div>
    </section>
  );
}
