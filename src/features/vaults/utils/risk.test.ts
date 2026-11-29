import { describe, expect, it } from "vitest";
import type { VaultOpportunity } from "../types";
import { canDeposit, describeRiskWarning, RISK_WARNING_LABELS, riskTierLabel } from "./risk";
import { getCurator, getVaultExposures } from "./vault-helpers";

const base: VaultOpportunity = {
  chain_id: 42793,
  vault_address: "0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af",
  version: "v1.1",
  name: "MEV Capital USDC",
  asset: { symbol: "USDC", decimals: 6 },
  metrics: { tvl_usd: null, liquidity_usd: null, native_apy: null, net_apy: null },
  eligible_for_review: false,
};

describe("risk warnings", () => {
  it("labels every warning code used by the approved registry", () => {
    // Codes from backend config/approved-vaults.json (backend#1).
    const registryCodes = [
      "timelock_zero", "no_guardian", "no_curator_role", "rwa_collateral", "high_lltv",
      "high_utilization_limited_withdrawals", "performance_fee_15pct", "curator_label_unverified",
      "single_market_concentration", "small_tvl",
    ];
    for (const code of registryCodes) {
      expect(RISK_WARNING_LABELS[code], code).toBeTruthy();
    }
    expect(describeRiskWarning("timelock_zero")).toBe("Owner can change markets and caps instantly (no timelock)");
  });

  it("shows unknown codes in readable form rather than hiding them", () => {
    expect(describeRiskWarning("new_oracle_risk")).toBe("New oracle risk");
    expect(describeRiskWarning("___")).toBe("Unspecified risk");
  });

  it("labels risk tiers with text", () => {
    expect(riskTierLabel("elevated")).toBe("Elevated risk");
    expect(riskTierLabel(undefined)).toBe("Not reviewed");
  });
});

describe("canDeposit", () => {
  it("is false unless the registry enables deposits", () => {
    expect(canDeposit(base)).toBe(false);
    expect(canDeposit({ ...base, feature_flags: ["display"], depositable_from_tezos_x: false })).toBe(false);
    expect(canDeposit({ ...base, feature_flags: ["display", "deposit"], depositable_from_tezos_x: false })).toBe(false);
    expect(canDeposit({ ...base, feature_flags: ["display", "deposit"], depositable_from_tezos_x: true })).toBe(true);
  });
});

describe("vault helpers never invent data", () => {
  it("returns no exposure without allocation data", () => {
    expect(getVaultExposures(base)).toEqual([]);
    expect(getVaultExposures({ ...base, exposure: ["mBASIS"] })).toEqual(["mBASIS"]);
  });

  it("does not attribute an unknown vault to a guessed curator", () => {
    expect(getCurator(base)).toEqual({ name: "Unavailable", known: false });
    expect(getCurator({ ...base, curator: { name: "Gauntlet" } })).toMatchObject({
      name: "Gauntlet",
      image: "/curators/gauntlet.svg",
      known: true,
    });
  });
});
