import { VerifyRequestSchema } from "@/features/attestation/schemas";
import { verifyAttestationOnSolana } from "@/features/attestation/verify";

export const runtime = "nodejs";
export const maxDuration = 30;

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

  const parsed = VerifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        success: false,
        error: "Invalid verification payload.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const result = await verifyAttestationOnSolana(parsed.data);

  if (!result.success) {
    return Response.json(result, { status: 502 });
  }

  return Response.json(result);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const signature = searchParams.get("signature") ?? "";
  const expectedHash = searchParams.get("expectedHash") ?? undefined;

  const parsed = VerifyRequestSchema.safeParse({
    signature,
    expectedHash: expectedHash || undefined,
  });

  if (!parsed.success) {
    return Response.json(
      {
        success: false,
        error: "signature query param is required.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const result = await verifyAttestationOnSolana(parsed.data);

  if (!result.success) {
    return Response.json(result, { status: 502 });
  }

  return Response.json(result);
}
