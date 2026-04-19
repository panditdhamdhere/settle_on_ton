import { Client, DEX, dexFactory, pTON } from "@ston-fi/sdk";
import { Address, Cell } from "@ton/ton";
import type { TonConnectUI } from "@tonconnect/ui-react";

import type { MainnetSimulation, TestnetSwapQuote } from "./types";

export type { MainnetSimulation } from "./types";
export type { TestnetSwapQuote } from "./types";

export type SwapKind =
  | "ton-to-jetton"
  | "jetton-to-ton"
  | "jetton-to-jetton";

/** Official STON DEX v2.1 example (testnet) — @see https://docs.ston.fi/developer-section/dex/sdk/v2/swap */
const TESTNET_CPI_ROUTER =
  "kQALh-JBBIKK7gr0o4AVf9JZnEsFndqO0qTCyT-D-yBsWk0v";
const TESTNET_PTON_MASTER =
  "kQACS30DNoUQ7NfApPvzh7eBmSZ9L4ygJ-lkNWtba8TQT-Px";

async function sendThroughTonConnect(
  tonConnectUI: TonConnectUI,
  txParams: {
    to: Address;
    value: bigint;
    body?: Cell | null;
  },
): Promise<void> {
  await tonConnectUI.sendTransaction({
    validUntil: Math.floor(Date.now() / 1000) + 300,
    messages: [
      {
        address: txParams.to.toString(),
        amount: txParams.value.toString(),
        payload: txParams.body?.toBoc().toString("base64"),
      },
    ],
  });
}

export async function sendMainnetSwapTransaction(
  tonConnectUI: TonConnectUI,
  tonClient: Client,
  walletAddress: string,
  simulation: MainnetSimulation,
  kind: SwapKind,
): Promise<void> {
  const dex = dexFactory(simulation.router);
  const router = tonClient.open(
    dex.Router.create(Address.parse(simulation.routerAddress)),
  );
  const proxyTon = dex.pTON.create(simulation.router.ptonMasterAddress);

  const userWalletAddress = Address.parse(walletAddress);

  let txParams: Awaited<
    ReturnType<
      | (typeof router)["getSwapTonToJettonTxParams"]
      | (typeof router)["getSwapJettonToJettonTxParams"]
      | (typeof router)["getSwapJettonToTonTxParams"]
    >
  >;

  switch (kind) {
    case "ton-to-jetton":
      txParams = await router.getSwapTonToJettonTxParams({
        userWalletAddress,
        proxyTon,
        offerAmount: simulation.offerUnits,
        minAskAmount: simulation.minAskUnits,
        askJettonAddress: Address.parse(simulation.askAddress),
      });
      break;
    case "jetton-to-ton":
      txParams = await router.getSwapJettonToTonTxParams({
        userWalletAddress,
        proxyTon,
        offerJettonAddress: Address.parse(simulation.offerAddress),
        offerAmount: simulation.offerUnits,
        minAskAmount: simulation.minAskUnits,
      });
      break;
    case "jetton-to-jetton":
      txParams = await router.getSwapJettonToJettonTxParams({
        userWalletAddress,
        offerJettonAddress: Address.parse(simulation.offerAddress),
        askJettonAddress: Address.parse(simulation.askAddress),
        offerAmount: simulation.offerUnits,
        minAskAmount: simulation.minAskUnits,
      });
      break;
    default: {
      const _exhaustive: never = kind;
      throw new Error(`Unsupported swap kind: ${_exhaustive}`);
    }
  }

  await sendThroughTonConnect(tonConnectUI, txParams);
}

export async function sendTestnetSwapTransaction(
  tonConnectUI: TonConnectUI,
  tonClient: Client,
  walletAddress: string,
  quote: TestnetSwapQuote,
  kind: SwapKind,
): Promise<void> {
  const router = tonClient.open(
    DEX.v2_1.Router.CPI.create(TESTNET_CPI_ROUTER),
  );
  const proxyTon = pTON.v2_1.create(TESTNET_PTON_MASTER);

  const userWalletAddress = Address.parse(walletAddress);

  let txParams: Awaited<
    ReturnType<
      | (typeof router)["getSwapTonToJettonTxParams"]
      | (typeof router)["getSwapJettonToJettonTxParams"]
      | (typeof router)["getSwapJettonToTonTxParams"]
    >
  >;

  switch (kind) {
    case "ton-to-jetton":
      txParams = await router.getSwapTonToJettonTxParams({
        userWalletAddress,
        proxyTon,
        offerAmount: quote.offerUnits,
        minAskAmount: quote.minAskUnits,
        askJettonAddress: Address.parse(quote.askAddress),
      });
      break;
    case "jetton-to-ton":
      txParams = await router.getSwapJettonToTonTxParams({
        userWalletAddress,
        proxyTon,
        offerJettonAddress: Address.parse(quote.offerAddress),
        offerAmount: quote.offerUnits,
        minAskAmount: quote.minAskUnits,
      });
      break;
    case "jetton-to-jetton":
      txParams = await router.getSwapJettonToJettonTxParams({
        userWalletAddress,
        offerJettonAddress: Address.parse(quote.offerAddress),
        askJettonAddress: Address.parse(quote.askAddress),
        offerAmount: quote.offerUnits,
        minAskAmount: quote.minAskUnits,
      });
      break;
    default: {
      const _exhaustive: never = kind;
      throw new Error(`Unsupported swap kind: ${_exhaustive}`);
    }
  }

  await sendThroughTonConnect(tonConnectUI, txParams);
}
