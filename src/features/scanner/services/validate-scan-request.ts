import { validateUrl } from "@/lib/validate-url";
import { assertPublicHttpUrl } from "@/features/scanner/services/url-guard";

export type ScanRequestValidationStage = "request_body" | "url_validation";

export type ScanRequestValidationSuccess = {
  ok: true;
  requestBody: { url: string };
  validation: ReturnType<typeof validateUrl>;
  normalizedUrl: string;
};

export type ScanRequestValidationFailure = {
  ok: false;
  stage: ScanRequestValidationStage;
  error: string;
  details: Record<string, unknown>;
};

export type ScanRequestValidationResult =
  | ScanRequestValidationSuccess
  | ScanRequestValidationFailure;

export function validateScanRequest(
  body: unknown,
): ScanRequestValidationResult {
  if (typeof body !== "object" || body === null) {
    return {
      ok: false,
      stage: "request_body",
      error: "Request body must be a JSON object.",
      details: { receivedType: body === null ? "null" : typeof body },
    };
  }

  if (!("url" in body)) {
    return {
      ok: false,
      stage: "request_body",
      error: 'Request body must include a "url" field.',
      details: { keys: Object.keys(body) },
    };
  }

  const rawUrl = body.url;

  if (typeof rawUrl !== "string") {
    return {
      ok: false,
      stage: "request_body",
      error: 'The "url" field must be a string.',
      details: { receivedType: typeof rawUrl },
    };
  }

  if (!rawUrl.trim()) {
    return {
      ok: false,
      stage: "request_body",
      error: "URL cannot be empty.",
      details: { url: rawUrl },
    };
  }

  const validation = validateUrl(rawUrl);

  if (!validation.valid) {
    return {
      ok: false,
      stage: "url_validation",
      error: validation.error,
      details: {
        url: rawUrl,
        validation,
      },
    };
  }

  try {
    const normalizedUrl = assertPublicHttpUrl(rawUrl);

    return {
      ok: true,
      requestBody: { url: rawUrl },
      validation,
      normalizedUrl,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "URL validation failed.";

    return {
      ok: false,
      stage: "url_validation",
      error: message,
      details: {
        url: rawUrl,
        validation,
        exception:
          error instanceof Error
            ? { name: error.name, message: error.message, stack: error.stack }
            : error,
      },
    };
  }
}
