# UXRadar

Detect conversion killers in under 60 seconds — then attest the report hash on Solana.

UXRadar scans a public website, captures desktop, tablet, and mobile views, and returns evidence-backed UX findings. Optionally anchors a SHA-256 digest of that report in a Solana **Memo** transaction on **devnet**, then verifies it against the explorer.

## Demo script (judges / pitch)

1. **Before the pitch:** `node scripts/check-attester.mjs` — if exit code 2, fund the printed address at [faucet.solana.com](https://faucet.solana.com).
2. Open the app → enter a public URL (e.g. a known SaaS marketing page).
3. Wait for the evidence report (~30–60s).
4. Click **Attest on Solana** → open the explorer link → show the memo `UXR1|<hash>|<host>|<count>`.
5. Click **Verify** → show hash match.

**Honest Solana story:** This is a verifiable audit receipt (hash + memo), not a custom on-chain program. No wallet connect — the server attester signs. The digest is bound to the scan on the server so the browser cannot invent findings after the fact.

## Current MVP

- Public URL scanning (Playwright)
- Desktop, tablet, and mobile screenshots
- Page-type classification
- Accessibility checks (axe-core)
- UX and conversion heuristics
- Evidence-region highlighting
- Problem, impact, recommendation, developer fix, and source references
- Confidence-aware findings
- Solana audit attestation (report hash anchored in a memo transaction)
- Automated tests with Vitest

## Product Positioning

**Target audience:** SaaS founders and product teams.

**Core value:** Help teams understand which UX problems should be fixed first — with a verifiable on-chain receipt of what was found.

## Tech Stack

- Next.js · TypeScript · Playwright · axe-core
- Solana (`@solana/web3.js` + SPL Memo program on devnet)
- Vitest · Tailwind CSS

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

Attestation defaults to **Solana devnet**. No wallet login — the server signs with `.data/attester-keypair.json` (auto-created) or `SOLANA_ATTESTER_SECRET_KEY`.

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

## Important Limitations

- One public URL per scan; authenticated flows are not supported.
- Heuristic findings are hypotheses and need validation.
- Automated accessibility checks do not replace a full WCAG audit.
- Solana attestation records a **report hash memo** via the SPL Memo program — it does not store the full report on-chain and there is no custom Anchor program yet.
- Run the app on a long-lived Node process (local/`next start`); Playwright + Chromium is a poor fit for short-lived serverless.

## Status

Hackathon MVP — real scanner + real Solana memo attestation.
