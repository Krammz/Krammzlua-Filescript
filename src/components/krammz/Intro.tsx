import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const DURATION_MS = 20_000;
const INTRO_VIDEO = "https://v1.pinimg.com/videos/iht/expMp4/ca/98/c6/ca98c6faa9eecdac699d0a2f696234e2_720w.mp4";
const INTRO_POSTER = "https://i.pinimg.com/originals/f3/aa/11/f3aa111e0eb55c0133f109d3b7ef4f04.jpg";

export function Intro({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    const next = !soundOn;
    v.muted = !next;
    if (next) void v.play();
    setSoundOn(next);
  };

  // Coba nyalain suara dari awal. Browser bolehin kalau situs ini udah
  // pernah diputar bersuara / ada interaksi; kalau ditolak, video tetap
  // jalan dalam keadaan bisu dan suara nyala begitu layar disentuh.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.play()
      .then(() => setSoundOn(true))
      .catch(() => {
        v.muted = true;
        setSoundOn(false);
        void v.play();
      });
  }, []);

  const unmuteOnTouch = () => {
    const v = videoRef.current;
    if (!v || soundOn) return;
    v.muted = false;
    void v.play();
    setSoundOn(true);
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
      <video ref={videoRef} src={INTRO_VIDEO} poster={INTRO_POSTER} loop playsInline className="absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent" />
      <Button variant="outline" onClick={toggleSound} className="absolute left-4 top-4 border-primary/60 bg-background/60 text-primary backdrop-blur">
        {soundOn ? "Suara: Nyala" : "Suara: Mati"}
      </Button>
      <Button variant="outline" onClick={onDone} className="absolute right-4 top-4 border-primary/60 bg-background/60 text-primary backdrop-blur">
        Lewati intro
      </Button>
      <div className="relative z-10 w-full max-w-md px-6 pb-16 text-center">
        <p className="font-display text-4xl tracking-widest text-gold">KrammzLua</p>
        <p className="mt-2 font-mono text-5xl font-bold text-foreground" aria-live="polite">{pct}%</p>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-gold-gradient transition-[width] duration-100" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">Memuat file publik…</p>
      </div>
    </div>
  );
}
