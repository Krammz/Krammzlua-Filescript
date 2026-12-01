import { describe, expect, it, beforeEach } from "vitest";

import { alreadyCountedThisSession, formatVisitors, markCountedThisSession } from "@/lib/visits";

describe("penghitung pengunjung", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("formatVisitors pakai format Indonesia", () => {
    expect(formatVisitors(0)).toBe("0");
    expect(formatVisitors(1234)).toBe("1.234");
    expect(formatVisitors(1000000)).toBe("1.000.000");
  });

  it("formatVisitors tolak angka tidak valid", () => {
    expect(formatVisitors(-1)).toBeNull();
    expect(formatVisitors(1.5)).toBeNull();
    expect(formatVisitors("123")).toBeNull();
    expect(formatVisitors(null)).toBeNull();
  });

  it("sesi belum dihitung sampai ditandai", () => {
    expect(alreadyCountedThisSession()).toBe(false);
    markCountedThisSession();
    expect(alreadyCountedThisSession()).toBe(true);
  });
});
