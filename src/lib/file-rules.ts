export const MAX_FILE_BYTES = 8 * 1024 * 1024;

export type LuaType = "lua" | "luac" | "zip";

/** Returns the Lua file type, or null when the name is not .lua / .luac / .zip. */
export function luaTypeOf(fileName: string): LuaType | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".zip")) return "zip";
  if (lower.endsWith(".luac")) return "luac";
  if (lower.endsWith(".lua")) return "lua";
  return null;
}

/** Validation message in Indonesian, or null when the file is acceptable. */
export function validateLuaFile(fileName: string, size: number): string | null {
  if (!luaTypeOf(fileName)) return "Hanya file .lua, .luac atau .zip yang diizinkan.";
  if (size > MAX_FILE_BYTES) return "Ukuran file maksimal 8 MB.";
  if (size <= 0) return "File kosong tidak bisa dikirim.";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Admin signs in with a username; auth needs an email, so map it deterministically. */
export function adminEmailFor(username: string): string {
  return `${username.trim().toLowerCase()}@krammzlua.app`;
}

/** Tipe file untuk entri link. */
export type LinkFileType = LuaType | "link";

/** Tebak tipe dari ujung path URL. */
export function linkTypeOf(url: string): LinkFileType {
  try {
    return luaTypeOf(new URL(url).pathname) ?? "link";
  } catch {
    return "link";
  }
}

/** Nama penyedia yang dikenal dari host URL. */
export function linkProviderOf(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes("mediafire.com")) return "MediaFire";
    if (host === "sfl.gl" || host.endsWith(".sfl.gl")) return "sfl";
    if (host.includes("bicolink")) return "Bicolink";
    if (host.includes("drive.google.com") || host.includes("docs.google.com")) return "Google Drive";
    if (host.includes("mega" + ".nz")) return "MEGA";
    if (host.includes("dropbox" + ".com")) return "Dropbox";
    if (host.includes("github" + ".com") || host.includes("raw.githubusercontent" + ".com")) return "GitHub";
    return host.startsWith("www") ? host.slice(4) : host;
  } catch {
    return "Link";
  }
}

/** Validation message in Indonesian, or null when the URL is acceptable. */
export function validateLinkUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return "Tempel link file terlebih dahulu.";
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "Link tidak valid. Tempel link lengkap, contoh: https://www.mediafire.com/file/...";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "Link harus diawali http:// atau https://.";
  }
  return null;
}

/** Tebak nama file dari ujung path URL; "File link" kalau tidak bisa ditebak. */
export function linkNameOf(url: string): string {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    const last = parts.length ? decodeURIComponent(parts[parts.length - 1] ?? "") : "";
    if (last && !/^(view|download|file|d)$/i.test(last)) {
      return last.replace(/\.(lua|luac|zip)$/i, "");
    }
  } catch {
    // abaikan, pakai fallback di bawah
  }
  return "File link";
}

export const MAX_PREVIEW_BYTES = 20 * 1024 * 1024;

export type PreviewType = "image" | "video";

/** Returns the preview type, or null when the name is not a photo/video. */
export function previewTypeOf(fileName: string): PreviewType | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png") || lower.endsWith(".gif") || lower.endsWith(".webp")) return "image";
  if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov")) return "video";
  return null;
}

/** Validation message in Indonesian, or null when the preview file is acceptable. */
export function validatePreviewFile(fileName: string, size: number): string | null {
  if (!previewTypeOf(fileName)) return "Preview hanya boleh foto (.jpg, .png, .gif, .webp) atau video (.mp4, .webm, .mov).";
  if (size > MAX_PREVIEW_BYTES) return "Ukuran preview maksimal 20 MB.";
  if (size <= 0) return "File preview kosong tidak bisa dikirim.";
  return null;
}
