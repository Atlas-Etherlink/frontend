import type { NextRequest } from "next/server";
import { proxyAtlasGet } from "../_lib/atlas-proxy";

/** Read-only cross-chain opportunities, not depositable from Tezos X (backend `GET /v1/opportunities`). */
export async function GET(request: NextRequest) {
  return proxyAtlasGet(request, "/v1/opportunities");
}
