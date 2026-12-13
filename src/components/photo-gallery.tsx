"use client";

import { useRef, useState } from "react";
import type { Photo } from "@/lib/catalog-types";

/**
 * Swipeable photo strip with a "1 / 8" counter and dots, like a phone gallery.
 * Uses native scroll snapping, so it works with touch, trackpad and keyboard.
 */
export function PhotoGallery({ photos, className = "" }: { photos: Photo[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const go = (i: number) => {
    const el = ref.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className={`relative ${className}`}>
      <div
        ref={ref}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        tabIndex={0}
        aria-roledescription="carousel"
      >
        {photos.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
          <img
            key={p.url}
            src={p.url}
            alt={p.alt}
            loading={i === 0 ? "eager" : "lazy"}
            fetchPriority={i === 0 ? "high" : undefined}
            className="h-full w-full shrink-0 snap-center object-cover"
          />
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <span className="absolute right-4 bottom-4 bg-cellar/80 px-3 py-1.5 text-[12px] tracking-[0.12em] text-ink">
            {index + 1} / {photos.length}
          </span>
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2">
            {photos.map((p, i) => (
              <button
                key={p.url}
                type="button"
                onClick={() => go(i)}
                aria-label={`${i + 1} / ${photos.length}`}
                className={`h-1.5 transition-all ${i === index ? "w-6 bg-gold-light" : "w-1.5 bg-ink/60"}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(Math.max(0, index - 1))}
            aria-label="Previous photo"
            className="absolute top-1/2 left-4 hidden size-11 -translate-y-1/2 items-center justify-center border border-gold-line bg-cellar/70 text-ink md:flex"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(Math.min(photos.length - 1, index + 1))}
            aria-label="Next photo"
            className="absolute top-1/2 right-4 hidden size-11 -translate-y-1/2 items-center justify-center border border-gold-line bg-cellar/70 text-ink md:flex"
          >
            ›
          </button>
        </>
      )}
    </div>
  );
}
