import { useEffect, useState } from "react";
import { Download, ExternalLink, Eye, FileCode2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatBytes, linkProviderOf } from "@/lib/file-rules";
import { downloadBlob, isLinkFile, previewUrl, saveFile, type PublicFile } from "./api";
import { StarRating } from "./StarRating";

export function FileCard({ file, onDelete }: { file: PublicFile; onDelete?: (f: PublicFile) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaState, setMediaState] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const isLink = isLinkFile(file);
  const isLua = file.file_type === "lua";
  const fullName = file.file_type === "link" ? file.name : `${file.name}.${file.file_type}`;

  useEffect(() => {
    if (!file.preview_path) return;
    let alive = true;
    setMediaState("loading");
    previewUrl(file.preview_path)
      .then((u) => {
        if (!alive) return;
        setMediaUrl(u);
        setMediaState("ready");
      })
      .catch(() => {
        if (alive) setMediaState("failed");
      });
    return () => {
      alive = false;
    };
  }, [file.preview_path]);

  async function openPreview() {
    if (isLink || !file.storage_path) return;
    setOpen(true);
    if (isLua && code === null) {
      setLoading(true);
      try {
        setCode(await (await downloadBlob(file.storage_path)).text());
      } catch {
        toast.error("Gagal memuat preview.");
      } finally {
        setLoading(false);
      }
    }
  }

  async function download() {
    try {
      await saveFile(file);
    } catch {
      toast.error("Gagal mengunduh file.");
    }
  }

  function openLink() {
    if (file.external_url) window.open(file.external_url, "_blank", "noopener,noreferrer");
  }

  return (
    <article className="group rounded-xl border border-border bg-card p-5 shadow-gold transition-colors hover:border-primary/60">
      {file.preview_path && mediaState === "loading" && (
        <div className="mb-4 h-40 animate-pulse rounded-lg bg-muted" />
      )}
      {file.preview_path && mediaState === "ready" && mediaUrl && (
        file.preview_type === "video" ? (
          <video src={mediaUrl} controls preload="metadata" playsInline className="mb-4 max-h-64 w-full rounded-lg border border-border bg-black object-contain" />
        ) : (
          <img src={mediaUrl} alt={fullName} className="mb-4 max-h-64 w-full rounded-lg border border-border object-contain" />
        )
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
        <div className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary"><FileCode2 className="h-6 w-6" /></div>
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-foreground" title={fullName}>{fullName}</h3>
          {isLink && file.external_url && (
            <p className="mt-1 truncate font-mono text-xs text-muted-foreground" title={file.external_url}>{file.external_url}</p>
          )}
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {file.file_type !== "link" && (
              <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-primary">.{file.file_type}</span>
            )}
            {isLink && file.external_url && (
              <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-primary">{linkProviderOf(file.external_url)}</span>
            )}
            {file.size_bytes > 0 ? <span>{formatBytes(file.size_bytes)}</span> : <span>Link eksternal</span>}
            <span>{new Date(file.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {isLink ? (
          <Button size="sm" onClick={openLink}><ExternalLink /> Buka Link</Button>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={openPreview}><Eye /> Preview</Button>
            <Button size="sm" onClick={download}><Download /> Download</Button>
          </>
        )}
        {onDelete && (
          <Button variant="destructive" size="sm" onClick={() => setConfirmOpen(true)}><Trash2 /> Hapus</Button>
        )}
        <div className="ml-auto">
          <StarRating fileId={file.id} fileName={fullName} />
        </div>
      </div>

      {onDelete && (
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus file?</AlertDialogTitle>
              <AlertDialogDescription>{fullName} akan dihapus permanen dari daftar publik.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
              <AlertDialogAction
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={async (e) => {
                  e.preventDefault();
                  setDeleting(true);
                  await onDelete(file);
                  setDeleting(false);
                  setConfirmOpen(false);
                }}
              >
                {deleting ? "Menghapus…" : "Hapus"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{fullName}</DialogTitle>
            <DialogDescription>{formatBytes(file.size_bytes)} · .{file.file_type}</DialogDescription>
          </DialogHeader>
          {isLua ? (
            <pre className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-muted p-4 font-mono text-xs leading-relaxed text-foreground">
              {loading ? "Memuat kode…" : code}
            </pre>
          ) : (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-foreground">
              {file.file_type === "zip" ? (
                <>
                  <p className="font-semibold text-primary">File ini adalah arsip ZIP (.zip).</p>
                  <p className="mt-2 text-muted-foreground">
                    Isi arsip tidak bisa ditampilkan di sini. Unduh file, ekstrak, lalu masukkan isinya ke folder script
                    SA-MP Mobile kamu.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-primary">File ini adalah Lua bytecode yang sudah dikompilasi (.luac).</p>
                  <p className="mt-2 text-muted-foreground">
                    Bytecode tidak bisa ditampilkan sebagai kode sumber yang bisa dibaca. Unduh file lalu masukkan ke folder
                    script SA-MP Mobile kamu untuk menggunakannya.
                  </p>
                </>
              )}
            </div>
          )}
          <Button onClick={download} className="w-full sm:w-auto"><Download /> Download</Button>
        </DialogContent>
      </Dialog>
    </article>
  );
}
