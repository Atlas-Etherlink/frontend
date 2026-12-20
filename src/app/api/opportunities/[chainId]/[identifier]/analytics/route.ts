import type { NextRequest } from "next/server";
import { proxyAtlasGet } from "../../../../_lib/atlas-proxy";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ chainId: string; identifier: string }> },
) {
  const { chainId, identifier } = await context.params;
  if (!/^\d+$/.test(chainId) || !/^0x[0-9a-fA-F]{40}$/.test(identifier)) {
    return Response.json(
      { code: "invalid_vault_selector", message: "Valid numeric chainId and 0x vault address required." },
      { status: 400 },
    );
  }
  return proxyAtlasGet(
    request,
    `/v1/opportunities/${encodeURIComponent(chainId)}/${encodeURIComponent(identifier)}/analytics`,
  );
}
