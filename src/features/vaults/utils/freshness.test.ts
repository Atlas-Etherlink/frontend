import { describe, expect, it } from "vitest";
import { formatUpdatedAgo, getFreshness, STALE_AFTER_MS } from "./vault-helpers";

const NOW = Date.parse("2026-12-01T12:00:00Z");

describe("getFreshness", () => {
  it("is unknown for missing or invalid timestamps, never fresh", () => {
    expect(getFreshness(null, NOW)).toBe("unknown");
    expect(getFreshness(undefined, NOW)).toBe("unknown");
    expect(getFreshness("not-a-date", NOW)).toBe("unknown");
  });

  it("is fresh within the threshold and stale beyond it", () => {
    expect(getFreshness(new Date(NOW - 60_000).toISOString(), NOW)).toBe("fresh");
    expect(getFreshness(new Date(NOW - STALE_AFTER_MS - 1).toISOString(), NOW)).toBe("stale");
  });
});

describe("formatUpdatedAgo", () => {
  it("renders Unavailable without a valid timestamp", () => {
    expect(formatUpdatedAgo(null, NOW)).toBe("Unavailable");
    expect(formatUpdatedAgo("garbage", NOW)).toBe("Unavailable");
  });

  it("renders minutes, hours, and days", () => {
    expect(formatUpdatedAgo(new Date(NOW - 10_000).toISOString(), NOW)).toBe("just now");
    expect(formatUpdatedAgo(new Date(NOW - 5 * 60_000).toISOString(), NOW)).toBe("5m ago");
    expect(formatUpdatedAgo(new Date(NOW - 3 * 3_600_000).toISOString(), NOW)).toBe("3h ago");
    expect(formatUpdatedAgo(new Date(NOW - 2 * 86_400_000).toISOString(), NOW)).toBe("2d ago");
  });
});
