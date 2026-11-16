import { describe, expect, it } from "bun:test";
import { emptyDB, fitOrderPhotoDimensions, money, normalizeSettings } from "./store.ts";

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

describe("order photo sizing", () => {
  it("limits a large photo to 1280 pixels while preserving its proportions", () => {
    expect(fitOrderPhotoDimensions(1600, 1200)).toEqual({ width: 1280, height: 960 });
  });

  it("does not enlarge small photos", () => {
    expect(fitOrderPhotoDimensions(640, 480)).toEqual({ width: 640, height: 480 });
  });
});