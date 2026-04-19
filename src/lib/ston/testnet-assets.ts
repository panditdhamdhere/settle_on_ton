import type { AppAsset } from "./types";

/**
 * STON.fi testnet example assets (api.ston.fi is mainnet-only; use these for testnet swaps).
 * @see https://docs.ston.fi/developer-section/dex/sdk/v2/swap
 * @see https://docs.ston.fi/developer-section/dex/sdk/v2/provide-liquidity
 */
export const TESTNET_STON_ASSETS: AppAsset[] = [
  {
    key: "ton",
    kind: "Ton",
    symbol: "TON",
    displayName: "Toncoin (testnet)",
    decimals: 9,
  },
  {
    key: "kQDLvsZol3juZyOAVG8tWsJntOxeEZWEaWCbbSjYakQpuYN5",
    kind: "Jetton",
    symbol: "TesREED",
    displayName: "TesREED · STON test pool",
    decimals: 9,
  },
  {
    key: "kQB_TOJSB7q3-Jm1O8s0jKFtqLElZDPjATs5uJGsujcjznq3",
    kind: "Jetton",
    symbol: "TestBlue",
    displayName: "TestBlue · STON test pool",
    decimals: 9,
  },
];
