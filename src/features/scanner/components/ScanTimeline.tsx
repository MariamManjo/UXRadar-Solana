"use client";

type ScanTimelineProps = {
  url: string;
};

export function ScanTimeline({ url }: ScanTimelineProps) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <p className="text-[13px] text-fg-dim">Scanning</p>
      <p className="text-[15px] text-fg">
        Capturing {url} across desktop, tablet, and mobile…
      </p>
      <p className="max-w-md text-[12px] leading-relaxed text-fg-dim">
        Running accessibility checks and building an evidence report. This
        usually takes 30–60 seconds depending on the site.
      </p>
      <div
        className="mt-4 h-1 w-40 overflow-hidden rounded-full bg-border"
        aria-hidden
      >
        <div className="h-full w-1/2 animate-pulse rounded-full bg-scan" />
      </div>
    </div>
  );
}
