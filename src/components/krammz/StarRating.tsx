import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { getMyRating, saveMyRating } from "@/lib/ratings";

/**
 * Rating bintang 1-5 di kartu file. Pengunjung ketuk bintang buat menilai,
 * ketuk lagi buat ganti ratingnya. Rating tersimpan di HP masing-masing.
 */
export function StarRating({ fileId, fileName }: { fileId: string; fileName: string }) {
  const [myRating, setMyRating] = useState<number | null>(() => getMyRating(fileId));
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? myRating ?? 0;

  function rate(stars: number) {
    if (!saveMyRating(fileId, stars)) {
      toast.error("Gagal menyimpan rating.");
      return;
    }
    setMyRating(stars);
    toast.success(`Makasih! Rating kamu buat ${fileName}: ${stars}/5.`);
  }

  return (
    <div
      className="flex flex-col items-start gap-0.5"
      role="group"
      aria-label={`Rating ${fileName}`}
    >
      <div className="flex items-center gap-0.5" onMouseLeave={() => setHover(null)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => rate(n)}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(null)}
            aria-label={`Beri ${n} bintang`}
            aria-pressed={myRating === n}
            title={`${n} bintang`}
            className="rounded p-0.5 transition-transform hover:scale-125 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Star
              className={`h-5 w-5 ${
                n <= shown
                  ? "fill-primary text-primary"
                  : "fill-muted text-muted-foreground"
              }`}
            />
          </button>
        ))}
      </div>
      <span className="text-xs text-muted-foreground">
        {myRating ? `Rating kamu: ${myRating}/5` : "Ketuk bintang untuk menilai"}
      </span>
    </div>
  );
}
