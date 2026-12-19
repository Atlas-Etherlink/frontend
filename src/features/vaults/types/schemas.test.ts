import { describe, expect, it } from "vitest";
import { opportunitiesEnvelopeSchema, vaultsEnvelopeSchema } from "./index";

// Trimmed copy of a real backend#1 `/v1/vaults` item (live run, block 59,122,441).
const approvedItem = {
  chain_id: 42793,
  interface: "evm",
  protocol: "morpho",
  vault_address: "0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af",
  factory_address: "0x997a79c3c04c5b9eb27d343ae126bccfb5d74781",
  version: "v1.1",
  source_kind: "atlas_registry",
  name: "MEV Capital USDC",
  symbol: null,
  asset: { address: "0x796ea11fa2dd751ed01b53c372ffdb4aaa8f00f9", symbol: "USDC", decimals: 6 },
  curator: { name: "MEV Capital", label_source: "vault_name_unverified", role_address: null },
  metrics: { native_apy: null, net_apy: null, tvl_usd: null, liquidity_usd: null },
  allocations: [],
  eligible_for_review: false,
  risk_tier: "elevated",
  risk_warnings: ["timelock_zero", "no_guardian"],
  feature_flags: ["display"],
  depositable_from_tezos_x: false,
  review: {
    status: "approved",
    reviewer: "HuyDo",
    reviewed_at: "2026-11-29",
    rationale_path: "docs/vault-reviews/2026-11-29-etherlink-v1-1-initial.md",
  },
  verification: {
    status: "verified",
    block_number: 59122441,
    block_hash: "0x" + "ab".repeat(32),
    checked_at: "2026-11-29T01:20:00Z",
  },
  fetched_at: "2026-11-29T01:20:00Z",
};

describe("vault schemas", () => {
  it("parses approved vaults with risk, review, and verification data", () => {
    const parsed = vaultsEnvelopeSchema.parse({ schema: "atlas.vaults.v1", items: [approvedItem], policy_notice: "x" });
    const vault = parsed.items[0]!;
    expect(vault.risk_tier).toBe("elevated");
    expect(vault.risk_warnings).toEqual(["timelock_zero", "no_guardian"]);
    expect(vault.verification?.block_number).toBe(59122441);
    expect(vault.metrics.tvl_usd).toBeNull();
  });

  it("rejects unknown risk tiers and feature flags", () => {
    expect(() =>
      vaultsEnvelopeSchema.parse({ schema: "atlas.vaults.v1", items: [{ ...approvedItem, risk_tier: "low" }], policy_notice: "x" })
    ).toThrow();
    expect(() =>
      vaultsEnvelopeSchema.parse({
        schema: "atlas.vaults.v1",
        items: [{ ...approvedItem, feature_flags: ["leverage"] }],
        policy_notice: "x",
      })
    ).toThrow();
  });

  it("requires cross-chain opportunities to be non-depositable", () => {
    const row = {
      chain_id: 8453,
      vault_address: "0x" + "a".repeat(40),
      version: "v2",
      metrics: { tvl_usd: 1 },
      eligible_for_review: true,
      depositable_from_tezos_x: false,
    };
    expect(opportunitiesEnvelopeSchema.parse({ schema: "atlas.opportunities.v1", items: [row], policy_notice: "x" }).items).toHaveLength(1);
    expect(
      opportunitiesEnvelopeSchema.parse({
        schema: "atlas.opportunities.v1",
        items: [{ ...row, version: "midnight" }],
        policy_notice: "x",
      }).items[0]?.version,
    ).toBe("midnight");
    expect(() =>
      opportunitiesEnvelopeSchema.parse({
        schema: "atlas.opportunities.v1",
        items: [{ ...row, depositable_from_tezos_x: true }],
        policy_notice: "x",
      })
    ).toThrow();
  });
});

describe("allocations shape", () => {
  it("accepts both the registry array and the Morpho API { items } object", async () => {
    const { vaultSchema } = await import("./index");
    const base = { chain_id: 1, vault_address: "0x1", version: "v2", metrics: {}, eligible_for_review: true };
    expect(vaultSchema.parse({ ...base, allocations: [{ a: 1 }] }).allocations).toEqual([{ a: 1 }]);
    expect(vaultSchema.parse({ ...base, allocations: { items: [{ a: 2 }] } }).allocations).toEqual([{ a: 2 }]);
  });
});
