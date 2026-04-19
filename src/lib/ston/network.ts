import { Client } from "@ston-fi/sdk";
import { StonApiClient } from "@ston-fi/api";

export type TonNetwork = "mainnet" | "testnet";

/** Browser storage key for the in-app network switcher (overrides env default after first save). */
export const NETWORK_STORAGE_KEY = "settle-ton-network";

const DEFAULT_MAINNET_RPC = "https://toncenter.com/api/v2/jsonRPC";
const DEFAULT_TESTNET_RPC = "https://testnet.toncenter.com/api/v2/jsonRPC";

/** Hostname hints that an RPC URL points at TON testnet (not mainnet). */
function isLikelyTestnetRpc(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.includes("testnet") || host.includes("sandbox");
  } catch {
    return false;
  }
}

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

/**
 * Resolves JSON-RPC HTTP URL for the SDK `Client`.
 *
 * **Important:** A single `NEXT_PUBLIC_TON_HTTP_ENDPOINT` must not be used for both chains.
 * If that env points at mainnet Toncenter, testnet mode would still query mainnet and
 * hardcoded testnet contract addresses fail get-methods (often `exit_code: 9`).
 *
 * Prefer per-network overrides, or leave defaults and set only `NEXT_PUBLIC_TONCENTER_API_KEY`.
 */
export function getTonRpcHttpUrl(network: TonNetwork): string {
  const mainnetExplicit = process.env.NEXT_PUBLIC_TON_HTTP_ENDPOINT_MAINNET;
  const testnetExplicit = process.env.NEXT_PUBLIC_TON_HTTP_ENDPOINT_TESTNET;
  const legacy = process.env.NEXT_PUBLIC_TON_HTTP_ENDPOINT;

  if (network === "testnet") {
    if (testnetExplicit) return testnetExplicit;
    if (legacy && isLikelyTestnetRpc(legacy)) return legacy;
    return DEFAULT_TESTNET_RPC;
  }

  if (mainnetExplicit) return mainnetExplicit;
  if (legacy && !isLikelyTestnetRpc(legacy)) return legacy;
  return DEFAULT_MAINNET_RPC;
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
