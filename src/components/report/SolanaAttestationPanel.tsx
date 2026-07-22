"use client";

import { useEffect, useState } from "react";
import type { EvidenceReport } from "@/core/evidence/types";
import type { WebsiteScan } from "@/features/scanner/types";
import type {
  AttestationResult,
  VerificationResult,
} from "@/features/attestation/types";
import {
  requestAttestation,
  requestVerification,
} from "@/features/attestation/client";

type SolanaAttestationPanelProps = {
  scan: WebsiteScan;
  report: EvidenceReport;
};

type AttesterStatus = {
  success: true;
  cluster: string;
  attester: string;
  balanceSol: number;
  funded: boolean;
  faucetUrl: string;
  accountExplorerUrl: string;
};

function shorten(value: string, edge = 8): string {
  if (value.length <= edge * 2 + 1) {
    return value;
  }
  return `${value.slice(0, edge)}…${value.slice(-edge)}`;
}

export function SolanaAttestationPanel({
  scan,
  report,
}: SolanaAttestationPanelProps) {
  const [attestation, setAttestation] = useState<AttestationResult | null>(
    null,
  );
  const [verification, setVerification] = useState<VerificationResult | null>(
    null,
  );
  const [attesterStatus, setAttesterStatus] = useState<AttesterStatus | null>(
    null,
  );
  const [status, setStatus] = useState<
    "idle" | "attesting" | "verifying" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch("/api/attestation/status");
        const data = (await response.json()) as AttesterStatus | {
          success: false;
        };
        if (!cancelled && data.success) {
          setAttesterStatus(data);
        }
      } catch {
        // Status is optional for the demo path.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function refreshStatus() {
    try {
      const response = await fetch("/api/attestation/status");
      const data = (await response.json()) as AttesterStatus | {
        success: false;
      };
      if (data.success) {
        setAttesterStatus(data);
      }
    } catch {
      // ignore
    }
  }

  async function copyAttester() {
    if (!attesterStatus) return;
    try {
      await navigator.clipboard.writeText(attesterStatus.attester);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  async function handleAttest() {
    setStatus("attesting");
    setError(null);
    setVerification(null);

    try {
      const result = await requestAttestation(scan.id);
      setAttestation(result);
      setStatus("idle");
      await refreshStatus();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not attest on Solana.",
      );
      setStatus("error");
      await refreshStatus();
    }
  }

  async function handleVerify() {
    if (!attestation) {
      return;
    }

    setStatus("verifying");
    setError(null);

    try {
      const result = await requestVerification({
        signature: attestation.signature,
        expectedHash: attestation.reportHash,
      });
      setVerification(result);
      setStatus("idle");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not verify attestation.",
      );
      setStatus("error");
    }
  }

  const needsFunding = attesterStatus && !attesterStatus.funded;

  return (
    <section
      id="solana-attestation"
      aria-labelledby="solana-attestation-heading"
      className="scroll-mt-24 rounded-lg border border-border/80 bg-surface/40 px-4 py-5 sm:px-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.14em] text-fg-dim">
            Solana · {attesterStatus?.cluster ?? "devnet"}
          </p>
          <h3
            id="solana-attestation-heading"
            className="mt-1 text-sm font-semibold text-fg"
          >
            Attest this audit on-chain
          </h3>
          <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-fg-dim">
            Anchors a SHA-256 digest of this report in a Solana Memo transaction.
            The digest is bound to this scan on the server — not edited in the
            browser. Full report stays off-chain; explorers show the memo hash.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAttest}
            disabled={
              status === "attesting" ||
              status === "verifying" ||
              Boolean(needsFunding)
            }
            className="rounded-md bg-accent px-3 py-1.5 text-[12px] font-medium text-bg transition enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === "attesting" ? "Attesting…" : "Attest on Solana"}
          </button>
          {attestation ? (
            <button
              type="button"
              onClick={handleVerify}
              disabled={status === "attesting" || status === "verifying"}
              className="rounded-md border border-border-strong px-3 py-1.5 text-[12px] font-medium text-fg transition enabled:hover:border-accent enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === "verifying" ? "Verifying…" : "Verify"}
            </button>
          ) : null}
        </div>
      </div>

      <p className="mt-3 break-all font-mono text-[11px] text-fg-dim">
        Report hash · {report.reportHash}
      </p>

      {attesterStatus ? (
        <div className="mt-3 space-y-2 text-[11px] text-fg-dim">
          <p>
            Attester {shorten(attesterStatus.attester, 6)} ·{" "}
            {attesterStatus.balanceSol.toFixed(4)} SOL
            {" · "}
            <button
              type="button"
              onClick={copyAttester}
              className="text-scan underline-offset-2 hover:underline"
            >
              {copied ? "Copied" : "Copy address"}
            </button>
            {" · "}
            <a
              href={attesterStatus.accountExplorerUrl}
              target="_blank"
              rel="noreferrer"
              className="text-scan underline-offset-2 hover:underline"
            >
              Explorer
            </a>
          </p>
          {needsFunding ? (
            <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-100">
              Attester needs ~0.001 SOL before demo. Fund{" "}
              <span className="font-mono">{attesterStatus.attester}</span> via{" "}
              <a
                href={attesterStatus.faucetUrl}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                faucet.solana.com
              </a>
              , then{" "}
              <button
                type="button"
                onClick={() => void refreshStatus()}
                className="underline underline-offset-2"
              >
                refresh balance
              </button>
              .
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 text-[12px] text-red-300" role="alert">
          {error}
        </p>
      ) : null}

      {attestation ? (
        <dl className="mt-4 grid gap-2 text-[12px] sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-fg-dim">On-chain hash</dt>
            <dd className="mt-0.5 break-all font-mono text-fg">
              {attestation.reportHash}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-fg-dim">Transaction</dt>
            <dd className="mt-0.5">
              <a
                href={attestation.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-scan underline-offset-2 hover:underline"
              >
                {shorten(attestation.signature, 10)}
              </a>
              <span className="ml-2 text-fg-dim">({attestation.cluster})</span>
            </dd>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-fg-dim">Memo</dt>
            <dd className="mt-0.5 break-all font-mono text-fg-dim">
              {attestation.memo}
            </dd>
          </div>
        </dl>
      ) : null}

      {verification ? (
        <p
          className={`mt-3 text-[12px] ${
            verification.verified ? "text-accent" : "text-red-300"
          }`}
          role="status"
        >
          {verification.verified
            ? "Verified: on-chain memo matches this report hash."
            : "Not verified: memo missing or hash mismatch."}
        </p>
      ) : null}
    </section>
  );
}
