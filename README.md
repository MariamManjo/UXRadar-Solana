# UXRadar

Detect conversion killers in under 60 seconds.

UXRadar scans a public website, captures desktop, tablet, and mobile views, and returns evidence-backed UX findings with clear explanations and recommended fixes.

## Current MVP

- Public URL scanning
- Desktop, tablet, and mobile screenshots
- Page-type classification
- Accessibility checks
- UX and conversion heuristics
- Evidence-region highlighting
- Problem, impact, recommendation, developer fix, and source references
- Confidence-aware findings
- Solana audit attestation (report hash anchored in a memo transaction)
- Automated tests with Vitest

## Product Positioning

**Target audience:**  
SaaS founders and product teams.

**Core value:**  
Help teams understand which UX problems should be fixed first.

## Tech Stack

- Next.js
- TypeScript
- Playwright
- axe-core
- Solana (`@solana/web3.js` memo attestation on devnet)
- Vitest
- Tailwind CSS

## How It Works

1. Enter a public website URL.
2. UXRadar captures multiple viewports.
3. The analysis engine inspects page structure, accessibility, interaction patterns, and conversion friction.
4. The report connects each finding to visual or DOM evidence.
5. Optionally attest the report hash on Solana, then verify the transaction.

## Local Development

```bash
npm install
npx playwright install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Solana attestation (optional for local demo)

Attestation defaults to **Solana devnet**. No wallet login is required — the server signs with a local attester keypair (auto-created under `.data/attester-keypair.json`) or `SOLANA_ATTESTER_SECRET_KEY`.

```bash
# optional overrides
SOLANA_CLUSTER=devnet
SOLANA_RPC_URL=https://api.devnet.solana.com
# SOLANA_ATTESTER_SECRET_KEY=<base58 or JSON byte array>
```

If the public airdrop faucet is rate-limited, fund the attester address shown in the report panel via [faucet.solana.com](https://faucet.solana.com), then click **Attest on Solana** again.

Demo path: scan a URL → open the report → **Attest on Solana** → **Verify**.

Other useful commands:

```bash
npm run lint
npm run test
npm run build
```

`npm install` also runs a postinstall step that installs the Playwright Chromium browser used for scans.

## Important Limitations

- The MVP audits one public URL at a time.
- Authenticated or protected flows are not yet supported.
- Heuristic findings are hypotheses and require validation.
- Automated accessibility checks do not replace a full manual WCAG audit.
- The product does not promise guaranteed conversion improvements.
- Some websites may block automated browsers or render differently during capture.
- Solana attestation records a report hash memo; it does not store the full report on-chain.

## Roadmap

- Better page and section understanding
- Multi-page journey audits
- AI-assisted UX reasoning
- Prioritized executive summaries
- Before-and-after redesign concepts
- Shareable reports
- Figma export

## Status

Early MVP under active development.
