import { describe, expect, it } from "vitest";
import { downloadCooldown, isBotUserAgent, isLoginLocked } from "@/lib/security-rules";

describe("security rules", () => {
  it("allows 5 downloads per minute, then cools down", () => {
    expect(downloadCooldown(4, 4)).toBe(0);
    expect(downloadCooldown(5, 5)).toBeGreaterThan(0);
  });
  it("allows 20 downloads per hour, then cools down", () => {
    expect(downloadCooldown(0, 19)).toBe(0);
    expect(downloadCooldown(0, 20)).toBe(3600);
  });
  it("locks admin after 5 failed logins", () => {
    expect(isLoginLocked(4)).toBe(false);
    expect(isLoginLocked(5)).toBe(true);
  });
  it("flags headless and scraper user agents", () => {
    expect(isBotUserAgent("Mozilla/5.0 (X11) HeadlessChrome/120.0")).toBe(true);
    expect(isBotUserAgent("python-requests/2.31")).toBe(true);
    expect(isBotUserAgent("curl/8.0")).toBe(true);
    expect(isBotUserAgent("")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36")).toBe(false);
  });
});
