import {
  createConnection,
  getAttesterKeypair,
  resolveCluster,
} from "@/features/attestation/solana-client";

export const runtime = "nodejs";

/** Public status for the server attester wallet (no secrets). */
export async function GET() {
  try {
    const cluster = resolveCluster();
    const keypair = getAttesterKeypair();
    const connection = createConnection(cluster);
    const balanceLamports = await connection.getBalance(keypair.publicKey);
    const address = keypair.publicKey.toBase58();

    return Response.json({
      success: true,
      cluster,
      attester: address,
      balanceLamports,
      balanceSol: balanceLamports / 1_000_000_000,
      funded: balanceLamports >= 50_000,
      faucetUrl: "https://faucet.solana.com",
      accountExplorerUrl:
        cluster === "mainnet-beta"
          ? `https://explorer.solana.com/address/${address}`
          : `https://explorer.solana.com/address/${address}?cluster=${cluster}`,
    });
  } catch (error) {
    return Response.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load attestation status.",
      },
      { status: 500 },
    );
  }
}
