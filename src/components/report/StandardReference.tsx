import type { StandardReference as StandardReferenceType } from "@/lib/audit/schemas";

type StandardReferenceProps = {
  reference: StandardReferenceType;
};

export function StandardReference({ reference }: StandardReferenceProps) {
  const label = `${reference.name} · ${reference.criterion}`;
  if (reference.url) {
    return (
      <a
        href={reference.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[12px] text-violet-300 underline decoration-violet-500/30 underline-offset-2 hover:decoration-violet-400"
      >
        {label}
        {reference.level && (
          <span className="ml-1 text-fg-dim">({reference.level})</span>
        )}
      </a>
    );
  }
  return (
    <span className="text-[12px] text-violet-300">
      {label}
      {reference.level && (
        <span className="ml-1 text-fg-dim">({reference.level})</span>
      )}
    </span>
  );
}
