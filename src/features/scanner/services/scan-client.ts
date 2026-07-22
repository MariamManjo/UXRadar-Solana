import { z } from "zod";
import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";

const ScanRequestSchema = z.object({
  url: z.string().min(1),
});

export interface ScanResponse {
  success: true;
  scan: WebsiteScan;
  report: EvidenceReport;
}

export interface ScanErrorResponse {
  success: false;
  stage: string;
  error: string;
  details?: Record<string, unknown>;
}

function isScanErrorResponse(payload: unknown): payload is ScanErrorResponse {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    payload.success === false &&
    "error" in payload &&
    typeof payload.error === "string"
  );
}

export async function requestWebsiteScan(url: string): Promise<ScanResponse> {
  const response = await fetch("/api/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ScanRequestSchema.parse({ url })),
  });

  const payload: unknown = await response.json();

  if (!response.ok) {
    if (isScanErrorResponse(payload)) {
      const stage =
        typeof payload.stage === "string" ? `[${payload.stage}] ` : "";
      throw new Error(`${stage}${payload.error}`);
    }

    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Scan request failed.";
    throw new Error(message);
  }

  return payload as ScanResponse;
}
