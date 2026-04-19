"use client";

import Link from "next/link";
import { fromUnits, toUnits } from "@ston-fi/sdk";
import {
  TonConnectButton,
  useTonAddress,
  useTonConnectUI,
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
  getTonNetwork,
} from "@/lib/ston/network";
import { TESTNET_STON_ASSETS } from "@/lib/ston/testnet-assets";
import type { AppAsset, SwapQuote } from "@/lib/ston/types";

function initialTestnetToKey(): string {
  const firstJetton = TESTNET_STON_ASSETS.find((a) => a.kind === "Jetton");
  return firstJetton?.key ?? TESTNET_STON_ASSETS[1]?.key ?? "";
}

export function SettleApp() {
  const wallet = useTonAddress();
  const [tonConnectUI] = useTonConnectUI();

  const network = useMemo(() => getTonNetwork(), []);
  const stonApi = useMemo(() => createStonApiClient(), []);
  const tonClient = useMemo(
    () => createTonClient(network),
    [network],
  );

  const [assets, setAssets] = useState<AppAsset[]>(() =>
    network === "testnet" ? TESTNET_STON_ASSETS : [],
  );
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [fromKey, setFromKey] = useState<string>("ton");
  const [toKey, setToKey] = useState<string>(() =>
    network === "testnet" ? initialTestnetToKey() : "",
  );
  const [amountIn, setAmountIn] = useState("1");
  const [slippage, setSlippage] = useState("0.01");
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"quote" | "swap" | null>(null);

  useEffect(() => {
    if (network !== "mainnet") return;

    let cancelled = false;
    (async () => {
      try {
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

        setAssets(mapped);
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
      setQuoteError(e instanceof Error ? e.message : "Swap failed.");
    } finally {
      setBusy(null);
    }
  }, [fromAsset, quote, toAsset, tonClient, tonConnectUI, wallet]);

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

  const networkLabel =
    network === "testnet" ? "TON testnet" : "TON mainnet";

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col gap-8 px-4 pb-14 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          className="group flex items-center gap-3 rounded-xl outline-none ring-emerald-500/40 ring-offset-2 ring-offset-zinc-950 transition hover:text-emerald-400 focus-visible:ring-2"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-700 text-sm font-bold text-emerald-950 shadow-md shadow-emerald-900/50 transition group-hover:from-emerald-300 group-hover:to-emerald-600">
            S
          </span>
          <div className="text-left leading-tight">
            <span className="block text-base font-semibold tracking-tight text-white">
              Settle
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500">
              ← Landing
            </span>
          </div>
        </Link>
        <TonConnectButton />
      </div>

      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-500/90">
          STON.fi · {networkLabel}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 md:text-3xl">
          Swap route
        </h1>
        <p className="text-sm leading-relaxed text-zinc-400">
          Pay from the token you already hold—route the trade through STON.fi so
          the other side receives the asset they actually want. Connect a wallet,
          get a quote, confirm the swap.
        </p>
        {network === "testnet" && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-sm text-amber-100">
            Testnet: use Tonkeeper (or your wallet) in{" "}
            <strong className="font-semibold">testnet mode</strong>. The STON REST
            API only simulates mainnet—here we use the{" "}
            <strong className="font-semibold">official STON testnet router</strong>{" "}
            with a conservative <code className="text-amber-200">minAsk</code>{" "}
            (see docs). Fund your wallet from a testnet faucet; swap small amounts.
          </p>
        )}
      </header>

      {assetsError && (
        <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
          {assetsError}
        </p>
      )}

      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 shadow-xl backdrop-blur">
        <div className="grid gap-2">
          <label className="text-xs font-medium text-zinc-500">You pay</label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-600"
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
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-600 sm:max-w-[140px]"
              value={amountIn}
              onChange={(e) => setAmountIn(e.target.value)}
              placeholder="0.0"
            />
          </div>
        </div>

        <div className="grid gap-2">
          <label className="text-xs font-medium text-zinc-500">They receive</label>
          <select
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-600"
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

        <div className="grid gap-2">
          <label className="text-xs font-medium text-zinc-500">
            Slippage tolerance (mainnet quotes only; ignored on testnet prep)
          </label>
          <input
            type="text"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-600"
            value={slippage}
            onChange={(e) => setSlippage(e.target.value)}
          />
        </div>

        <button
          type="button"
          disabled={busy !== null || !assets.length}
          onClick={() => void runQuote()}
          className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy === "quote" ? "Getting quote…" : "Prepare quote"}
        </button>

        {quoteError && (
          <p className="text-sm text-red-400">{quoteError}</p>
        )}

        {receivePreview !== null && toAsset && (
          <div className="rounded-xl border border-zinc-700/80 bg-zinc-950/80 px-4 py-3 text-sm">
            <p className="text-zinc-500">Estimated received (mainnet API)</p>
            <p className="mt-1 font-mono text-lg text-emerald-400">
              {receivePreview} {toAsset.symbol}
            </p>
            {quote?.mode === "mainnet" && (
              <p className="mt-2 text-xs text-zinc-500">
                Price impact (API): {quote.simulation.priceImpact}
              </p>
            )}
          </div>
        )}

        {quote?.mode === "testnet" && (
          <div className="rounded-xl border border-amber-700/60 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
            <p className="font-medium text-amber-50">Testnet quote</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/90">
              Output amount is not simulated (no STON REST API on testnet). The
              transaction uses the documented CPI router +{" "}
              <code className="text-amber-100">minAsk = 1</code> unit like STON’s
              examples—only try with small balances you are willing to lose if a
              pool is empty.
            </p>
          </div>
        )}

        <button
          type="button"
          disabled={!quote || !wallet || busy !== null}
          onClick={() => void runSwap()}
          className="w-full rounded-xl border border-zinc-600 py-3 text-sm font-semibold text-zinc-100 transition hover:border-emerald-500 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy === "swap" ? "Confirm in wallet…" : "Swap in wallet"}
        </button>

        {!wallet && (
          <p className="text-center text-xs text-zinc-500">
            Connect a wallet to sign the swap on STON.fi.
          </p>
        )}
      </section>

      <footer className="text-center text-xs text-zinc-600">
        {network === "mainnet"
          ? "Quotes and routing come from the STON.fi API (mainnet)."
          : "Testnet uses hardcoded STON DEX v2.1 contracts from official docs — not the REST API."}{" "}
        Always verify amounts in your wallet before confirming.
      </footer>
    </div>
  );
}
