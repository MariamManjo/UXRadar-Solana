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

  async function handleAttest() {
    setStatus("attesting");
    setError(null);
    setVerification(null);

    try {
      const result = await requestAttestation(scan, report);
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

  return (
    <section
      aria-labelledby="solana-attestation-heading"
      className="rounded-lg border border-border bg-surface-2/60 px-4 py-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.14em] text-fg-dim">
            Solana
          </p>
          <h3
            id="solana-attestation-heading"
            className="mt-1 text-sm font-semibold text-fg"
          >
            Verify audit on-chain
          </h3>
          <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-fg-dim">
            Anchor a SHA-256 hash of this report in a Solana memo transaction.
            Anyone can re-check the signature against the same report digest.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAttest}
            disabled={status === "attesting" || status === "verifying"}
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

      {attesterStatus ? (
        <p className="mt-3 text-[11px] text-fg-dim">
          Attester {shorten(attesterStatus.attester, 6)} ·{" "}
          {attesterStatus.balanceSol.toFixed(4)} SOL on {attesterStatus.cluster}
          {!attesterStatus.funded ? (
            <>
              {" · "}
              <a
                href={attesterStatus.faucetUrl}
                target="_blank"
                rel="noreferrer"
                className="text-scan underline-offset-2 hover:underline"
              >
                Fund via faucet
              </a>
              {" · "}
              <a
                href={attesterStatus.accountExplorerUrl}
                target="_blank"
                rel="noreferrer"
                className="text-scan underline-offset-2 hover:underline"
              >
                View account
              </a>
            </>
          ) : null}
        </p>
      ) : null}

      {error ? (
        <p className="mt-3 text-[12px] text-red-300" role="alert">
          {error}
        </p>
      ) : null}

      {attestation ? (
        <dl className="mt-4 grid gap-2 text-[12px] sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-fg-dim">Report hash</dt>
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
