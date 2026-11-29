// AES-256-GCM. Stored blob layout: 12-byte IV followed by ciphertext+tag.
function toB64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export async function encryptBytes(plain: ArrayBuffer): Promise<{ blob: Uint8Array<ArrayBuffer>; keyB64: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  const blob = new Uint8Array(12 + ct.length);
  blob.set(iv, 0);
  blob.set(ct, 12);
  return { blob, keyB64: toB64(raw) };
}

export async function decryptBytes(blob: Uint8Array, keyB64: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey("raw", fromB64(keyB64), "AES-GCM", false, ["decrypt"]);
  const iv = blob.slice(0, 12);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, blob.slice(12));
}
