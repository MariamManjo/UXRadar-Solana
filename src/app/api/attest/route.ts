import { attestReportOnSolana } from "@/features/attestation/attest";
import { getAttestationDigest } from "@/features/attestation/report-store";
import { AttestBodySchema } from "@/features/attestation/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        success: false,
        error: "Request body must be valid JSON.",
      },
      { status: 400 },
    );
  }

  const parsed = AttestBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        success: false,
        error: "Invalid attestation payload.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const data = parsed.data;

  if ("findings" in data) {
    const result = await attestReportOnSolana(data);
    if (!result.success) {
      return Response.json(result, { status: 502 });
    }
    return Response.json(result);
  }

  const stored = getAttestationDigest(data.scanId);
  if (!stored) {
    return Response.json(
      {
        success: false,
        error:
          "No server-side report digest found for this scan. Re-run the scan, then attest again.",
      },
      { status: 404 },
    );
  }

  const result = await attestReportOnSolana({
    url: stored.payload.url,
    hostname: stored.payload.hostname,
    scanId: stored.payload.scanId,
    reportId: stored.payload.reportId,
    generatedAt: stored.payload.generatedAt,
    findings: stored.payload.findings,
  });

  if (!result.success) {
    return Response.json(result, { status: 502 });
  }

  return Response.json(result);
}
