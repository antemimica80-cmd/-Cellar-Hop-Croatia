// Cellar Hop mark: a solid cellar door with a drop of wine cut out of it.
// Colour comes from `currentColor`, so the parent sets it (gold on dark, wine on limestone).
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 60" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M10 56V28a22 22 0 0 1 44 0v28zM32 22c-2 4-10 13-10 20a10 10 0 0 0 20 0c0-7-8-16-10-20z"
      />
      <rect x="4" y="57.5" width="56" height="2" fill="currentColor" />
    </svg>
  );
}

export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const onDark = tone === "dark";
  return (
    <span className="inline-grid grid-cols-[auto_auto] items-center gap-x-3 leading-none">
      <LogoMark className={`row-span-2 h-7 w-[30px] sm:h-8 sm:w-[34px] ${onDark ? "text-gold" : "text-vino-light"}`} />
      <span className={`font-display text-[27px] font-medium italic sm:text-[30px] ${onDark ? "text-ink" : "text-limestone-ink"}`}>
        Cellar Hop
      </span>
      <span className={`mt-1 pl-[0.2em] font-body text-[9px] tracking-[0.5em] ${onDark ? "text-gold" : "text-brass"}`}>
        CROATIA
      </span>
    </span>
  );
}
