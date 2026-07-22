"use client";

type DeveloperModeToggleProps = {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
};

export function DeveloperModeToggle({
  enabled,
  onChange,
}: DeveloperModeToggleProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-fg-dim">
      <span>Developer mode</span>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => onChange(!enabled)}
        className={`relative h-5 w-9 rounded-full transition-colors ${
          enabled ? "bg-accent" : "bg-surface-2"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-fg transition-transform ${
            enabled ? "translate-x-4" : ""
          }`}
        />
      </button>
    </label>
  );
}
