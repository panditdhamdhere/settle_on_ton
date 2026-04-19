"use client";

import Link from "next/link";
import { fromUnits, toUnits } from "@ston-fi/sdk";
import { CHAIN } from "@tonconnect/sdk";
import {
  TonConnectButton,
  useTonAddress,
  useTonConnectUI,
  useTonWallet,
} from "@tonconnect/ui-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  sendMainnetSwapTransaction,
  sendTestnetSwapTransaction,
  type SwapKind,
} from "@/lib/ston/swap";
import {
  createStonApiClient,
  createTonClient,
  getDefaultTonNetwork,
  readStoredTonNetwork,
  type TonNetwork,
  writeStoredTonNetwork,
} from "@/lib/ston/network";
import {
  explainTestnetContractError,
  isSupportedTestnetRoute,
  TESTNET_ROUTE_HINT,
} from "@/lib/ston/testnet-routes";
import { TESTNET_STON_ASSETS } from "@/lib/ston/testnet-assets";
import type { AppAsset, SwapQuote } from "@/lib/ston/types";
import { AppBackground } from "@/components/app-background";

function initialTestnetToKey(): string {
  const firstJetton = TESTNET_STON_ASSETS.find((a) => a.kind === "Jetton");
  return firstJetton?.key ?? TESTNET_STON_ASSETS[1]?.key ?? "";
}

export function SettleApp() {
  const wallet = useTonAddress();
  const tonWallet = useTonWallet();
  const [tonConnectUI] = useTonConnectUI();

  const [network, setNetwork] = useState<TonNetwork>(getDefaultTonNetwork);

  const [mainnetAssets, setMainnetAssets] = useState<AppAsset[]>([]);
  const assets =
    network === "testnet" ? TESTNET_STON_ASSETS : mainnetAssets;

  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [fromKey, setFromKey] = useState("ton");
  const [toKey, setToKey] = useState("");
  const [amountIn, setAmountIn] = useState("1");
  const [slippage, setSlippage] = useState("0.01");
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"quote" | "swap" | null>(null);

  const stonApi = useMemo(() => createStonApiClient(), []);
  const tonClient = useMemo(
    () => createTonClient(network),
    [network],
  );

  const expectedTonChain =
    network === "testnet" ? CHAIN.TESTNET : CHAIN.MAINNET;
  const walletChainMismatch = useMemo(
    () =>
      Boolean(wallet) &&
      tonWallet != null &&
      String(tonWallet.account.chain) !== String(expectedTonChain),
    [expectedTonChain, tonWallet, wallet],
  );

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time localStorage restore after mount (unavailable on server) */
    const stored = readStoredTonNetwork();
    if (!stored) return;
    setNetwork(stored);
    if (stored === "testnet") {
      setFromKey("ton");
      setToKey(initialTestnetToKey());
      setAssetsError(null);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const applyNetwork = useCallback(
    (next: TonNetwork) => {
      if (next === network) return;
      setNetwork(next);
      writeStoredTonNetwork(next);
      setQuote(null);
      setQuoteError(null);
      if (next === "testnet") {
        setFromKey("ton");
        setToKey(initialTestnetToKey());
        setAssetsError(null);
      }
    },
    [network],
  );

  useEffect(() => {
    if (network !== "mainnet") return;

    let cancelled = false;
    (async () => {
      try {
        setAssetsError(null);
        const list = await stonApi.getAssets();
        if (cancelled) return;
        const usable = list
          .filter(
            (a) =>
              !a.blacklisted &&
              !a.deprecated &&
              a.kind !== "NotAnAsset" &&
              a.kind !== "Wton",
          )
          .sort((a, b) => (b.popularityIndex ?? 0) - (a.popularityIndex ?? 0))
          .slice(0, 48);

        const mapped: AppAsset[] = usable.map((a) => ({
          key: a.kind === "Ton" ? "ton" : a.contractAddress,
          kind: a.kind === "Ton" ? "Ton" : "Jetton",
          symbol: a.symbol,
          displayName: a.displayName,
          decimals: a.decimals,
        }));

        setMainnetAssets(mapped);
        const ton = mapped.find((a) => a.kind === "Ton");
        const defaultTo =
          mapped.find((a) => a.symbol === "USDT") ??
          mapped.find((a) => a.kind === "Jetton");
        if (ton && defaultTo && defaultTo.key !== ton.key) {
          setFromKey(ton.key);
          setToKey(defaultTo.key);
        } else if (mapped[0] && mapped[1]) {
          setFromKey(mapped[0].key);
          setToKey(mapped[1].key);
        }
      } catch (e) {
        if (!cancelled) {
          setAssetsError(
            e instanceof Error ? e.message : "Failed to load assets",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [network, stonApi]);

  const assetByKey = useMemo(() => {
    const m = new Map<string, AppAsset>();
    for (const a of assets) {
      m.set(a.key, a);
    }
    return m;
  }, [assets]);

  const fromAsset = assetByKey.get(fromKey);
  const toAsset = assetByKey.get(toKey);

  const runQuote = useCallback(async () => {
    setQuote(null);
    setQuoteError(null);
    if (!fromAsset || !toAsset || fromKey === toKey) {
      setQuoteError("Pick two different assets.");
      return;
    }
    const dec = fromAsset.decimals;
    let units: bigint;
    try {
      units = toUnits(amountIn.trim(), dec);
    } catch {
      setQuoteError("Enter a valid amount.");
      return;
    }
    if (units <= BigInt(0)) {
      setQuoteError("Amount must be greater than zero.");
      return;
    }

    if (network === "testnet") {
      if (!isSupportedTestnetRoute(fromKey, toKey)) {
        setQuoteError(TESTNET_ROUTE_HINT);
        return;
      }
      /** STON REST API does not simulate testnet — match official docs (`minAskAmount: "1"`). */
      setQuote({
        mode: "testnet",
        offerUnits: units.toString(),
        minAskUnits: "1",
        offerAddress: fromKey,
        askAddress: toKey,
      });
      return;
    }

    setBusy("quote");
    try {
      const simulation = await stonApi.simulateSwap({
        offerAddress: fromKey,
        askAddress: toKey,
        offerUnits: units.toString(),
        slippageTolerance: slippage.trim() || "0.01",
      });
      setQuote({ mode: "mainnet", simulation });
    } catch (e) {
      setQuoteError(e instanceof Error ? e.message : "Quote failed.");
    } finally {
      setBusy(null);
    }
  }, [
    amountIn,
    fromAsset,
    fromKey,
    network,
    slippage,
    stonApi,
    toAsset,
    toKey,
  ]);

  const runSwap = useCallback(async () => {
    if (!quote || !wallet || !fromAsset || !toAsset) return;

    if (walletChainMismatch) {
      setQuoteError(
        network === "testnet"
          ? "Wallet is not on testnet. Switch Tonkeeper (or your wallet) to testnet and reconnect."
          : "Wallet is not on mainnet. Switch your wallet to mainnet and reconnect.",
      );
      return;
    }

    if (quote.mode === "testnet") {
      if (!isSupportedTestnetRoute(fromKey, toKey)) {
        setQuoteError(TESTNET_ROUTE_HINT);
        return;
      }
      if (
        fromKey !== quote.offerAddress ||
        toKey !== quote.askAddress
      ) {
        setQuoteError(
          "Tokens changed since the last quote. Press “Prepare quote” again.",
        );
        return;
      }
    }

    let kind: SwapKind;
    if (fromAsset.kind === "Ton") {
      kind = "ton-to-jetton";
    } else if (toAsset.kind === "Ton") {
      kind = "jetton-to-ton";
    } else {
      kind = "jetton-to-jetton";
    }

    setBusy("swap");
    setQuoteError(null);
    try {
      if (quote.mode === "mainnet") {
        await sendMainnetSwapTransaction(
          tonConnectUI,
          tonClient,
          wallet,
          quote.simulation,
          kind,
        );
      } else {
        await sendTestnetSwapTransaction(
          tonConnectUI,
          tonClient,
          wallet,
          quote,
          kind,
        );
      }
    } catch (e) {
      const raw = e instanceof Error ? e.message : "Swap failed.";
      setQuoteError(
        quote.mode === "testnet"
          ? explainTestnetContractError(raw)
          : raw,
      );
    } finally {
      setBusy(null);
    }
  }, [
    fromAsset,
    fromKey,
    quote,
    toAsset,
    toKey,
    tonClient,
    tonConnectUI,
    wallet,
    walletChainMismatch,
    network,
  ]);

  const testnetRouteOk =
    network !== "testnet" ||
    isSupportedTestnetRoute(fromKey, toKey);

  const testnetQuoteMismatch =
    network === "testnet" &&
    quote?.mode === "testnet" &&
    (fromKey !== quote.offerAddress || toKey !== quote.askAddress);

  const receivePreview =
    quote?.mode === "mainnet" && toAsset
      ? (() => {
          try {
            return fromUnits(BigInt(quote.simulation.askUnits), toAsset.decimals);
          } catch {
            return quote.simulation.askUnits;
          }
        })()
      : null;

  const inputClass =
    "w-full cursor-pointer rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3.5 text-[15px] leading-snug text-zinc-100 shadow-inner shadow-black/30 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/45 focus:ring-2 focus:ring-emerald-500/15";

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-zinc-950">
      <AppBackground />

      <div className="relative z-10 mx-auto flex h-[100dvh] w-full max-w-7xl flex-col px-4 pt-4 sm:px-6 sm:pt-5 lg:px-10">
        <nav className="mb-5 flex shrink-0 items-center justify-between gap-4 sm:mb-6">
          <Link
            href="/"
            className="group flex items-center gap-3.5 rounded-2xl outline-none ring-emerald-500/30 ring-offset-2 ring-offset-zinc-950 transition focus-visible:ring-2"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-700 text-base font-bold text-emerald-950 shadow-lg shadow-emerald-950/40 ring-1 ring-white/15 transition group-hover:shadow-emerald-500/30">
              S
            </span>
            <div className="min-w-0 text-left">
              <span className="block truncate text-[1.05rem] font-semibold tracking-tight text-white">
                Settle
              </span>
              <span className="text-[11px] font-medium tracking-wide text-zinc-500 transition group-hover:text-emerald-400/90">
                Back to landing
              </span>
            </div>
          </Link>
          <div className="settle-tonconnect shrink-0">
            <TonConnectButton />
          </div>
        </nav>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-y-contain pb-4 [scrollbar-gutter:stable] sm:gap-6 lg:pb-6">
        <div className="grid min-h-0 flex-1 grid-cols-1 items-start gap-6 lg:gap-8 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:gap-12 2xl:grid-cols-[minmax(0,24rem)_minmax(0,1.1fr)]">
        <header className="min-w-0 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300/95">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              STON.fi
            </span>
            <div
              role="group"
              aria-label="TON network"
              className="inline-flex rounded-full bg-zinc-900/95 p-1 shadow-inner shadow-black/50 ring-1 ring-white/10"
            >
              <button
                type="button"
                aria-pressed={network === "testnet"}
                onClick={() => applyNetwork("testnet")}
                className={
                  network === "testnet"
                    ? "rounded-full bg-gradient-to-r from-emerald-500/35 to-teal-600/25 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-100 shadow-sm ring-1 ring-emerald-500/35"
                    : "rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 transition hover:text-zinc-300"
                }
              >
                Testnet
              </button>
              <button
                type="button"
                aria-pressed={network === "mainnet"}
                onClick={() => applyNetwork("mainnet")}
                className={
                  network === "mainnet"
                    ? "rounded-full bg-gradient-to-r from-emerald-500/35 to-teal-600/25 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-100 shadow-sm ring-1 ring-emerald-500/35"
                    : "rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 transition hover:text-zinc-300"
                }
              >
                Mainnet
              </button>
            </div>
          </div>
          <h1 className="bg-gradient-to-b from-white via-zinc-100 to-zinc-500 bg-clip-text text-2xl font-semibold leading-[1.15] tracking-tight text-transparent sm:text-3xl xl:text-[2rem]">
            Cross-token swap
          </h1>
          <p className="max-w-xl text-[14px] leading-relaxed text-zinc-400 sm:text-[15px]">
            Spend the asset in your wallet; settlement is routed through STON.fi
            so your counterparty can receive a different token on TON.
          </p>
          {network === "testnet" && (
            <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-950/50 to-zinc-950/40 p-4 shadow-lg shadow-black/30 backdrop-blur-sm">
              <p className="text-[13px] font-semibold tracking-wide text-amber-100">
                Testnet checklist
              </p>
              <ul className="mt-2 list-inside list-disc space-y-1.5 text-[13px] leading-relaxed text-amber-100/85 marker:text-amber-500/90">
                <li>
                  Switch Tonkeeper (or your wallet) to{" "}
                  <strong className="font-semibold text-amber-50">
                    testnet mode
                  </strong>
                  .
                </li>
                <li>
                  STON REST quotes are mainnet-only—this build uses the documented
                  test CPI router with minimal{" "}
                  <code className="rounded bg-black/40 px-1 py-0.5 font-mono text-[12px] text-amber-200">
                    minAsk
                  </code>
                  . Use small amounts.
                </li>
                <li>
                  Use pool routes from the docs: <strong className="text-amber-50">TON ↔ TesREED</strong>,{" "}
                  <strong className="text-amber-50">TesREED ↔ TestBlue</strong>,{" "}
                  <strong className="text-amber-50">TestBlue → TON</strong>—not TON → TestBlue
                  directly.
                </li>
              </ul>
            </div>
          )}
        </header>

        <div className="flex min-h-0 min-w-0 flex-col gap-4">
        {assetsError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/35 bg-red-950/35 px-4 py-3 text-[13px] text-red-100 backdrop-blur-sm"
          >
            {assetsError}
          </div>
        )}

        {walletChainMismatch && (
          <div
            role="alert"
            className="rounded-2xl border border-orange-500/35 bg-orange-950/30 px-4 py-3 text-[13px] leading-relaxed text-orange-100 backdrop-blur-sm"
          >
            <span className="font-semibold text-orange-50">
              Wallet chain does not match Settle.
            </span>{" "}
            This UI is on{" "}
            <strong className="font-semibold text-orange-50">{network}</strong>,
            but your wallet reports{" "}
            <strong className="font-semibold text-orange-50">
              {String(tonWallet?.account.chain) === String(CHAIN.TESTNET)
                ? "testnet"
                : String(tonWallet?.account.chain) === String(CHAIN.MAINNET)
                  ? "mainnet"
                  : `chain ${String(tonWallet?.account.chain)}`}
            </strong>
            . Swaps would hit the wrong contracts or RPC and often fail with exit code{" "}
            <code className="rounded bg-black/35 px-1 py-0.5 font-mono text-[12px]">
              9
            </code>
            . Switch the wallet network and reconnect.
          </div>
        )}

        <section className="rounded-[1.35rem] border border-white/[0.09] bg-white/[0.035] p-1 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl xl:sticky xl:top-0">
          <div className="rounded-[1.15rem] bg-gradient-to-b from-white/[0.06] to-transparent p-[1px]">
            <div className="rounded-[1.1rem] bg-zinc-950/55 px-4 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/[0.06] pb-4 sm:mb-5 sm:pb-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                    Route
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-zinc-300">
                    Configure legs
                  </p>
                </div>
                <div className="flex gap-1 rounded-full bg-zinc-900/80 p-1 ring-1 ring-white/5">
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/95">
                    1 Quote
                  </span>
                  <span className="rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
                    2 Sign
                  </span>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-5">
                <div className="space-y-2">
                  <label className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                      You send
                    </span>
                    <span className="text-[11px] text-zinc-600">Amount</span>
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                    <select
                      className={`${inputClass} settle-select sm:min-w-0 sm:flex-1`}
                      value={fromKey}
                      onChange={(e) => setFromKey(e.target.value)}
                    >
                      {assets.map((a) => (
                        <option key={a.key} value={a.key}>
                          {a.symbol}
                          {a.displayName ? ` · ${a.displayName}` : ""}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      className={`${inputClass} tabular-nums sm:w-[8.5rem]`}
                      value={amountIn}
                      onChange={(e) => setAmountIn(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="flex justify-center py-0.5" aria-hidden>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-zinc-900/90 text-emerald-500/90 shadow-inner shadow-black/40 ring-1 ring-emerald-500/10">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-5 w-5"
                      aria-hidden
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 3a.75.75 0 0 1 .75.75v10.19l2.47-2.47a.75.75 0 1 1 1.06 1.06l-3.75 3.75a.75.75 0 0 1-1.06 0l-3.75-3.75a.75.75 0 1 1 1.06-1.06l2.47 2.47V3.75A.75.75 0 0 1 10 3Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                    They receive
                  </label>
                  <select
                    className={`${inputClass} settle-select`}
                    value={toKey}
                    onChange={(e) => setToKey(e.target.value)}
                  >
                    {assets.map((a) => (
                      <option key={`to-${a.key}`} value={a.key}>
                        {a.symbol}
                        {a.displayName ? ` · ${a.displayName}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                    Slippage{" "}
                    <span className="font-normal normal-case tracking-normal text-zinc-600">
                      (mainnet simulation)
                    </span>
                  </label>
                  <input
                    type="text"
                    className={`${inputClass} tabular-nums`}
                    value={slippage}
                    onChange={(e) => setSlippage(e.target.value)}
                  />
                </div>

                {network === "testnet" && !testnetRouteOk && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-950/25 px-3 py-3 text-[13px] leading-relaxed text-amber-100/95">
                    {TESTNET_ROUTE_HINT}
                  </div>
                )}

                <button
                  type="button"
                  disabled={
                    busy !== null ||
                    !assets.length ||
                    !testnetRouteOk ||
                    walletChainMismatch
                  }
                  onClick={() => void runQuote()}
                  className="relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-600 py-3.5 text-[15px] font-semibold text-emerald-950 shadow-[0_16px_40px_-12px_rgba(16,185,129,0.55)] transition hover:brightness-[1.05] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <span className="relative z-10">
                    {busy === "quote" ? "Fetching quote…" : "Prepare quote"}
                  </span>
                </button>

                {quoteError && (
                  <p className="whitespace-pre-wrap rounded-xl border border-red-500/30 bg-red-950/25 px-3 py-2.5 text-[13px] leading-relaxed text-red-200">
                    {quoteError}
                  </p>
                )}

                {receivePreview !== null && toAsset && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/25 px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-400/90">
                      Estimated output
                    </p>
                    <p className="mt-2 font-mono text-xl font-medium tracking-tight text-emerald-50">
                      {receivePreview}{" "}
                      <span className="text-emerald-400/90">{toAsset.symbol}</span>
                    </p>
                    {quote?.mode === "mainnet" && (
                      <p className="mt-3 text-[12px] text-zinc-500">
                        Impact (API): {quote.simulation.priceImpact}
                      </p>
                    )}
                  </div>
                )}

                {quote?.mode === "testnet" && (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 px-4 py-4 backdrop-blur-sm">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-400/95">
                      Testnet execution
                    </p>
                    <p className="mt-2 text-[13px] leading-relaxed text-amber-100/88">
                      No REST simulation on testnet. The signed swap follows STON’s
                      documented CPI router with{" "}
                      <code className="rounded-md bg-black/35 px-1.5 py-0.5 font-mono text-[12px] text-amber-200">
                        minAsk = 1
                      </code>
                      — confirm details in your wallet before approving.
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={
                    !quote ||
                    !wallet ||
                    busy !== null ||
                    !testnetRouteOk ||
                    testnetQuoteMismatch ||
                    walletChainMismatch
                  }
                  onClick={() => void runSwap()}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-3.5 text-[15px] font-semibold text-zinc-100 shadow-inner shadow-black/30 backdrop-blur-sm transition hover:border-emerald-500/35 hover:bg-emerald-500/10 hover:text-emerald-50 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  {busy === "swap" ? "Awaiting wallet…" : "Swap in wallet"}
                </button>

                {!wallet && (
                  <p className="text-center text-[12px] leading-relaxed text-zinc-500">
                    Connect your wallet above to review and sign the transaction.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
        </div>
        </div>
        </div>

        <footer className="shrink-0 border-t border-white/[0.06] bg-zinc-950/80 py-3 text-center text-[11px] leading-relaxed text-zinc-600 backdrop-blur-sm sm:py-4">
          {network === "mainnet"
            ? "Routing data from STON.fi API (mainnet)."
            : "Testnet uses documented STON DEX v2.1 contracts—not the REST API."}{" "}
          Verify every amount in your wallet before confirming.
        </footer>
      </div>
    </div>
  );
}
