#!/usr/bin/env node
/**
 * Print the local attester address and current balance.
 * Fund via https://faucet.solana.com before the demo.
 */
const { Connection, Keypair, LAMPORTS_PER_SOL } = require("@solana/web3.js");
const fs = require("node:fs");
const path = require("node:path");

const keyPath = path.join(process.cwd(), ".data", "attester-keypair.json");

if (!fs.existsSync(keyPath)) {
  console.error("Missing .data/attester-keypair.json — start the app once to create it.");
  process.exit(1);
}

const bytes = Uint8Array.from(JSON.parse(fs.readFileSync(keyPath, "utf8")));
const keypair = Keypair.fromSecretKey(bytes);
const address = keypair.publicKey.toBase58();
const cluster = (process.env.SOLANA_CLUSTER || "devnet").trim();
const rpc =
  process.env.SOLANA_RPC_URL ||
  (cluster === "devnet"
    ? "https://api.devnet.solana.com"
    : `https://api.${cluster}.solana.com`);

(async () => {
  const connection = new Connection(rpc, "confirmed");
  const lamports = await connection.getBalance(keypair.publicKey);
  const sol = lamports / LAMPORTS_PER_SOL;

  console.log(`Cluster:  ${cluster}`);
  console.log(`RPC:      ${rpc}`);
  console.log(`Attester: ${address}`);
  console.log(`Balance:  ${sol} SOL (${lamports} lamports)`);
  console.log("");
  if (lamports < 50_000) {
    console.log("⚠️  NOT FUNDED — attestation will fail during the demo.");
    console.log(`1. Open https://faucet.solana.com`);
    console.log(`2. Paste: ${address}`);
    console.log(`3. Request 1 SOL on Devnet`);
    console.log(`4. Re-run: node scripts/check-attester.mjs`);
    process.exit(2);
  }
  console.log("✅ Funded — ready to Attest on Solana.");
})().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
