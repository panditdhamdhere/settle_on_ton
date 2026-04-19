"use client";

import { TonConnectUIProvider } from "@tonconnect/ui-react";

function resolveManifestUrl(): string {
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
  return `${origin.replace(/\/$/, "")}/api/tonconnect-manifest`;
}

export function TonConnectRoot({ children }: { children: React.ReactNode }) {
  return (
    <TonConnectUIProvider
      manifestUrl={resolveManifestUrl()}
      analytics={{ mode: "off" }}
    >
      {children}
    </TonConnectUIProvider>
  );
}
