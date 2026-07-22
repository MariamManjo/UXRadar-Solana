import type { Severity } from "@/lib/audit/schemas";

const STYLES: Record<Severity, string> = {
  critical: "bg-red-400",
  high: "bg-red-400/80",
  medium: "bg-amber-400",
  low: "bg-zinc-500",
  informational: "bg-zinc-600",
};

type SeverityBadgeProps = {
  severity: Severity;
};

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] capitalize text-fg-dim">
      <span className={`h-1.5 w-1.5 rounded-full ${STYLES[severity]}`} />
      {severity}
    </span>
  );
}
