import { describe, expect, it } from "vitest";

import { animateCards, prefersReducedMotion } from "@/lib/motion";

describe("motion", () => {
  it("prefersReducedMotion mengikuti matchMedia", () => {
    expect(prefersReducedMotion()).toBe(false);
  });

  it("animateCards tanpa kartu tidak error", () => {
    expect(() => animateCards()()).not.toThrow();
  });
});
