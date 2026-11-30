import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Intro } from "@/components/krammz/Intro";
import { FileCard } from "@/components/krammz/FileCard";
import { AdminLogin } from "@/components/krammz/AdminLogin";
import { AdminPanel } from "@/components/krammz/AdminPanel";
import { BUCKET, fetchFiles, filesQueryKey, type PublicFile } from "@/components/krammz/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KrammzLua — File Publik SA-MP Mobile" },
      { name: "description", content: "Download script Lua dan Luac SA-MP Mobile gratis dari KrammzLua." },
      { property: "og:title", content: "KrammzLua — File Publik SA-MP Mobile" },
      { property: "og:description", content: "Download script Lua dan Luac SA-MP Mobile gratis dari KrammzLua." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    const check = async (userId: string | undefined) => {
      if (!userId) { setIsAdmin(false); return; }
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
      setIsAdmin(!!data);
    };
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => void check(session?.user.id), 0);
    });
    supabase.auth.getUser().then(({ data }) => check(data.user?.id));
    return () => sub.subscription.unsubscribe();
  }, []);
  return isAdmin;
}

function Index() {
  const [introDone, setIntroDone] = useState(false);
  // Lagu auto nyala dari loading (tampilan 1); tombol on/off baru ada
  // di tampilan 2 dan nerusin state ini, jadi lagu tidak mati sendiri
  // pas pindah tampilan.
  const [soundOn, setSoundOn] = useState(true);
  const [loginOpen, setLoginOpen] = useState(false);
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const { data: files, isPending, isError } = useQuery({ queryKey: filesQueryKey, queryFn: fetchFiles });

  async function remove(file: PublicFile) {
    const { data, error } = await supabase.from("public_files").delete().eq("id", file.id).select("id");
    if (error || !data?.length) { toast.error("Gagal menghapus file."); return; }
    if (file.storage_path) await supabase.storage.from(BUCKET).remove([file.storage_path]);
    if (file.preview_path) await supabase.storage.from(BUCKET).remove([file.preview_path]);
    toast.success("File dihapus.");
    qc.invalidateQueries({ queryKey: filesQueryKey });
  }

  return (
    <div className="relative min-h-screen bg-background">
      <BackgroundVideo active={introDone} soundOn={soundOn} onSoundChange={setSoundOn} />
      {!introDone && <Intro onDone={finishIntro} soundOn={soundOn} onSoundChange={setSoundOn} />}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="font-display text-xl tracking-widest text-gold">KL</span>
          {isAdmin ? (
            <span className="flex items-center gap-1.5 text-sm text-primary"><ShieldCheck className="h-4 w-4" /> Admin</span>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setLoginOpen(true)} className="border-primary/60 text-primary">
              <ShieldCheck /> Admin
            </Button>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-20">
        <section className="py-14 text-center sm:py-20">
          <h1 className="font-display text-6xl tracking-wider text-gold sm:text-8xl">KrammzLua</h1>
          <p className="mt-3 text-lg uppercase tracking-[0.3em] text-muted-foreground sm:text-xl">File Publik SA-MP Mobile</p>
        </section>

        {isAdmin && <div className="mb-10"><AdminPanel /></div>}

        <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Daftar file {files ? `(${files.length})` : ""}
        </h2>
        {isPending ? (
          <p className="text-muted-foreground">Memuat file…</p>
        ) : isError ? (
          <p className="text-destructive">Gagal memuat daftar file.</p>
        ) : files.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
            Belum ada file yang dipublikasikan.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {files.map((f) => <FileCard key={f.id} file={f} {...(isAdmin ? { onDelete: remove } : {})} />)}
          </div>
        )}
      </main>
      <footer className="relative z-10 border-t border-border py-6 text-center text-xs text-muted-foreground">© KrammzLua</footer>
      <AdminLogin open={loginOpen} onOpenChange={setLoginOpen} />
    </div>
  );
}

const BG_VIDEO = "https://v1.pinimg.com/videos/iht/expMp4/0d/70/8d/0d708ddad5fe3c761af268169f60be00_720w.mp4";
const BG_POSTER = "https://i.pinimg.com/videos/thumbnails/originals/0d/70/8d/0d708ddad5fe3c761af268169f60be00.0000000.jpg";

function BackgroundVideo({
  active,
  soundOn,
  onSoundChange,
}: {
  active: boolean;
  soundOn: boolean;
  onSoundChange: (on: boolean) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const muted = !soundOn;

  // Video latar tetap bisu selama intro jalan (biar tidak dobel sama
  // suara video intro), baru ikut state lagu begitu tampilan 2 aktif.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = !active || !soundOn;
    if (active) void v.play().catch(() => {});
  }, [active, soundOn]);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    const next = !soundOn;
    v.muted = !next;
    onSoundChange(next);
    void v.play().catch(() => {});
  }

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <video ref={ref} src={BG_VIDEO} poster={BG_POSTER} autoPlay muted loop playsInline preload="auto" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/70" />
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label={muted ? "Nyalakan suara" : "Matikan suara"}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-primary/60 bg-background/80 px-4 py-2.5 text-sm font-semibold text-primary shadow-gold backdrop-blur transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        {muted ? "Suara mati" : "Suara nyala"}
      </button>
    </>
  );
}
