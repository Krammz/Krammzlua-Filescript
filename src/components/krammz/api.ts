import { supabase } from "@/integrations/supabase/client";
import { linkTypeOf, previewTypeOf, validatePreviewFile } from "@/lib/file-rules";

export const BUCKET = "lua-files";

export type PreviewUpload = {
  preview_path: string | null;
  preview_type: "image" | "video" | null;
};

export type PublicFile = {
  id: string;
  name: string;
  file_type: string;
  size_bytes: number;
  storage_path: string | null;
  source_type: string;
  external_url: string | null;
  preview_path: string | null;
  preview_type: "image" | "video" | null;
  created_at: string;
};

/** True kalau entri ini berupa link eksternal, bukan file yang diunggah. */
export function isLinkFile(file: PublicFile): boolean {
  return file.source_type === "link";
}

export const filesQueryKey = ["public_files"] as const;

export async function fetchFiles(): Promise<PublicFile[]> {
  const { data, error } = await supabase
    .from("public_files")
    .select("id,name,file_type,size_bytes,storage_path,source_type,external_url,preview_path,preview_type,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  // preview_type di DB bertipe text (string); cast ke union sempit PublicFile.
  return data as PublicFile[];
}

export async function downloadBlob(path: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  if (error) throw error;
  return data;
}

/** Upload foto/video preview (opsional) ke bucket; tanpa file, kembalikan null/null. */
export async function maybeUploadPreview(file: File | null): Promise<PreviewUpload> {
  if (!file) return { preview_path: null, preview_type: null };
  const err = validatePreviewFile(file.name, file.size);
  if (err) throw new Error(err);
  const type = previewTypeOf(file.name);
  if (!type) throw new Error("Preview tidak valid.");
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const path = `preview/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file);
  if (error) throw error;
  return { preview_path: path, preview_type: type };
}

/** URL bertanda tangan (1 jam) untuk menampilkan preview dari bucket privat. */
export async function previewUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) throw error ?? new Error("Gagal membuat URL preview.");
  return data.signedUrl;
}

/** Simpan entri link eksternal (tanpa mengunggah file ke storage). */
export async function addLinkFile(name: string, url: string, previewFile?: File | null): Promise<void> {
  const cleanUrl = url.trim();
  const preview = await maybeUploadPreview(previewFile ?? null);
  const { error } = await supabase.from("public_files").insert({
    name: name.trim(),
    file_type: linkTypeOf(cleanUrl),
    size_bytes: 0,
    storage_path: null,
    source_type: "link",
    external_url: cleanUrl,
    preview_path: preview.preview_path,
    preview_type: preview.preview_type,
  });
  if (error) {
    if (preview.preview_path) await supabase.storage.from(BUCKET).remove([preview.preview_path]);
    throw error;
  }
}

export async function saveFile(file: PublicFile) {
  if (isLinkFile(file)) {
    if (!file.external_url) throw new Error("Link file tidak tersedia.");
    window.open(file.external_url, "_blank", "noopener,noreferrer");
    return;
  }
  if (!file.storage_path) throw new Error("File tidak punya sumber unduhan.");
  const blob = await downloadBlob(file.storage_path);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${file.name}.${file.file_type}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
