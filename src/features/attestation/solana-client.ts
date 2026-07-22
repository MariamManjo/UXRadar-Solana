import "server-only";

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import bs58 from "bs58";

export const MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
);

export type SolanaCluster = "devnet" | "mainnet-beta" | "testnet" | "localnet";

const DEFAULT_RPC: Record<SolanaCluster, string> = {
  devnet: "https://api.devnet.solana.com",
  "mainnet-beta": "https://api.mainnet-beta.solana.com",
  testnet: "https://api.testnet.solana.com",
  localnet: "http://127.0.0.1:8899",
};

export function resolveCluster(): SolanaCluster {
  const raw = (process.env.SOLANA_CLUSTER ?? "devnet").trim().toLowerCase();
  if (
    raw === "devnet" ||
    raw === "mainnet-beta" ||
    raw === "testnet" ||
    raw === "localnet"
  ) {
    return raw;
  }
  return "devnet";
}

export function resolveRpcUrl(cluster: SolanaCluster = resolveCluster()): string {
  return (process.env.SOLANA_RPC_URL ?? DEFAULT_RPC[cluster]).trim();
}

export function createConnection(
  cluster: SolanaCluster = resolveCluster(),
): Connection {
  return new Connection(resolveRpcUrl(cluster), "confirmed");
}

function keypairFromSecretEnv(secret: string): Keypair {
  const trimmed = secret.trim();
  if (trimmed.startsWith("[")) {
    const bytes = Uint8Array.from(JSON.parse(trimmed) as number[]);
    return Keypair.fromSecretKey(bytes);
  }
  return Keypair.fromSecretKey(bs58.decode(trimmed));
}

const LOCAL_KEY_DIR = path.join(process.cwd(), ".data");
const LOCAL_KEY_PATH = path.join(LOCAL_KEY_DIR, "attester-keypair.json");

function loadOrCreateLocalKeypair(): Keypair {
  if (existsSync(LOCAL_KEY_PATH)) {
    const raw = readFileSync(LOCAL_KEY_PATH, "utf8");
    const bytes = Uint8Array.from(JSON.parse(raw) as number[]);
    return Keypair.fromSecretKey(bytes);
  }

  mkdirSync(LOCAL_KEY_DIR, { recursive: true });
  const keypair = Keypair.generate();
  writeFileSync(
    LOCAL_KEY_PATH,
    JSON.stringify(Array.from(keypair.secretKey)),
    { mode: 0o600 },
  );
  return keypair;
}

/** Server-side attester: env secret preferred, else persisted local demo key. */
export function getAttesterKeypair(): Keypair {
  const secret = process.env.SOLANA_ATTESTER_SECRET_KEY;
  if (secret) {
    return keypairFromSecretEnv(secret);
  }
  return loadOrCreateLocalKeypair();
}

export function explorerTxUrl(
  signature: string,
  cluster: SolanaCluster,
): string {
  const clusterQuery =
    cluster === "mainnet-beta" ? "" : `?cluster=${cluster}`;
  return `https://explorer.solana.com/tx/${signature}${clusterQuery}`;
}

export function buildMemoInstruction(memo: string): TransactionInstruction {
  return new TransactionInstruction({
    keys: [],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(memo, "utf8"),
  });
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureDevnetBalance(
  connection: Connection,
  publicKey: PublicKey,
): Promise<void> {
  const balance = await connection.getBalance(publicKey);
  if (balance >= 50_000) {
    return;
  }

  const amounts = [1_000_000_000, 500_000_000, 100_000_000];
  let lastError: unknown;

  for (let attempt = 0; attempt < amounts.length; attempt += 1) {
    try {
      const signature = await connection.requestAirdrop(
        publicKey,
        amounts[attempt]!,
      );
      const latest = await connection.getLatestBlockhash();
      await connection.confirmTransaction(
        {
          signature,
          ...latest,
        },
        "confirmed",
      );

      const funded = await connection.getBalance(publicKey);
      if (funded >= 50_000) {
        return;
      }
    } catch (error) {
      lastError = error;
      await sleep(750 * (attempt + 1));
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : String(lastError ?? "");

  throw new Error(
    `Attester wallet ${publicKey.toBase58()} needs SOL on ${resolveCluster()}. ` +
      `Airdrop failed (${message || "unknown error"}). ` +
      `Fund it via https://faucet.solana.com or set SOLANA_ATTESTER_SECRET_KEY to a funded key.`,
  );
}

export async function sendMemoTransaction(input: {
  memo: string;
  connection?: Connection;
  payer?: Keypair;
  cluster?: SolanaCluster;
}): Promise<{ signature: string; attester: string }> {
  const cluster = input.cluster ?? resolveCluster();
  const connection = input.connection ?? createConnection(cluster);
  const payer = input.payer ?? getAttesterKeypair();

  if (cluster === "devnet" || cluster === "testnet" || cluster === "localnet") {
    await ensureDevnetBalance(connection, payer.publicKey);
  }

  const transaction = new Transaction().add(buildMemoInstruction(input.memo));
  const signature = await sendAndConfirmTransaction(
    connection,
    transaction,
    [payer],
    { commitment: "confirmed" },
  );

  return {
    signature,
    attester: payer.publicKey.toBase58(),
  };
}

/** Fetch a confirmed transaction and return its memo string, if present. */
export async function fetchTransactionMemo(input: {
  signature: string;
  connection?: Connection;
  cluster?: SolanaCluster;
}): Promise<{
  memo: string | null;
  slot: number | null;
  blockTime: number | null;
}> {
  const cluster = input.cluster ?? resolveCluster();
  const connection = input.connection ?? createConnection(cluster);

  const tx = await connection.getTransaction(input.signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });

  if (!tx) {
    return { memo: null, slot: null, blockTime: null };
  }

  const message = tx.transaction.message;
  const accountKeys = message.getAccountKeys();
  const compiled = message.compiledInstructions;

  for (const ix of compiled) {
    const programId = accountKeys.get(ix.programIdIndex);
    if (!programId || !programId.equals(MEMO_PROGRAM_ID)) {
      continue;
    }
    return {
      memo: Buffer.from(ix.data).toString("utf8"),
      slot: tx.slot,
      blockTime: tx.blockTime ?? null,
    };
  }

  return {
    memo: null,
    slot: tx.slot,
    blockTime: tx.blockTime ?? null,
  };
}
