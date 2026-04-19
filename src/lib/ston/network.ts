import { Client } from "@ston-fi/sdk";
import { StonApiClient } from "@ston-fi/api";

export type TonNetwork = "mainnet" | "testnet";

/** Browser storage key for the in-app network switcher (overrides env default after first save). */
export const NETWORK_STORAGE_KEY = "settle-ton-network";

const DEFAULT_MAINNET_RPC = "https://toncenter.com/api/v2/jsonRPC";
const DEFAULT_TESTNET_RPC = "https://testnet.toncenter.com/api/v2/jsonRPC";

/**
 * Build-time default when no saved preference exists yet.
 * `NEXT_PUBLIC_TON_NETWORK=mainnet` favors mainnet; otherwise testnet.
 */
export function getDefaultTonNetwork(): TonNetwork {
  const v = process.env.NEXT_PUBLIC_TON_NETWORK?.toLowerCase();
  if (v === "mainnet") return "mainnet";
  return "testnet";
}

/** @deprecated use getDefaultTonNetwork — name kept for older imports */
export function getTonNetwork(): TonNetwork {
  return getDefaultTonNetwork();
}

export function readStoredTonNetwork(): TonNetwork | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(NETWORK_STORAGE_KEY);
    if (v === "mainnet" || v === "testnet") return v;
  } catch {
    /* private mode / quota */
  }
  return null;
}

export function writeStoredTonNetwork(network: TonNetwork): void {
  try {
    window.localStorage.setItem(NETWORK_STORAGE_KEY, network);
  } catch {
    /* ignore */
  }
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
