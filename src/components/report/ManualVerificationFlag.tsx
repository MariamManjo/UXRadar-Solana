type ManualVerificationFlagProps = {
  required: boolean;
};

export function ManualVerificationFlag({ required }: ManualVerificationFlagProps) {
  if (!required) {
    return (
      <span className="text-[11px] text-sky-300">
        Automatically detected — manual review optional
      </span>
    );
  }
  return (
    <span className="text-[11px] text-amber-300">
      Requires manual validation
    </span>
  );
}
