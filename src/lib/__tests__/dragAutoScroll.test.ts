import { describe, expect, it } from "vitest";
import { autoScrollDelta } from "../useDragAutoScroll";

describe("autoScrollDelta", () => {
  const H = 800;

  it("ortadayken kaydırmaz", () => {
    expect(autoScrollDelta(400, H)).toBe(0);
    expect(autoScrollDelta(120, H)).toBe(0);
    expect(autoScrollDelta(H - 120, H)).toBe(0);
  });

  it("üst kenara yaklaşınca yukarı, alt kenara yaklaşınca aşağı kaydırır", () => {
    expect(autoScrollDelta(60, H)).toBeLessThan(0);
    expect(autoScrollDelta(H - 60, H)).toBeGreaterThan(0);
  });

  it("kenara ne kadar yakınsa o kadar hızlı kaydırır", () => {
    expect(Math.abs(autoScrollDelta(10, H))).toBeGreaterThan(Math.abs(autoScrollDelta(80, H)));
    expect(Math.abs(autoScrollDelta(H - 10, H))).toBeGreaterThan(Math.abs(autoScrollDelta(H - 80, H)));
  });

  it("ekranın dışına çıkılınca hız en yüksek değerde kalır, sınırı aşmaz", () => {
    expect(autoScrollDelta(-300, H)).toBe(autoScrollDelta(0, H));
    expect(autoScrollDelta(H + 300, H)).toBe(autoScrollDelta(H, H));
    expect(Math.abs(autoScrollDelta(-300, H))).toBeLessThanOrEqual(26);
  });
});
