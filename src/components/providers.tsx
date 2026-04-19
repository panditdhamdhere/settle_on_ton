"use client";

import dynamic from "next/dynamic";

const TonConnectRoot = dynamic(
  () =>
    import("./ton-connect-root").then((m) => ({
      default: m.TonConnectRoot,
    })),
  { ssr: false, loading: () => <TonConnectSkeleton /> },
);

function TonConnectSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
      Loading wallet…
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return <TonConnectRoot>{children}</TonConnectRoot>;
}
