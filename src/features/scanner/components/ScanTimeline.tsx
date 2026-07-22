"use client";

import { useEffect, useState } from "react";

type ScanTimelineProps = {
  url: string;
};

/** Presentation stages aligned with the real capture pipeline (no %). */
const PIPELINE_STAGES = [
  "Opening website",
  "Waiting for stability",
  "Capturing Desktop",
  "Capturing Tablet",
  "Capturing Mobile",
  "Running accessibility checks",
  "Building evidence report",
] as const;

const STAGE_INTERVAL_MS = 3200;

export function ScanTimeline({ url }: ScanTimelineProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((current) =>
        Math.min(current + 1, PIPELINE_STAGES.length - 1),
      );
    }, STAGE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <div>
        <p className="text-[12px] uppercase tracking-[0.14em] text-fg-dim">
          Scanning
        </p>
        <p className="mt-1 text-[15px] text-fg">{url}</p>
        <p className="mt-1 max-w-lg text-[12px] leading-relaxed text-fg-dim">
          Running the evidence pipeline across desktop, tablet, and mobile.
          This usually takes 30–60 seconds.
        </p>
      </div>

      <ul className="space-y-2.5">
        {PIPELINE_STAGES.map((label, index) => {
          const done = index < activeIndex;
          const current = index === activeIndex;
          return (
            <li
              key={label}
              className={`flex items-center gap-2.5 text-[13px] ${
                done || current ? "text-fg" : "text-fg-dim/50"
              }`}
            >
              <span
                className={`inline-flex h-4 w-4 items-center justify-center text-[11px] ${
                  done ? "text-accent" : current ? "text-scan" : "text-fg-dim/40"
                }`}
                aria-hidden
              >
                {done ? "✓" : current ? "●" : "○"}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ul>

      <p className="text-[12px] text-fg-dim">Generating insights…</p>
    </div>
  );
}
