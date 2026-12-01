import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const DURATION_MS = 20_000;
const INTRO_VIDEO = "https://v1.pinimg.com/videos/iht/expMp4/ca/98/c6/ca98c6faa9eecdac699d0a2f696234e2_720w.mp4";
const INTRO_POSTER = "https://i.pinimg.com/originals/f3/aa/11/f3aa111e0eb55c0133f109d3b7ef4f04.jpg";
// Berapa kali video boleh dimuat ulang setelah error sebelum menyerah
// dan ganti ke poster statis (supaya layar tidak hitam).
const MAX_RELOADS = 2;

export function Intro({
  onDone,
  soundOn,
  onSoundChange,
}: {
  onDone: () => void;
  soundOn: boolean;
  onSoundChange: (on: boolean) => void;
}) {
  const [pct, setPct] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const reloadsRef = useRef(0);
  const failedRef = useRef(false);

  // Putar video; state lagu cuma jadi true kalau putar bersuara
  // beneran jalan. Sebelumnya onSoundChange(true) dipanggil sebelum
  // play() selesai, jadi UI bilang lagu nyala padahal videonya diam
  // (sound stuck). Kalau putar bersuara ditolak browser, putar bisu.
  const tryPlay = (wantSound: boolean) => {
    const v = videoRef.current;
    if (!v || failedRef.current) return;
    v.muted = !wantSound;
    v.play()
      .then(() => {
        if (wantSound) onSoundChange(true);
      })
      .catch(() => {
        if (!wantSound) return;
        v.muted = true;
        onSoundChange(false);
        void v.play().catch(() => {});
      });
  };

  // Lagu auto nyala di tampilan loading: coba putar bersuara dari awal.
  // Browser bolehin kalau situs ini udah pernah diputar bersuara / ada
  // interaksi; kalau ditolak, video tetap jalan dalam keadaan bisu dan
  // suara nyala begitu layar disentuh. Tidak ada tombol on/off di sini,
  // tombolnya baru muncul di tampilan kedua.
  useEffect(() => {
    tryPlay(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Video kadang macet di tengah jalan (CDN Pinterest lambat /
  // jaringan HP putus nyambung). Sebelumnya tidak ada yang menangani
  // ini: video diam, suara ikut diam, sementara bar persen tetap jalan
  // karena pakai jam dinding — kelihatan "stuck". Sekarang: begitu
  // browser bilang lagi buffering, coba putar ulang; begitu bisa
  // diputar, putar kalau masih diam; kalau error, muat ulang videonya
  // (maks 2x), kalau tetap gagal pakai poster statis.
  const onWaiting = () => {
    setBuffering(true);
    const v = videoRef.current;
    if (v && !v.ended && !failedRef.current) void v.play().catch(() => {});
  };
  const onPlaying = () => {
    setBuffering(false);
    reloadsRef.current = 0;
  };
  const onCanPlay = () => {
    const v = videoRef.current;
    if (v && v.paused && !v.ended && !failedRef.current) {
      void v.play().catch(() => {});
    }
  };
  const onError = () => {
    const v = videoRef.current;
    if (!v) return;
    if (reloadsRef.current < MAX_RELOADS) {
      reloadsRef.current += 1;
      setBuffering(true);
      v.load();
      void v.play().catch(() => {});
    } else {
      failedRef.current = true;
      setVideoFailed(true);
      setBuffering(false);
    }
  };

  const unmuteOnTouch = () => {
    if (soundOn) return;
    tryPlay(true);
  };

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(100, Math.floor(((now - start) / DURATION_MS) * 100));
      setPct(p);
      if (now - start >= DURATION_MS) onDone();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-background" onPointerDown={unmuteOnTouch}>
      {videoFailed ? (
        <div
          aria-hidden
          className="absolute inset-0 bg-cover bg-center opacity-80"
          style={{ backgroundImage: `url(${INTRO_POSTER})` }}
        />
      ) : (
        <video
          ref={videoRef}
          src={INTRO_VIDEO}
          poster={INTRO_POSTER}
          preload="auto"
          loop
          playsInline
          onWaiting={onWaiting}
          onStalled={onWaiting}
          onPlaying={onPlaying}
          onCanPlay={onCanPlay}
          onError={onError}
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent" />
      <Button variant="outline" onClick={onDone} className="absolute right-4 top-4 border-primary/60 bg-background/60 text-primary backdrop-blur">
        Lewati intro
      </Button>
      <div className="relative z-10 w-full max-w-md px-6 pb-16 text-center">
        <p className="font-display text-4xl tracking-widest text-gold">KrammzLua</p>
        <p className="mt-2 font-mono text-5xl font-bold text-foreground" aria-live="polite">{pct}%</p>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-gold-gradient transition-[width] duration-100" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {buffering ? "Video lagi buffering…" : "Memuat file publik…"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {soundOn ? "♪ Lagu nyala otomatis" : "Ketuk layar untuk nyalakan lagu"}
        </p>
      </div>
    </div>
  );
}
