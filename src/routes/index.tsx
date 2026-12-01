import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Volume2, VolumeX } from "lucide-react";
import { Intro } from "@/components/krammz/Intro";
import { FileCard } from "@/components/krammz/FileCard";
import { VisitorCounter } from "@/components/krammz/VisitorCounter";
import { fetchFiles, filesQueryKey } from "@/components/krammz/api";
import { animateCards, animateHero, initSmoothScroll, prefersReducedMotion } from "@/lib/motion";

// Situs publik murni baca: TIDAK ADA login admin di sini — tidak ada
// tombol Admin, tidak ada cek role, tidak ada panel upload. Semua urusan
// admin (upload/hapus/ganti password) pindah ke website admin terpisah,
// jadi permukaan serangan di situs publik ini nol.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KrammzLua — File Publik SA-MP Mobile" },
      {
        name: "description",
        content: "Download script Lua dan Luac SA-MP Mobile gratis dari KrammzLua.",
      },
      { property: "og:title", content: "KrammzLua — File Publik SA-MP Mobile" },
      {
        property: "og:description",
        content: "Download script Lua dan Luac SA-MP Mobile gratis dari KrammzLua.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [introDone, setIntroDone] = useState(false);
  // Lagu auto nyala dari loading (tampilan 1); tombol on/off baru ada
  // di tampilan 2 dan nerusin state ini, jadi lagu tidak mati sendiri
  // pas pindah tampilan.
  const [soundOn, setSoundOn] = useState(true);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const {
    data: files,
    isPending,
    isError,
  } = useQuery({ queryKey: filesQueryKey, queryFn: fetchFiles });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);

  // Lenis smooth scroll, sekali pas halaman dipasang. Pengguna yang
  // minta kurangi gerakan (prefers-reduced-motion) tidak kena animasi.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    return initSmoothScroll();
  }, []);

  // Judul hero muncul per huruf/kata begitu intro selesai.
  useEffect(() => {
    if (!introDone || prefersReducedMotion()) return;
    const title = titleRef.current;
    const sub = subRef.current;
    if (!title || !sub) return;
    return animateHero(title, sub);
  }, [introDone]);

  // Kartu file masuk satu per satu pas discroll — dipasang ulang tiap
  // daftar file berubah, dan cuma setelah intro selesai supaya animasi
  // tidak jalan ketutup layar intro.
  useEffect(() => {
    if (!introDone || !files?.length || prefersReducedMotion()) return;
    return animateCards();
  }, [files, introDone]);

  return (
    <div className="relative min-h-screen bg-background">
      <BackgroundVideo active={introDone} soundOn={soundOn} onSoundChange={setSoundOn} />
      {!introDone && <Intro onDone={finishIntro} soundOn={soundOn} onSoundChange={setSoundOn} />}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 py-3">
          <span className="font-display text-xl tracking-widest text-gold">KL</span>
          <VisitorCounter />
          <span aria-hidden className="justify-self-end" />
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-20">
        <section className="py-14 text-center sm:py-20">
          <h1 ref={titleRef} className="font-display text-6xl tracking-wider text-gold sm:text-8xl">
            KrammzLua
          </h1>
          <p
            ref={subRef}
            className="mt-3 text-lg uppercase tracking-[0.3em] text-muted-foreground sm:text-xl"
          >
            File Publik SA-MP Mobile
          </p>
        </section>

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
            {files.map((f) => (
              <FileCard key={f.id} file={f} />
            ))}
          </div>
        )}
      </main>
      <footer className="relative z-10 border-t border-border py-6 text-center text-xs text-muted-foreground">
        © KrammzLua
      </footer>
    </div>
  );
}

const BG_VIDEO =
  "https://v1.pinimg.com/videos/iht/expMp4/0d/70/8d/0d708ddad5fe3c761af268169f60be00_720w.mp4";
const BG_POSTER =
  "https://i.pinimg.com/videos/thumbnails/originals/0d/70/8d/0d708ddad5fe3c761af268169f60be00.0000000.jpg";
// Berapa kali video latar boleh dimuat ulang setelah error sebelum
// menyerah dan ganti ke poster statis.
const MAX_BG_RELOADS = 2;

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
  const [failed, setFailed] = useState(false);
  const reloadsRef = useRef(0);
  const failedRef = useRef(false);
  const muted = !soundOn;

  // Video latar tetap bisu selama intro jalan (biar tidak dobel sama
  // suara video intro), baru ikut state lagu begitu tampilan 2 aktif.
  // Optimasi: elemen <video> baru dipasang begitu intro selesai — selama
  // intro, browser tidak mengunduh/mendekode 2 video sekaligus.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = !active || !soundOn;
    if (active) void v.play().catch(() => {});
  }, [active, soundOn]);

  // Sama seperti video intro: kalau video macet (buffering) atau error,
  // coba putar / muat ulang (maks 2x). Sebelumnya play() yang gagal
  // ditelan diam-diam, jadi video + suara bisa diam selamanya.
  const onWaiting = () => {
    const v = ref.current;
    if (v && !v.ended && !failedRef.current) void v.play().catch(() => {});
  };
  const onPlaying = () => {
    reloadsRef.current = 0;
  };
  const onCanPlay = () => {
    const v = ref.current;
    if (v && v.paused && !v.ended && !failedRef.current) {
      void v.play().catch(() => {});
    }
  };
  const onError = () => {
    const v = ref.current;
    if (!v) return;
    if (reloadsRef.current < MAX_BG_RELOADS) {
      reloadsRef.current += 1;
      v.load();
      void v.play().catch(() => {});
    } else {
      failedRef.current = true;
      setFailed(true);
    }
  };

  function toggle() {
    const v = ref.current;
    if (!v) return;
    const next = !soundOn;
    if (!next) {
      // Mematikan suara selalu bisa langsung.
      v.muted = true;
      onSoundChange(false);
      return;
    }
    // Menyalakan suara: klaim nyala hanya kalau putar bersuara
    // beneran jalan, kalau gagal tetap bisu.
    v.muted = false;
    v.play()
      .then(() => onSoundChange(true))
      .catch(() => {
        v.muted = true;
        onSoundChange(false);
        void v.play().catch(() => {});
      });
  }

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {active &&
          (failed ? (
            <img src={BG_POSTER} alt="" className="h-full w-full object-cover" />
          ) : (
            <video
              ref={ref}
              src={BG_VIDEO}
              poster={BG_POSTER}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              onWaiting={onWaiting}
              onStalled={onWaiting}
              onPlaying={onPlaying}
              onCanPlay={onCanPlay}
              onError={onError}
              className="h-full w-full object-cover"
            />
          ))}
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

