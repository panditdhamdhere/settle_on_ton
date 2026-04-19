import Link from "next/link";

import { AppBackground } from "@/components/app-background";

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-zinc-950">
      <AppBackground />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-700 text-base font-bold text-emerald-950 shadow-lg shadow-emerald-950/35 ring-1 ring-white/15">
            S
          </span>
          <div className="leading-tight">
            <span className="block text-lg font-semibold tracking-tight text-white">
              Settle
            </span>
            <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-emerald-500/90">
              on TON
            </span>
          </div>
        </div>
        <nav className="flex items-center gap-6 text-sm">
          <Link
            href="/swap"
            className="rounded-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-600 px-6 py-2.5 font-semibold text-emerald-950 shadow-[0_12px_36px_-12px_rgba(16,185,129,0.55)] ring-1 ring-white/15 transition hover:brightness-110"
          >
            Open app
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 pb-24 pt-8 md:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-950/60 px-4 py-1.5 text-xs font-medium text-emerald-400/95 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Built with STON.fi · TonConnect · Next.js
          </p>

          <h1 className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-4xl font-semibold leading-[1.1] tracking-tight text-transparent sm:text-6xl sm:leading-[1.05]">
            Pay in what you hold.
            <br />
            They receive what they want.
          </h1>

          <p className="mx-auto mt-8 max-w-xl text-lg leading-relaxed text-zinc-400">
            <strong className="font-medium text-zinc-200">Settle</strong> routes
            cross-token payments through STON.fi—so freelancers, sellers, and
            communities can quote one asset and get paid from another without
            leaving TON.
          </p>

          <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/swap"
              className="inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-600 px-10 py-4 text-base font-semibold text-emerald-950 shadow-[0_20px_50px_-15px_rgba(16,185,129,0.55)] ring-1 ring-white/15 transition hover:brightness-110 sm:w-auto"
            >
              Start swapping
            </Link>
            <a
              href="https://docs.ston.fi/developer-section/dex/sdk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900/40 px-10 py-4 text-base font-medium text-zinc-200 backdrop-blur transition hover:border-emerald-500/40 hover:text-white sm:w-auto"
            >
              STON.fi SDK docs
            </a>
          </div>
        </div>

        <section className="mx-auto mt-28 grid max-w-5xl gap-6 md:grid-cols-3">
          {[
            {
              title: "STON.fi routing",
              body: "Swaps follow the same API-driven path as production—simulate on mainnet, sign with your wallet, broadcast on-chain.",
              icon: "◇",
            },
            {
              title: "TonConnect ready",
              body: "Connect Tonkeeper, OpenMask, or any TonConnect wallet. One flow for quote and execution.",
              icon: "◈",
            },
            {
              title: "Testnet first",
              body: "Ship safely on testnet with documented STON contracts—flip to mainnet when you are ready for real liquidity.",
              icon: "○",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="group rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-8 shadow-xl backdrop-blur-md transition hover:border-emerald-500/25 hover:bg-zinc-900/70"
            >
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-700/80 bg-zinc-950/80 text-xl text-emerald-500 transition group-hover:border-emerald-500/30 group-hover:text-emerald-400">
                {card.icon}
              </span>
              <h2 className="text-lg font-semibold text-white">{card.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-500">
                {card.body}
              </p>
            </div>
          ))}
        </section>

        <footer className="mx-auto mt-28 max-w-3xl border-t border-zinc-800/80 pt-12 text-center">
          <p className="text-sm text-zinc-600">
            <span className="font-medium text-zinc-400">Settle</span> — A weekend
            build for the STON.fi ecosystem. Nothing here is investment advice.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-xs text-zinc-600">
            <Link href="/swap" className="hover:text-emerald-500">
              App
            </Link>
            <a
              href="https://ston.fi/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-500"
            >
              STON.fi
            </a>
            <a
              href="https://docs.ston.fi/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-500"
            >
              Documentation
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
