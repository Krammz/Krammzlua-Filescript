import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

// Animasi situs publik, dari tips Rakryan Coding (TikTok 2026-11-30):
// GSAP + ScrollTrigger buat animasi scroll (judul muncul per kata,
// kartu masuk satu per satu) + Lenis buat smooth scroll. Tips kreatornya:
// pilih salah satu antara GSAP atau Motion buat project kecil, terus
// tambah Lenis — jadi Motion (dulu Framer Motion) sengaja tidak dipakai.
gsap.registerPlugin(ScrollTrigger, SplitText);

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// Lenis smooth scroll, digabung ke ticker GSAP supaya ScrollTrigger
// selalu sinkron sama posisi scroll yang sebenarnya.
export function initSmoothScroll(): () => void {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

// Judul hero: "KrammzLua" naik per huruf, subjudul muncul per kata.
export function animateHero(title: HTMLElement, subtitle: HTMLElement): () => void {
  const titleSplit = new SplitText(title, {
    type: "chars",
    charsClass: "hero-char",
  });
  const subSplit = new SplitText(subtitle, {
    type: "words",
    wordsClass: "hero-word",
  });
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(
    titleSplit.chars,
    { y: 44, opacity: 0, rotateX: -50, duration: 0.7, stagger: 0.045 },
    0.05,
  ).from(subSplit.words, { y: 18, opacity: 0, duration: 0.5, stagger: 0.07 }, 0.35);
  return () => {
    tl.kill();
    titleSplit.revert();
    subSplit.revert();
  };
}

// Kartu file masuk satu per satu begitu discroll ke arahnya. State awal
// disetel lewat JS (bukan CSS) supaya kalau animasi gagal dimuat, kartu
// tetap kelihatan normal.
export function animateCards(): () => void {
  const cards = gsap.utils.toArray<HTMLElement>(".file-card");
  if (cards.length === 0) return () => {};
  gsap.set(cards, { opacity: 0, y: 28 });
  const triggers = ScrollTrigger.batch(cards, {
    start: "top 92%",
    onEnter: (els) =>
      gsap.to(els, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power3.out",
        overwrite: true,
      }),
  });
  ScrollTrigger.refresh();
  return () => {
    triggers.forEach((t) => t.kill());
    gsap.set(cards, { clearProps: "opacity,transform" });
  };
}
