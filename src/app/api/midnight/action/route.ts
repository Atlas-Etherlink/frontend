import type { NextRequest } from "next/server";
import { z } from "zod";

const PRIVATE_MORPHO_API_BASE = process.env.MORPHO_PRIVATE_API_URL ?? "https://private.api.morpho.org";

const actionRequestSchema = z.object({
  chainId: z.number().int().positive(),
  marketId: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
  account: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
  side: z.enum(["lend", "exit"]),
  amount: z.string().regex(/^\d+$/),
});

/** Reports whether the server has a Morpho Midnight private Action API key configured, without leaking it. */
export async function GET() {
  const configured = Boolean(process.env.MORPHO_API_KEY && process.env.MORPHO_API_KEY.trim().length > 0);
  return Response.json({ configured });
}

/**
 * Server-side proxy to Morpho Midnight's authenticated Action API (`private.api.morpho.org`).
 * Never exposes `MORPHO_API_KEY` to the browser. Degrades cleanly with 501 when unconfigured.
 */
export async function POST(request: NextRequest) {
  const apiKey = process.env.MORPHO_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      {
        code: "midnight_api_key_not_configured",
        message:
          "Direct Midnight orderbook execution requires MORPHO_API_KEY on the server. Use a Midnight-allocated Vault V2 for permissionless ERC-4626 execution, or configure MORPHO_API_KEY.",
      },
      { status: 501 },
    );
  }

  const parsed = actionRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ code: "invalid_midnight_action_request", message: "Invalid action parameters." }, { status: 400 });
  }

  const { chainId, marketId, account, side, amount } = parsed.data;
  const bookSide = side === "lend" ? "asks" : "bids";

  try {
    const upstream = await fetch(`${PRIVATE_MORPHO_API_BASE}/v0/midnight/books/${marketId.toLowerCase()}/${bookSide}/take`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        chain_id: chainId,
        user: account,
        recipient: account,
        amount,
      }),
      cache: "no-store",
    });

    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return Response.json(
      { code: "midnight_action_api_unavailable", message: "Morpho Midnight Action API is unreachable." },
      { status: 503 },
    );
  }
}
