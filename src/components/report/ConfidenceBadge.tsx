import type { Confidence } from "@/lib/audit/schemas";

const STYLES: Record<Confidence, string> = {
  high: "text-fg",
  medium: "text-fg-dim",
  low: "text-fg-dim/70",
};

type ConfidenceBadgeProps = {
  confidence: Confidence;
};

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  return (
    <span className={`text-[11px] capitalize ${STYLES[confidence]}`}>
      {confidence} confidence
    </span>
  );
}
