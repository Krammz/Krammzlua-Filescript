import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Link2, LogOut, Send, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { linkNameOf, luaTypeOf, previewTypeOf, validateLinkUrl, validateLuaFile, validatePreviewFile } from "@/lib/file-rules";
import { addLinkFile, BUCKET, filesQueryKey, maybeUploadPreview } from "./api";

export function AdminPanel() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"upload" | "link">("upload");
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewLocalUrl, setPreviewLocalUrl] = useState<string | null>(null);
  const [previewInputKey, setPreviewInputKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const [showPw, setShowPw] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");

  function pick(f: File | undefined) {
    if (!f) { setFile(null); return; }
    const err = validateLuaFile(f.name, f.size);
    if (err) {
      toast.error(err);
      setInputKey((k) => k + 1);
      { setFile(null); return; }
    }
    setFile(f);
    if (!name) setName(f.name.replace(/\.(luac?|zip)$/i, ""));
  }

  function onLinkChange(v: string) {
    setLinkUrl(v);
    if (!name.trim() && !validateLinkUrl(v)) {
      const guessed = linkNameOf(v);
      if (guessed !== "File link") setName(guessed);
    }
  }

  function pickPreview(f: File | undefined) {
    if (!f) { clearPreview(); return; }
    const err = validatePreviewFile(f.name, f.size);
    if (err) {
      toast.error(err);
      setPreviewInputKey((k) => k + 1);
      return;
    }
    if (previewLocalUrl) URL.revokeObjectURL(previewLocalUrl);
    setPreviewFile(f);
    setPreviewLocalUrl(URL.createObjectURL(f));
  }

  function clearPreview() {
    if (previewLocalUrl) URL.revokeObjectURL(previewLocalUrl);
    setPreviewFile(null);
    setPreviewLocalUrl(null);
    setPreviewInputKey((k) => k + 1);
  }

  function previewField(id: string) {
    return (
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={id}>Foto/video preview (opsional, maks 20 MB)</Label>
        <Input key={previewInputKey} id={id} type="file" accept="image/*,video/*" onChange={(e) => pickPreview(e.target.files?.[0])} className="file:text-primary" />
        {previewFile && previewLocalUrl && (
          <div className="mt-2 flex items-start gap-3">
            {previewTypeOf(previewFile.name) === "video" ? (
              <video src={previewLocalUrl} className="h-20 w-32 rounded-lg border border-border object-cover" muted playsInline />
            ) : (
              <img src={previewLocalUrl} alt="Preview" className="h-20 w-32 rounded-lg border border-border object-cover" />
            )}
            <div className="min-w-0">
              <p className="truncate text-sm">{previewFile.name}</p>
              <Button type="button" variant="outline" size="sm" className="mt-1" onClick={clearPreview}><X /> Hapus preview</Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { toast.error("Pilih file terlebih dahulu."); return; }
    const err = validateLuaFile(file.name, file.size);
    const type = luaTypeOf(file.name);
    if (err || !type) { toast.error(err ?? "File tidak valid."); return; }
    const cleanName = name.trim() || file.name.replace(/\.(luac?|zip)$/i, "");
    setBusy(true);
    let preview = { preview_path: null as string | null, preview_type: null as "image" | "video" | null };
    try {
      preview = await maybeUploadPreview(previewFile);
    } catch (err) {
      setBusy(false);
      toast.error(err instanceof Error ? err.message : "Upload preview gagal.");
      return;
    }
    const path = `${crypto.randomUUID()}.${type}`;
    const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: "application/octet-stream" });
    if (up.error) {
      if (preview.preview_path) await supabase.storage.from(BUCKET).remove([preview.preview_path]);
      setBusy(false);
      { toast.error("Upload gagal: " + up.error.message); return; }
    }
    const ins = await supabase.from("public_files").insert({ name: cleanName, file_type: type, size_bytes: file.size, storage_path: path, source_type: "upload", external_url: null, preview_path: preview.preview_path, preview_type: preview.preview_type });
    setBusy(false);
    if (ins.error) {
      await supabase.storage.from(BUCKET).remove([path, ...(preview.preview_path ? [preview.preview_path] : [])]);
      { toast.error("Gagal menyimpan data file."); return; }
    }
    toast.success("File berhasil dikirim ke publik!");
    setName("");
    setFile(null);
    clearPreview();
    setInputKey((k) => k + 1);
    qc.invalidateQueries({ queryKey: filesQueryKey });
  }

  async function publishLink(e: React.FormEvent) {
    e.preventDefault();
    const err = validateLinkUrl(linkUrl);
    if (err) { toast.error(err); return; }
    const cleanName = name.trim() || linkNameOf(linkUrl);
    setBusy(true);
    try {
      await addLinkFile(cleanName, linkUrl, previewFile);
    } catch (err) {
      setBusy(false);
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan link.");
      return;
    }
    setBusy(false);
    toast.success("Link berhasil dikirim ke publik!");
    setName("");
    setLinkUrl("");
    clearPreview();
    qc.invalidateQueries({ queryKey: filesQueryKey });
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPw.length < 6) { toast.error("Password baru minimal 6 karakter."); return; }
    const { error } = await supabase.auth.updateUser({ password: newPw, current_password: curPw } as { password: string });
    if (error) { toast.error("Gagal mengganti password. Periksa password lama."); return; }
    toast.success("Password admin berhasil diganti.");
    setCurPw("");
    setNewPw("");
    setShowPw(false);
  }

  return (
    <section className="rounded-2xl border border-primary/40 bg-card p-5 shadow-gold sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl tracking-wide text-gold">Panel Admin</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPw((s) => !s)}><KeyRound /> Ganti password admin</Button>
          <Button variant="outline" size="sm" onClick={() => supabase.auth.signOut()}><LogOut /> Keluar / Logout</Button>
        </div>
      </div>

      {showPw && (
        <form onSubmit={changePassword} className="mt-4 grid gap-3 rounded-xl border border-border bg-muted/40 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-1.5"><Label htmlFor="cur-pw">Password lama</Label><Input id="cur-pw" type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} required /></div>
          <div className="space-y-1.5"><Label htmlFor="new-pw">Password baru</Label><Input id="new-pw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required /></div>
          <Button type="submit">Simpan</Button>
        </form>
      )}

      <div className="mt-5 flex gap-2">
        <Button type="button" variant={mode === "upload" ? "default" : "outline"} size="sm" onClick={() => setMode("upload")}><Upload /> Upload File</Button>
        <Button type="button" variant={mode === "link" ? "default" : "outline"} size="sm" onClick={() => setMode("link")}><Link2 /> Tempel Link</Button>
      </div>

      {mode === "upload" ? (
        <form onSubmit={publish} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="file-name">Nama file</Label>
            <Input id="file-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="contoh: AutoAim" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file-pick">File (.lua / .luac / .zip, maks 8 MB)</Label>
            <Input key={inputKey} id="file-pick" type="file" accept=".lua,.luac,.zip" onChange={(e) => pick(e.target.files?.[0])} className="file:text-primary" />
          </div>
          {previewField("preview-pick-file")}
          <Button type="submit" disabled={busy} className="sm:col-span-2"><Send /> {busy ? "Mengirim…" : "Kirim ke publik"}</Button>
        </form>
      ) : (
        <form onSubmit={publishLink} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="link-name">Nama file</Label>
            <Input id="link-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="contoh: AutoAim" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="link-url">Link file (MediaFire / sfl / Bicolink / Drive)</Label>
            <Input id="link-url" value={linkUrl} onChange={(e) => onLinkChange(e.target.value)} placeholder="https://..." inputMode="url" />
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">File tidak disimpan di server ini — pengunjung akan diarahkan ke link aslinya saat menekan Buka Link.</p>
          {previewField("preview-pick-link")}
          <Button type="submit" disabled={busy} className="sm:col-span-2"><Send /> {busy ? "Mengirim…" : "Kirim link ke publik"}</Button>
        </form>
      )}
    </section>
  );
}
