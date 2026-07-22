"use client";

import type { PipelineTimelineEvent } from "@/core/evidence/types";

type ScanPipelineTimelineProps = {
  events: PipelineTimelineEvent[];
};

export function ScanPipelineTimeline({ events }: ScanPipelineTimelineProps) {
  return (
    <ol className="space-y-2">
      {events.map((event) => (
        <li
          key={event.id}
          className="flex items-center justify-between gap-4 text-[12px]"
        >
          <div className="flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                event.status === "completed"
                  ? "bg-accent"
                  : event.status === "failed"
                    ? "bg-red-400"
                    : "bg-fg-dim/40"
              }`}
              aria-hidden
            />
            <span className="text-fg">{event.label}</span>
          </div>
          <span className="text-fg-dim">
            {event.status === "failed"
              ? "Failed"
              : event.status === "skipped"
                ? "Skipped"
                : "Done"}
          </span>
        </li>
      ))}
    </ol>
  );
}
