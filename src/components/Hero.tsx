"use client";

type HeroProps = {
  url: string;
  error: string | null;
  isScanning: boolean;
  onUrlChange: (url: string) => void;
  onAnalyze: () => void;
};

export function Hero({
  url,
  error,
  isScanning,
  onUrlChange,
  onAnalyze,
}: HeroProps) {
  return (
    <section className="flex min-h-[72vh] flex-col justify-center px-5 pt-28 pb-24 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-accent">
          UXRadar · Solana
        </p>
        <h1 className="mt-3 text-[2.25rem] font-semibold leading-[1.1] tracking-[-0.03em] text-fg sm:text-[3rem]">
          UX evidence you can attest on-chain.
        </h1>

        <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-fg-dim">
          Scan a public URL for conversion and accessibility issues, then anchor
          the report hash in a Solana memo transaction on devnet.
        </p>

        <div className="mt-14 space-y-4">
          <input
            id="audit-url"
            type="url"
            inputMode="url"
            placeholder="yourwebsite.com"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onAnalyze()}
            className="w-full border-b border-border-strong bg-transparent py-3.5 text-[15px] text-fg placeholder:text-fg-dim/40 focus:border-fg focus:outline-none"
          />

          <button
            type="button"
            onClick={onAnalyze}
            disabled={isScanning}
            className="rounded-full bg-fg px-7 py-2.5 text-[13px] font-medium text-bg transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {isScanning ? "Analyzing…" : "Analyze Website"}
          </button>

          {error && (
            <p className="text-[13px] text-red-400" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
