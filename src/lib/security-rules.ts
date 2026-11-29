export const DL_PER_MINUTE = 5;
export const DL_PER_HOUR = 20;
export const LOGIN_MAX_FAILS = 5;
export const LOGIN_LOCK_MINUTES = 15;
export const TOKEN_TTL_SECONDS = 60;

const BOT_UA = /(headless|phantomjs|puppeteer|playwright|selenium|webdriver|python-requests|python-urllib|aiohttp|httpx|scrapy|curl\/|wget\/|libwww|go-http-client|okhttp|java\/|node-fetch|axios|undici|httpclient|crawler|spider|bot\b|bot\/|slurp|mechanize|postman)/i;

/** True for empty, headless or common scraper/HTTP-library user agents. */
export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua || ua.trim().length < 10) return true;
  return BOT_UA.test(ua);
}

/** Seconds to wait before another download is allowed, or 0 when allowed. */
export function downloadCooldown(lastMinute: number, lastHour: number): number {
  if (lastHour >= DL_PER_HOUR) return 3600;
  if (lastMinute >= DL_PER_MINUTE) return 60;
  return 0;
}

/** Locked when there are at least 5 failed logins in the last 15 minutes since the last success. */
export function isLoginLocked(recentFailures: number): boolean {
  return recentFailures >= LOGIN_MAX_FAILS;
}
