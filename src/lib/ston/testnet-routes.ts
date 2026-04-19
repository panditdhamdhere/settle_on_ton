/**
 * Documented STON testnet flows use specific pools; arbitrary pairs often revert in get-methods (e.g. exit_code 9).
 * @see https://docs.ston.fi/developer-section/dex/sdk/v2/swap (Testnet swaps section)
 */
export const TESTNET_TON_KEY = "ton";

export const TESTNET_TESREED_KEY =
  "kQDLvsZol3juZyOAVG8tWsJntOxeEZWEaWCbbSjYakQpuYN5";

export const TESTNET_TESTBLUE_KEY =
  "kQB_TOJSB7q3-Jm1O8s0jKFtqLElZDPjATs5uJGsujcjznq3";

/** Directed edges known to match official testnet examples (liquidity exists on the demo router). */
const SUPPORTED_EDGES: readonly [string, string][] = [
  [TESTNET_TON_KEY, TESTNET_TESREED_KEY],
  [TESTNET_TESREED_KEY, TESTNET_TON_KEY],
  [TESTNET_TESREED_KEY, TESTNET_TESTBLUE_KEY],
  [TESTNET_TESTBLUE_KEY, TESTNET_TESREED_KEY],
  [TESTNET_TESTBLUE_KEY, TESTNET_TON_KEY],
];

export function isSupportedTestnetRoute(fromKey: string, toKey: string): boolean {
  return SUPPORTED_EDGES.some(([a, b]) => a === fromKey && b === toKey);
}

export const TESTNET_ROUTE_HINT =
  "Use routes that match STON’s testnet docs: TON ↔ TesREED, TesREED ↔ TestBlue, TestBlue → TON. There is no direct TON → TestBlue pool—choose TesREED as the receive token when spending TON.";

const RPC_MISMATCH_HINT =
  "If you set NEXT_PUBLIC_TON_HTTP_ENDPOINT to mainnet Toncenter, testnet swaps still query mainnet and jetton/router get-methods fail. Remove that single override or set NEXT_PUBLIC_TON_HTTP_ENDPOINT_TESTNET=https://testnet.toncenter.com/api/v2/jsonRPC (keep the API key).";

export function explainTestnetContractError(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes("exit_code: 9") ||
    lower.includes("exit code: 9") ||
    lower.includes("unable to execute get method")
  ) {
    return `${message}\n\n${TESTNET_ROUTE_HINT}\n\n${RPC_MISMATCH_HINT}`;
  }
  return message;
}
