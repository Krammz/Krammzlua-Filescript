import { describe, expect, it, beforeEach } from "vitest";

import { averageOf, clampStars, getMyRating, saveMyRating } from "@/lib/ratings";

describe("ratings", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("clampStars hanya terima 1-5 bulat", () => {
    expect(clampStars(1)).toBe(1);
    expect(clampStars(5)).toBe(5);
    expect(clampStars(0)).toBeNull();
    expect(clampStars(6)).toBeNull();
    expect(clampStars(3.5)).toBeNull();
    expect(clampStars("5")).toBeNull();
    expect(clampStars(null)).toBeNull();
  });

  it("averageOf hitung rata-rata 1 desimal, null kalau kosong", () => {
    expect(averageOf([5, 4, 4])).toBe(4.3);
    expect(averageOf([5])).toBe(5);
    expect(averageOf([])).toBeNull();
    expect(averageOf([5, 0, 9])).toBe(5);
  });

  it("simpan lalu baca rating per file, file lain tidak kena", () => {
    expect(getMyRating("file-a")).toBeNull();
    expect(saveMyRating("file-a", 4)).toBe(true);
    expect(getMyRating("file-a")).toBe(4);
    expect(getMyRating("file-b")).toBeNull();
    expect(saveMyRating("file-a", 5)).toBe(true);
    expect(getMyRating("file-a")).toBe(5);
  });

  it("tolak rating di luar 1-5 dan jangan simpan apa-apa", () => {
    expect(saveMyRating("file-a", 0)).toBe(false);
    expect(saveMyRating("file-a", 6)).toBe(false);
    expect(getMyRating("file-a")).toBeNull();
  });
});
