const atlasApiUrl = process.env.ATLAS_API_URL ?? "http://127.0.0.1:8001";

export async function GET(request: Request) {
  const incoming = new URL(request.url);
  const upstream = new URL("/v1/vaults", atlasApiUrl);
  upstream.search = incoming.search;

  try {
    const response = await fetch(upstream, { cache: "no-store" });
    return new Response(response.body, {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return Response.json(
      { schema: "atlas.error.v1", status: "unavailable", code: "vault_api_unavailable", message: "Vault data is unavailable" },
      { status: 503 },
    );
  }
}
