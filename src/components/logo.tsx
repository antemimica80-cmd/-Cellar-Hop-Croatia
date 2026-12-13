// Cellar Hop mark by Ante (public/brand): a dry-stone wall flowing into a wine glass.
// Stone parts use `currentColor`; the wine keeps the brand red unless `wine` is given.
export function LogoMark({ className = "", wine = "#701D30" }: { className?: string; wine?: string }) {
  return (
    <svg viewBox="170 55 860 322" aria-hidden="true" className={className}>
      <g fill="currentColor">
        <path d="M178 354 Q330 330 492 344 Q610 355 738 345 Q850 336 1018 355 Q860 364 738 359 Q604 373 486 360 Q322 347 178 354Z" />
        <rect x="250" y="293" width="125" height="34" rx="15" />
        <rect x="389" y="293" width="132" height="34" rx="15" />
        <rect x="222" y="247" width="105" height="32" rx="14" />
        <rect x="342" y="247" width="154" height="32" rx="14" />
        <rect x="270" y="202" width="120" height="31" rx="14" />
        <rect x="405" y="202" width="102" height="31" rx="14" />
        <rect x="327" y="158" width="100" height="29" rx="13" />
        <rect x="440" y="158" width="75" height="29" rx="13" />
        <rect x="385" y="116" width="82" height="27" rx="12" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round">
        <path d="M682 66 C670 137 682 209 733 254 C748 268 761 277 761 296 L761 337 L727 344 L807 344 L773 337 L773 296 C773 277 786 268 801 254 C852 209 864 137 852 66" />
        <path d="M682 66 Q767 61 852 66" />
      </g>
      <path d="M689 191 Q767 218 845 191 Q835 233 793 266 Q767 285 741 266 Q699 233 689 191Z" fill={wine} />
    </svg>
  );
}

// Horizontal lockup for the header and footer: mark, then the wordmark set in Cormorant Garamond.
export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const onDark = tone === "dark";
  return (
    <span className={`inline-flex items-center gap-3 leading-none ${onDark ? "text-[#E9D1AA]" : "text-[#17110E]"}`}>
      <LogoMark className="h-10 w-auto sm:h-11" />
      <span className="flex flex-col">
        <span className="font-display text-[26px] font-medium sm:text-[29px]">Cellar Hop</span>
        <span className="mt-1.5 pl-[0.1em] font-body text-[9px] tracking-[0.55em]">CROATIA</span>
      </span>
    </span>
  );
}
