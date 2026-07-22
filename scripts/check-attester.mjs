#!/usr/bin/env node
/**
 * Print the local attester address and current balance.
 * Fund via https://faucet.solana.com before the demo.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { Connection, Keypair, LAMPORTS_PER_SOL } = require("@solana/web3.js");

const keyPath = path.join(process.cwd(), ".data", "attester-keypair.json");

if (!fs.existsSync(keyPath)) {
  console.error(
    "Missing .data/attester-keypair.json — start the app once to create it.",
  );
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

try {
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
    console.log("1. Open https://faucet.solana.com");
    console.log(`2. Paste: ${address}`);
    console.log("3. Request 1 SOL on Devnet");
    console.log("4. Re-run: npm run check:attester");
    process.exit(2);
  }
  console.log("✅ Funded — ready to Attest on Solana.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.log("");
  console.log(`Attester address (fund manually): ${address}`);
  console.log("Faucet: https://faucet.solana.com");
  process.exit(1);
}
