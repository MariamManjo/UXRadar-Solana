import { buildEvidenceReport } from "@/core/evidence/pipeline";
import {
  buildAttestationPayload,
  hashAttestationPayload,
} from "@/features/attestation/hash-report";
import { rememberAttestationDigest } from "@/features/attestation/report-store";
import { runPlaywrightScan } from "@/features/scanner/services/playwright-scanner";
import { validateScanRequest } from "@/features/scanner/services/validate-scan-request";
import type { WebsiteScan } from "@/features/scanner/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type ScanApiFailure = {
  success: false;
  stage:
    | "request_body"
    | "url_validation"
    | "playwright_scan"
    | "report_build"
    | "unexpected";
  error: string;
  details?: Record<string, unknown>;
};

function logScanRoute(
  event: string,
  payload: Record<string, unknown>,
): void {
  console.error(`[api/scan] ${event}`, JSON.stringify(payload));
}

function failureResponse(
  body: ScanApiFailure,
  status: number,
): Response {
  logScanRoute("response", { status, ...body });
  return Response.json(body, { status });
}

/** Drop heavy HTML from the client payload; report already used it server-side. */
function toClientScan(scan: WebsiteScan): WebsiteScan {
  return {
    ...scan,
    html: "",
  };
}

export async function POST(request: Request) {
  let requestBody: unknown;

  try {
    requestBody = await request.json();
  } catch (error) {
    const parseError =
      error instanceof Error ? error.message : "Invalid JSON body";

    logScanRoute("request_body_parse_failed", {
      error: parseError,
    });

    return failureResponse(
      {
        success: false,
        stage: "request_body",
        error: "Request body must be valid JSON.",
        details: { parseError },
      },
      400,
    );
  }

  const validation = validateScanRequest(requestBody);

  if (!validation.ok) {
    return failureResponse(
      {
        success: false,
        stage: validation.stage,
        error: validation.error,
        details: validation.details,
      },
      400,
    );
  }

  let scan;

  try {
    scan = await runPlaywrightScan(validation.normalizedUrl);
  } catch (error) {
    logScanRoute("playwright_scan_threw", {
      parsedUrl: validation.normalizedUrl,
      error: error instanceof Error ? error.message : error,
    });

    return failureResponse(
      {
        success: false,
        stage: "playwright_scan",
        error:
          error instanceof Error
            ? error.message
            : "Playwright scan threw an unexpected error.",
        details: {
          parsedUrl: validation.normalizedUrl,
        },
      },
      500,
    );
  }

  if (scan.status === "failed") {
    logScanRoute("playwright_scan_failed", {
      parsedUrl: validation.normalizedUrl,
      failureReason: scan.failureReason,
      captureCount: scan.captures.length,
    });

    return failureResponse(
      {
        success: false,
        stage: "playwright_scan",
        error: scan.failureReason ?? "Playwright scan failed.",
        details: {
          parsedUrl: validation.normalizedUrl,
          failureReason: scan.failureReason,
          scanErrors: scan.errors,
          captureCount: scan.captures.length,
        },
      },
      422,
    );
  }

  try {
    const report = buildEvidenceReport(scan);
    const attestationPayload = buildAttestationPayload({
      url: scan.url,
      hostname: scan.hostname,
      scanId: scan.id,
      reportId: report.id,
      generatedAt: report.generatedAt,
      findings: report.findings,
      hypotheses: report.hypotheses,
    });
    const reportHash = hashAttestationPayload(attestationPayload);

    rememberAttestationDigest({
      scanId: scan.id,
      payload: attestationPayload,
      reportHash,
    });

    return Response.json({
      success: true,
      scan: toClientScan(scan),
      report: { ...report, reportHash },
    });
  } catch (error) {
    logScanRoute("report_build_failed", {
      scanId: scan.id,
      error: error instanceof Error ? error.message : error,
    });

    return failureResponse(
      {
        success: false,
        stage: "report_build",
        error:
          error instanceof Error
            ? error.message
            : "Evidence report build failed.",
        details: {
          scanId: scan.id,
        },
      },
      500,
    );
  }
}
