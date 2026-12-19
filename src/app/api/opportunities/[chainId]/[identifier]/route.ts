import type { NextRequest } from "next/server";
import { proxyAtlasGet } from "../../../_lib/atlas-proxy";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ chainId: string; identifier: string }> },
) {
  const { chainId, identifier } = await context.params;
  return proxyAtlasGet(request, `/v1/opportunities/${encodeURIComponent(chainId)}/${encodeURIComponent(identifier)}`);
}
