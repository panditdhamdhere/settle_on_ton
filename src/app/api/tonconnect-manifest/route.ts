import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const host = request.headers.get("host") ?? "localhost:3000";
  const proto =
    request.headers.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;

  return NextResponse.json({
    url: base,
    name: "Settle",
    iconUrl: `${base}/next.svg`,
    termsOfUseUrl: "https://ston.fi/",
    privacyPolicyUrl: "https://ston.fi/",
  });
}
