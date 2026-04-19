import type { StonApiClient } from "@ston-fi/api";

export type MainnetSimulation = Awaited<
  ReturnType<StonApiClient["simulateSwap"]>
>;

/** Testnet cannot use simulateSwap — we only prepare legs with conservative minAsk. */
export type TestnetSwapQuote = {
  mode: "testnet";
  offerUnits: string;
  minAskUnits: string;
  offerAddress: string;
  askAddress: string;
};

export type SwapQuote =
  | { mode: "mainnet"; simulation: MainnetSimulation }
  | TestnetSwapQuote;

export type AppAsset = {
  key: string;
  kind: "Ton" | "Jetton";
  symbol: string;
  displayName?: string;
  decimals: number;
};
