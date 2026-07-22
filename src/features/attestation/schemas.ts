import { z } from "zod";

const FindingDigestSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  severity: z.string().min(1),
  confidence: z.number(),
  hypothesisOnly: z.boolean(),
});

export const AttestationRequestSchema = z.object({
  url: z.string().url(),
  hostname: z.string().min(1),
  scanId: z.string().min(1),
  reportId: z.string().min(1),
  generatedAt: z.string().min(1),
  findings: z.array(FindingDigestSchema),
  hypotheses: z.array(FindingDigestSchema).optional(),
});

export const VerifyRequestSchema = z.object({
  signature: z.string().min(32),
  expectedHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .optional(),
});
