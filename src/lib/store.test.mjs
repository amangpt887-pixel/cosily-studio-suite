import { describe, expect, it } from "bun:test";
import { emptyDB, money, normalizeSettings } from "./store.ts";

describe("Pakistani rupee settings", () => {
  it("uses Pakistani rupees by default", () => {
    expect(emptyDB.settings.currency).toBe("Rs.");
    expect(money(12345)).toBe("Rs.12,345");
  });

  it("upgrades the previous default rupee symbol while preserving custom currencies", () => {
    expect(normalizeSettings({ currency: "₹" }).currency).toBe("Rs.");
    expect(normalizeSettings({ currency: "£" }).currency).toBe("£");
  });
});