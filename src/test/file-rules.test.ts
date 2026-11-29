import { describe, expect, it } from "vitest";
import { MAX_FILE_BYTES, MAX_PREVIEW_BYTES, linkNameOf, linkProviderOf, linkTypeOf, luaTypeOf, previewTypeOf, validateLinkUrl, validateLuaFile, validatePreviewFile } from "@/lib/file-rules";

describe("file rules", () => {
  it("accepts only .lua and .luac", () => {
    expect(luaTypeOf("a.lua")).toBe("lua");
    expect(luaTypeOf("A.LUAC")).toBe("luac");
    expect(luaTypeOf("a.txt")).toBeNull();
    expect(validateLuaFile("x.js", 10)).not.toBeNull();
  });
  it("accepts .zip", () => {
    expect(luaTypeOf("pack.ZIP")).toBe("zip");
    expect(validateLuaFile("pack.zip", 100)).toBeNull();
  });
  it("allows up to 8 MB and rejects more", () => {
    expect(validateLuaFile("x.lua", MAX_FILE_BYTES)).toBeNull();
    expect(validateLuaFile("x.lua", MAX_FILE_BYTES + 1)).not.toBeNull();
  });
});

describe("link rules", () => {
  it("guesses the file type from the URL path", () => {
    expect(linkTypeOf("https://example.com/files/aim.lua")).toBe("lua");
    expect(linkTypeOf("https://example.com/files/pack.LUAC")).toBe("luac");
    expect(linkTypeOf("https://example.com/files/pack.zip")).toBe("zip");
    expect(linkTypeOf("https://sfl.gl/abc123")).toBe("link");
    expect(linkTypeOf("bukan url")).toBe("link");
  });

  it("names known link providers", () => {
    expect(linkProviderOf("https://www.mediafire.com/file/abc/aim.zip")).toBe("MediaFire");
    expect(linkProviderOf("https://sfl.gl/abc123")).toBe("sfl");
    expect(linkProviderOf("https://bicolink.com/abc")).toBe("Bicolink");
    expect(linkProviderOf("https://drive.google.com/file/d/abc/view")).toBe("Google Drive");
    expect(linkProviderOf("https://mega.nz/file/abc#key")).toBe("MEGA");
    expect(linkProviderOf("https://www.dropbox.com/s/abc/file.zip")).toBe("Dropbox");
    expect(linkProviderOf("https://github.com/Krammz/repo")).toBe("GitHub");
    expect(linkProviderOf("https://www.contoh.net/f/x")).toBe("contoh.net");
    expect(linkProviderOf("bukan url")).toBe("Link");
  });

  it("validates pasted link URLs", () => {
    expect(validateLinkUrl("")).not.toBeNull();
    expect(validateLinkUrl("   ")).not.toBeNull();
    expect(validateLinkUrl("bukan link")).not.toBeNull();
    expect(validateLinkUrl("ftp://example.com/f.zip")).not.toBeNull();
    expect(validateLinkUrl("https://www.mediafire.com/file/abc/aim.zip")).toBeNull();
    expect(validateLinkUrl("http://sfl.gl/abc123")).toBeNull();
    expect(validateLinkUrl("  https://sfl.gl/abc123  ")).toBeNull();
  });

  it("guesses a display name from the URL", () => {
    expect(linkNameOf("https://www.mediafire.com/file/abc123/AutoAim.lua")).toBe("AutoAim");
    expect(linkNameOf("https://example.com/files/pack.zip")).toBe("pack");
    expect(linkNameOf("https://sfl.gl/abc123")).toBe("abc123");
    expect(linkNameOf("https://drive.google.com/file/d/xyz/view")).toBe("File link");
    expect(linkNameOf("bukan url")).toBe("File link");
  });
});

describe("preview rules", () => {
  it("detects photo and video preview types", () => {
    expect(previewTypeOf("foto.jpg")).toBe("image");
    expect(previewTypeOf("FOTO.JPEG")).toBe("image");
    expect(previewTypeOf("shot.png")).toBe("image");
    expect(previewTypeOf("anim.gif")).toBe("image");
    expect(previewTypeOf("shot.webp")).toBe("image");
    expect(previewTypeOf("klip.mp4")).toBe("video");
    expect(previewTypeOf("klip.webm")).toBe("video");
    expect(previewTypeOf("klip.mov")).toBe("video");
    expect(previewTypeOf("file.lua")).toBeNull();
    expect(previewTypeOf("file.zip")).toBeNull();
    expect(previewTypeOf("file.txt")).toBeNull();
  });

  it("validates preview files", () => {
    expect(validatePreviewFile("foto.jpg", 1000)).toBeNull();
    expect(validatePreviewFile("klip.mp4", MAX_PREVIEW_BYTES)).toBeNull();
    expect(validatePreviewFile("klip.mp4", MAX_PREVIEW_BYTES + 1)).not.toBeNull();
    expect(validatePreviewFile("foto.jpg", 0)).not.toBeNull();
    expect(validatePreviewFile("file.lua", 1000)).not.toBeNull();
    expect(validatePreviewFile("file.pdf", 1000)).not.toBeNull();
  });
});
