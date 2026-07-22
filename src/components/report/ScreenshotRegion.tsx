import type { ScreenshotRegion as ScreenshotRegionType } from "@/lib/audit/schemas";

type ScreenshotRegionProps = {
  region: ScreenshotRegionType;
};

export function ScreenshotRegion({ region }: ScreenshotRegionProps) {
  return (
    <div className="relative aspect-[16/9] w-full max-w-xs overflow-hidden rounded border border-border bg-surface-2">
      <div className="absolute inset-0 opacity-30">
        <div className="absolute left-[8%] top-[6%] h-[8%] w-[84%] rounded-sm bg-zinc-700" />
        <div className="absolute left-[8%] top-[20%] h-[20%] w-[50%] rounded-sm bg-zinc-700/60" />
        <div className="absolute bottom-[10%] left-[8%] h-[10%] w-[84%] rounded-sm bg-zinc-700/40" />
      </div>
      <div
        className="absolute border-2 border-accent bg-accent/10"
        style={{
          left: `${(region.x / 500) * 100}%`,
          top: `${(region.y / 500) * 100}%`,
          width: `${(region.width / 500) * 100}%`,
          height: `${(region.height / 500) * 100}%`,
        }}
      />
      <span className="absolute bottom-1.5 right-1.5 rounded bg-bg/80 px-1.5 py-0.5 text-[10px] text-fg-dim">
        {region.viewport}
      </span>
    </div>
  );
}
