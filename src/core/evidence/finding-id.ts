import type { BoundingBox, Finding } from "@/core/evidence/types";

export type FindingIdParts = {
  /** Stable rule prefix, e.g. `finding-small-tap-target` or `finding-axe-color-contrast`. */
  ruleKey: string;
  viewport?: string | null;
  selector?: string | null;
  /** Normalized evidence identity (box, target path, html snippet hash, etc.). */
  fingerprint?: string | null;
  /** Occurrence among siblings from the same rule in generation order. */
  occurrence?: number;
};

/** Sanitize one ID segment for stable, React-safe keys. */
export function sanitizeFindingIdSegment(
  value: string,
  maxLength = 72,
): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._#-]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return (cleaned || "unknown").slice(0, maxLength);
}

/**
 * Build a deterministic finding ID from rule + evidence identity.
 * Same evidence → same ID across repeated scans.
 */
export function buildFindingId(parts: FindingIdParts): string {
  const segments = [
    sanitizeFindingIdSegment(parts.ruleKey, 96),
    parts.viewport
      ? sanitizeFindingIdSegment(parts.viewport, 16)
      : null,
    parts.selector
      ? sanitizeFindingIdSegment(parts.selector, 80)
      : null,
    parts.fingerprint
      ? sanitizeFindingIdSegment(parts.fingerprint, 64)
      : null,
    typeof parts.occurrence === "number"
      ? `n${parts.occurrence}`
      : null,
  ].filter((segment): segment is string => Boolean(segment));

  return segments.join("__");
}

/** Fingerprint a DOM target so two elements with the same selector still differ. */
export function evidenceFingerprint(input: {
  boundingBox?: BoundingBox | null;
  selector?: string | null;
  targetPath?: string | null;
  domSnapshot?: string | null;
}): string {
  const box = input.boundingBox;
  const boxPart = box
    ? `${Math.round(box.x)}x${Math.round(box.y)}x${Math.round(box.width)}x${Math.round(box.height)}`
    : null;
  const targetPart = input.targetPath?.trim() || null;
  const htmlPart = input.domSnapshot
    ? simpleHash(input.domSnapshot.slice(0, 240))
    : null;

  return [boxPart, targetPart, htmlPart].filter(Boolean).join("-") || "noev";
}

function simpleHash(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

/**
 * Guarantee unique IDs in a finding list without using random values.
 * Duplicate base IDs become `base__n0`, `base__n1`, … in encounter order.
 */
export function ensureUniqueFindingIds<T extends { id: string }>(
  findings: T[],
): T[] {
  const totals = new Map<string, number>();
  for (const finding of findings) {
    totals.set(finding.id, (totals.get(finding.id) ?? 0) + 1);
  }

  const seen = new Map<string, number>();
  return findings.map((finding) => {
    if ((totals.get(finding.id) ?? 0) <= 1) {
      return finding;
    }
    const occurrence = seen.get(finding.id) ?? 0;
    seen.set(finding.id, occurrence + 1);
    return {
      ...finding,
      id: `${finding.id}__n${occurrence}`,
    };
  });
}

/**
 * React list key that stays unique even if legacy/malformed IDs collide.
 * Prefers finding.id; only suffixes when a collision is observed.
 */
export function uniqueFindingReactKey(
  finding: Pick<Finding, "id">,
  index: number,
  usedKeys: Set<string>,
): string {
  const base =
    typeof finding.id === "string" && finding.id.trim().length > 0
      ? finding.id
      : `finding-missing-id`;

  if (!usedKeys.has(base)) {
    usedKeys.add(base);
    return base;
  }

  let suffix = 1;
  let candidate = `${base}__react-${index}-${suffix}`;
  while (usedKeys.has(candidate)) {
    suffix += 1;
    candidate = `${base}__react-${index}-${suffix}`;
  }
  usedKeys.add(candidate);
  return candidate;
}
