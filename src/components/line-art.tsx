// Gold line drawings used where a winery or grape has no photo yet.
// Drawn on a wine-red glow so they read as intentional artwork, not empty boxes.
export type ArtKind = "cellar" | "glass" | "bottle" | "vines" | "stone";

const arts: Record<ArtKind, React.ReactNode> = {
  cellar: (
    <>
      <path d="M40 300V150Q200 -10 360 150V300" />
      <path d="M70 300V160Q200 20 330 160V300" opacity=".5" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${105 + i * 70} 205)`}>
          <ellipse cx="25" cy="30" rx="27" ry="36" />
          <ellipse cx="25" cy="30" rx="10" ry="14" />
          <path d="M-1 12h52M-1 48h52" opacity=".6" />
        </g>
      ))}
      <path d="M60 300h280" opacity=".6" />
    </>
  ),
  glass: (
    <>
      <circle cx="200" cy="215" r="70" opacity=".35" />
      <path d="M0 215h400" opacity=".5" />
      <path d="M0 235h400M30 255h340" opacity=".25" />
      <path d="M170 60h60q6 70-30 92q-36-22-30-92z" />
      <path d="M174 95q26 8 52 0" opacity=".7" />
      <path d="M200 152v70M175 222h50" />
    </>
  ),
  bottle: (
    <>
      <path d="M188 20h24v60q26 18 26 50v150q0 8-8 8h-60q-8 0-8-8V130q0-32 26-50z" />
      <path d="M188 34h24" opacity=".6" />
      <rect x="170" y="160" width="60" height="70" opacity=".7" />
      <path d="M180 182h40M186 196h28" opacity=".5" />
    </>
  ),
  vines: (
    <>
      <path d="M0 70q100-30 200-10t200-20" opacity=".4" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M0 ${110 + i * 26}q120 ${-30 + i * 3} 220 ${-8 + i}t180 -14`} opacity={0.7 - i * 0.06} strokeDasharray="2 7" />
      ))}
      <circle cx="320" cy="60" r="22" opacity=".6" />
    </>
  ),
  stone: (
    <>
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 6 }, (_, c) => {
          const x = c * 70 + (r % 2 ? -35 : 0);
          const y = 50 + r * 38;
          return <path key={`${r}-${c}`} d={`M${x + 4} ${y + 30}q2-26 14-28q20-4 40 2q8 10 4 26q-30 4-58 0z`} opacity={0.3 + ((r * c) % 5) / 10} />;
        }),
      )}
    </>
  ),
};

export function LineArt({ kind, className = "" }: { kind: ArtKind; className?: string }) {
  return (
    <div
      className={`grid place-items-center bg-[radial-gradient(110%_90%_at_50%_100%,#4a1621_0,#1c0e12_65%)] text-gold ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 400 300" fill="none" stroke="currentColor" strokeWidth="1.2" className="h-[70%] w-[70%]">
        {arts[kind]}
      </svg>
    </div>
  );
}
