import { attestReportOnSolana } from "@/features/attestation/attest";
import { AttestationRequestSchema } from "@/features/attestation/schemas";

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

  const parsed = AttestationRequestSchema.safeParse(body);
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

  const result = await attestReportOnSolana(parsed.data);

  if (!result.success) {
    return Response.json(result, { status: 502 });
  }

  return Response.json(result);
}
