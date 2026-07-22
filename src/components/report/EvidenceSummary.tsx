import type { AuditReport } from "@/lib/audit/schemas";
import { EVIDENCE_TYPE_DISPLAY } from "@/lib/audit/schemas";

type EvidenceSummaryProps = {
  breakdown: AuditReport["evidenceBreakdown"];
};

const ITEMS: Array<{
  key: keyof AuditReport["evidenceBreakdown"];
  type: keyof typeof EVIDENCE_TYPE_DISPLAY;
}> = [
  { key: "objectiveMeasurements", type: "objective_measurement" },
  { key: "publishedStandards", type: "published_standard" },
  { key: "expertHeuristics", type: "expert_heuristic" },
  { key: "businessHypotheses", type: "business_hypothesis" },
];

export function EvidenceSummary({ breakdown }: EvidenceSummaryProps) {
  return (
    <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
      {ITEMS.map(({ key, type }) => (
        <div key={key}>
          <p className="text-3xl font-semibold tabular-nums tracking-tight text-fg">
            {breakdown[key]}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-fg-dim">
            {EVIDENCE_TYPE_DISPLAY[type]}
          </p>
        </div>
      ))}
    </div>
  );
}
