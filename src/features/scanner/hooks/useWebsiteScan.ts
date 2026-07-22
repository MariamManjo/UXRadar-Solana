"use client";

import { useCallback, useState } from "react";
import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import { requestWebsiteScan } from "@/features/scanner/services/scan-client";

type ScanStatus = "idle" | "scanning" | "complete" | "error";

export function useWebsiteScan() {
  const [scan, setScan] = useState<WebsiteScan | null>(null);
  const [report, setReport] = useState<EvidenceReport | null>(null);
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const startScan = useCallback(async (url: string) => {
    setStatus("scanning");
    setError(null);
    setScan(null);
    setReport(null);

    try {
      const result = await requestWebsiteScan(url);
      setScan(result.scan);
      setReport(result.report);
      setStatus("complete");
      return result;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Scan failed. Please try again.";
      setError(message);
      setStatus("error");
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    setScan(null);
    setReport(null);
    setStatus("idle");
    setError(null);
  }, []);

  return {
    scan,
    report,
    status,
    error,
    startScan,
    reset,
    isScanning: status === "scanning",
    isComplete: status === "complete",
  };
}
