import { buildEvidenceReport } from "@/core/evidence/pipeline";
import { runPlaywrightScan } from "@/features/scanner/services/playwright-scanner";
import { validateScanRequest } from "@/features/scanner/services/validate-scan-request";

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
  console.error(`[api/scan] ${event}`, JSON.stringify(payload, null, 2));
}

function failureResponse(
  body: ScanApiFailure,
  status: number,
): Response {
  logScanRoute("response", { status, ...body });
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  let requestBody: unknown;

  try {
    requestBody = await request.json();
  } catch (error) {
    const parseError =
      error instanceof Error ? error.message : "Invalid JSON body";

    logScanRoute("request_body_parse_failed", {
      requestBody: null,
      error: parseError,
      stack: error instanceof Error ? error.stack : undefined,
    });

    return failureResponse(
      {
        success: false,
        stage: "request_body",
        error: "Request body must be valid JSON.",
        details: {
          parseError,
          stack: error instanceof Error ? error.stack : undefined,
        },
      },
      400,
    );
  }

  logScanRoute("request_received", { requestBody });

  const validation = validateScanRequest(requestBody);

  logScanRoute("validation_result", {
    requestBody,
    validation,
  });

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

  logScanRoute("validation_passed", {
    requestBody: validation.requestBody,
    parsedUrl: validation.normalizedUrl,
    validation: validation.validation,
  });

  let scan;

  try {
    scan = await runPlaywrightScan(validation.normalizedUrl);
  } catch (error) {
    logScanRoute("playwright_scan_threw", {
      requestBody: validation.requestBody,
      parsedUrl: validation.normalizedUrl,
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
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
          exception:
            error instanceof Error
              ? { name: error.name, message: error.message, stack: error.stack }
              : error,
        },
      },
      500,
    );
  }

  if (scan.status === "failed") {
    logScanRoute("playwright_scan_failed", {
      requestBody: validation.requestBody,
      parsedUrl: validation.normalizedUrl,
      validation: validation.validation,
      failureReason: scan.failureReason,
      scanErrors: scan.errors,
      failureStack: scan.failureStack,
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
          stack: scan.failureStack,
          captureCount: scan.captures.length,
          accessibilityScan: scan.accessibilityScan,
        },
      },
      422,
    );
  }

  try {
    const report = buildEvidenceReport(scan);

    return Response.json({ success: true, scan, report });
  } catch (error) {
    logScanRoute("report_build_failed", {
      requestBody: validation.requestBody,
      parsedUrl: validation.normalizedUrl,
      scanId: scan.id,
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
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
          exception:
            error instanceof Error
              ? { name: error.name, message: error.message, stack: error.stack }
              : error,
        },
      },
      500,
    );
  }
}
