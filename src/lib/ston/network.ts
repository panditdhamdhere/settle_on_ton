import { Client } from "@ston-fi/sdk";
import { StonApiClient } from "@ston-fi/api";

export type TonNetwork = "mainnet" | "testnet";

const DEFAULT_MAINNET_RPC = "https://toncenter.com/api/v2/jsonRPC";
const DEFAULT_TESTNET_RPC = "https://testnet.toncenter.com/api/v2/jsonRPC";

/**
 * Defaults to testnet (safe for development). Set `NEXT_PUBLIC_TON_NETWORK=mainnet` for production.
 */
export function getTonNetwork(): TonNetwork {
  const v = process.env.NEXT_PUBLIC_TON_NETWORK?.toLowerCase();
  if (v === "mainnet") return "mainnet";
  return "testnet";
}

export function getTonRpcHttpUrl(network: TonNetwork): string {
  if (process.env.NEXT_PUBLIC_TON_HTTP_ENDPOINT) {
    return process.env.NEXT_PUBLIC_TON_HTTP_ENDPOINT;
  }
  return network === "testnet" ? DEFAULT_TESTNET_RPC : DEFAULT_MAINNET_RPC;
}

export function createStonApiClient(): StonApiClient {
  return new StonApiClient();
}

export function createTonClient(network: TonNetwork): Client {
  return new Client({
    endpoint: getTonRpcHttpUrl(network),
    apiKey: process.env.NEXT_PUBLIC_TONCENTER_API_KEY,
  });
}
