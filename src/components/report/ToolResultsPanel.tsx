import type { ToolResult } from "@/lib/audit/schemas";

type ToolResultsPanelProps = {
  results: ToolResult[];
};

const STATUS_LABEL: Record<ToolResult["status"], string> = {
  success: "Completed",
  partial: "Partial",
  failed: "Failed",
  skipped: "Skipped",
};

export function ToolResultsPanel({ results }: ToolResultsPanelProps) {
  if (results.length === 0) return null;

  return (
    <div className="mt-12 border-t border-border pt-8">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-fg-dim">
        Tool results
      </p>
      <ul className="mt-4 divide-y divide-border">
        {results.map((result) => (
          <li
            key={result.adapterId}
            className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0"
          >
            <div>
              <p className="text-[13px] font-medium text-fg">
                {result.adapterName}
              </p>
              {result.limitations && (
                <p className="mt-1 max-w-lg text-[12px] leading-relaxed text-fg-dim">
                  {result.limitations}
                </p>
              )}
            </div>
            <div className="text-right">
              <span className="text-[12px] text-fg-dim">
                {STATUS_LABEL[result.status]}
              </span>
              <p className="mt-0.5 text-[11px] text-fg-dim/70">
                {result.findings.length} finding
                {result.findings.length !== 1 ? "s" : ""}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
