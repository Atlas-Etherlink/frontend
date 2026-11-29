import type { NextRequest } from "next/server";
import { proxyAtlasGet } from "../_lib/atlas-proxy";

/** Approved, onchain-verified Tezos X vaults (backend `GET /v1/vaults`). */
export async function GET(request: NextRequest) {
  return proxyAtlasGet(request, "/v1/vaults");
}
