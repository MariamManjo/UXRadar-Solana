# UXRadar

Evidence-backed UX insights with optional Solana verification.

UXRadar scans any public website, identifies UX, accessibility, and conversion issues across desktop, tablet, and mobile, then optionally creates a cryptographically verifiable report by anchoring its SHA-256 hash on Solana.

<!-- Screenshots: add product images here when available
![Landing](docs/screenshots/landing.png)
![Report](docs/screenshots/report.png)
![Solana attestation](docs/screenshots/solana-attestation.png)
-->

## Why UXRadar?

Small UX problems quietly reduce conversions. Many audit reports are hard to trust because findings lack clear evidence or can be edited after the fact. UXRadar returns evidence-backed issues with screenshots and DOM context, plus optional cryptographic verification so a report hash can be independently checked.

## Why Solana?

Only a SHA-256 digest of the report is written on-chain. The full report stays off-chain. Solana provides a low-cost, immutable proof that the attested digest has not been modified. This uses the SPL Memo program on **Devnet** (not a custom Anchor program).

## Features

- [x] Multi-viewport scanning
- [x] Accessibility analysis
- [x] UX & conversion heuristics
- [x] Evidence-backed findings
- [x] Visual evidence highlighting
- [x] Actionable recommendations
- [x] Developer fixes
- [x] Confidence-aware findings
- [x] Optional Solana verification
- [x] Automated tests

## Demo Flow

1. **Before the pitch:** `node scripts/check-attester.mjs` — if exit code 2, fund the printed address at [faucet.solana.com](https://faucet.solana.com).
2. Open the app → enter a public URL (e.g. a known SaaS marketing page).
3. Wait for the evidence report (~30–60s).
4. Click **Attest on Solana** → open the explorer link → show the memo `UXR1|<hash>|<host>|<count>`.
5. Click **Verify** → show hash match.

**Honest Solana story:** This is a verifiable audit receipt (hash + memo), not a custom on-chain program. No wallet connect — the server attester signs. The digest is bound to the scan on the server so the browser cannot invent findings after the fact.

## Architecture Overview

```
Website
  ↓
Playwright Scanner
  ↓
Accessibility + UX Rules
  ↓
Evidence Engine
  ↓
Evidence Report
  ↓
SHA-256 Digest
  ↓
Solana Memo (optional verification)
```

## Product Positioning

**Target audience:** SaaS founders and product teams.

**Core value:** Help teams understand which UX problems should be fixed first — with an optional verifiable on-chain receipt of what was found.

## Tech Stack

**Frontend**

- Next.js · TypeScript · Tailwind CSS

**Scanner**

- Playwright · axe-core

**Blockchain**

- Solana (`@solana/web3.js` + SPL Memo program on Devnet)

**Testing**

- Vitest

## How It Works

1. Enter a public website URL.
2. UXRadar captures multiple viewports and runs accessibility + heuristic rules.
3. The report connects each finding to visual or DOM evidence.
4. The server stores a canonical SHA-256 digest of the finding set.
5. **Attest on Solana** writes that digest into a Memo instruction; **Verify** re-reads the transaction.

## Local Development

```bash
npm install
npx playwright install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Solana attestation (required for a live demo)

Attestation defaults to **Solana Devnet**. No wallet login — the server signs with `.data/attester-keypair.json` (auto-created) or `SOLANA_ATTESTER_SECRET_KEY`.

```bash
# optional overrides
SOLANA_CLUSTER=devnet
SOLANA_RPC_URL=https://api.devnet.solana.com
# SOLANA_ATTESTER_SECRET_KEY=<base58 or JSON byte array>

# check funding before you present
node scripts/check-attester.mjs
```

If the public RPC airdrop is rate-limited (common), fund the attester via [faucet.solana.com](https://faucet.solana.com) or [solfaucet.com](https://solfaucet.com), then re-check.

Other commands:

```bash
npm run lint
npm run test
npm run build
```

## Quality

- 76 automated tests
- Production build passing
- Deterministic report generation
- Evidence-backed findings

## Important Limitations

- One public URL per scan; authenticated flows are not supported.
- Heuristic findings are hypotheses and need validation.
- Automated accessibility checks do not replace a full WCAG audit.
- Solana attestation records a **report hash memo** via the SPL Memo program — it does not store the full report on-chain and there is no custom Anchor program yet.
- Run the app on a long-lived Node process (local/`next start`); Playwright + Chromium is a poor fit for short-lived serverless.

## Future Work

Multi-page scanning, continuous monitoring, historical reports, team collaboration, and a custom Solana program for richer on-chain attestations.

## Status

Hackathon MVP — real scanner + real Solana memo attestation.
