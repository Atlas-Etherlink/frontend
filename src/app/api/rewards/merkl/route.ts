import type { NextRequest } from "next/server";

const MERKL_API_BASE = "https://api.merkl.xyz/v4";

/**
 * Same-origin read proxy for Merkl v4 user rewards (`api.merkl.xyz` omits `Access-Control-Allow-Origin`
 * on direct browser requests). Validates parameters before forwarding.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address")?.trim().toLowerCase() ?? "";
  const chainIdRaw = searchParams.get("chainId")?.trim() ?? "";

  if (!/^0x[0-9a-f]{40}$/.test(address) || !/^\d+$/.test(chainIdRaw)) {
    return Response.json({ code: "invalid_merkl_query", message: "Valid address and chainId required." }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${MERKL_API_BASE}/users/${address}/rewards?chainId=${chainIdRaw}`, {
      headers: { Accept: "application/json", "User-Agent": "Atlas-Earn/1.0" },
      cache: "no-store",
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    return Response.json({ code: "merkl_unavailable", message: "Merkl v4 API is unreachable." }, { status: 503 });
  }
}
