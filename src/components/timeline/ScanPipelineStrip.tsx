"use client";

import { useState } from "react";
import type { PipelineTimelineEvent } from "@/core/evidence/types";
import { ScanPipelineTimeline } from "./ScanPipelineTimeline";

const SHORT_LABELS: Record<string, string> = {
  "page-opened": "Page opened",
  "dom-loaded": "DOM loaded",
  "accessibility-scanned": "Accessibility",
  "desktop-screenshot": "Desktop",
  "tablet-screenshot": "Tablet",
  "mobile-screenshot": "Mobile",
  "heuristic-analysis": "Analysis",
  "report-generated": "Complete",
};

function formatElapsedMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function getElapsed(
  events: PipelineTimelineEvent[],
  index: number,
): string | null {
  if (index === 0) return null;
  const prev = new Date(events[index - 1]?.timestamp ?? 0).getTime();
  const current = new Date(events[index]?.timestamp ?? 0).getTime();
  if (!prev || !current || current <= prev) return null;
  return formatElapsedMs(current - prev);
}

type ScanPipelineStripProps = {
  events: PipelineTimelineEvent[];
};

export function ScanPipelineStrip({ events }: ScanPipelineStripProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-fg-dim">Scan pipeline</p>
        <button
          type="button"
          onClick={() => setDetailsOpen((open) => !open)}
          className="text-[11px] text-fg-dim transition-colors hover:text-fg"
        >
          {detailsOpen ? "Hide scan details" : "View scan details"}
        </button>
      </div>

      <div className="overflow-x-auto pb-1 [scrollbar-width:thin]">
        <ol className="flex min-w-max items-center gap-1">
          {events.map((event, index) => {
            const elapsed = getElapsed(events, index);
            return (
              <li key={event.id} className="flex items-center gap-1">
                {index > 0 && (
                  <span className="px-1 text-[10px] text-fg-dim/50" aria-hidden>
                    →
                  </span>
                )}
                <div className="flex items-center gap-2 rounded border border-border px-2.5 py-1.5">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      event.status === "completed"
                        ? "bg-accent"
                        : event.status === "failed"
                          ? "bg-red-400"
                          : "bg-fg-dim/40"
                    }`}
                    aria-hidden
                  />
                  <span className="whitespace-nowrap text-[11px] text-fg">
                    {SHORT_LABELS[event.id] ?? event.label}
                  </span>
                  {elapsed && (
                    <span className="whitespace-nowrap text-[10px] text-fg-dim">
                      {elapsed}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {detailsOpen && (
        <div className="border-t border-border pt-4">
          <ScanPipelineTimeline events={events} />
        </div>
      )}
    </div>
  );
}
