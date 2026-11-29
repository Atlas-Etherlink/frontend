import type { NextRequest } from "next/server";

const atlasApiUrl = process.env.ATLAS_API_URL ?? "http://127.0.0.1:8001";

/**
 * Proxies a read-only GET to the Atlas backend so the browser stays same-origin
 * (the backend sends no CORS headers by design).
 */
export async function proxyAtlasGet(request: NextRequest, upstreamPath: string): Promise<Response> {
  const incoming = new URL(request.url);
  const upstream = new URL(upstreamPath, atlasApiUrl);
  upstream.search = incoming.search;

  try {
    const response = await fetch(upstream, { cache: "no-store" });
    return new Response(response.body, {
      status: response.status,
      headers: {
        "content-type": response.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    return Response.json(
      {
        schema: "atlas.error.v1",
        status: "unavailable",
        code: "vault_api_unavailable",
        message: "Vault data is unavailable",
      },
      { status: 503 }
    );
  }
}
