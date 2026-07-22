import type { EvidenceLabel } from "@/lib/audit/schemas";
import { EVIDENCE_LABEL_DISPLAY } from "@/lib/audit/schemas";

const STYLES: Record<EvidenceLabel, string> = {
  verified_automatically: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  standards_based: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  expert_heuristic: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  hypothesis_requiring_validation:
    "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
};

type EvidenceBadgeProps = {
  label: EvidenceLabel;
};

export function EvidenceBadge({ label }: EvidenceBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${STYLES[label]}`}
    >
      {EVIDENCE_LABEL_DISPLAY[label]}
    </span>
  );
}
