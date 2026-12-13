// Illustrated Dalmatian scene (sunset sky, sea, terraced vineyards with dry-stone walls,
// a stone konoba). Used until real winery photography is uploaded; photos always win.

const palettes = [
  { sky: ["#f3c58a", "#e88f5a", "#b8553a"], sea: "#2f6f80", far: "#8f7a87", hill: "#7c8a4a", near: "#5b6a35", stone: "#e9dcc6" },
  { sky: ["#f6dcae", "#eaa86c", "#c86d47"], sea: "#3b7f8c", far: "#9a8a8f", hill: "#8a9452", near: "#64703a", stone: "#efe3cf" },
  { sky: ["#f1b98a", "#d9765a", "#8e3f45"], sea: "#25596b", far: "#7d6878", hill: "#6f7d42", near: "#4f5c2f", stone: "#e3d3ba" },
];

export function Landscape({ variant = 0, className = "", withHouse = true }: { variant?: number; className?: string; withHouse?: boolean }) {
  const p = palettes[variant % palettes.length];
  const id = `ls${variant % palettes.length}`;
  return (
    <svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[2]} />
          <stop offset="0.55" stopColor={p.sky[1]} />
          <stop offset="1" stopColor={p.sky[0]} />
        </linearGradient>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} stopOpacity="0.7" />
          <stop offset="0.25" stopColor={p.sea} />
          <stop offset="1" stopColor={p.sea} />
        </linearGradient>
      </defs>
      <rect width="800" height="400" fill={`url(#${id}-sky)`} />
      <circle cx="560" cy="205" r="42" fill="#fbe3b0" opacity="0.95" />
      {/* distant islands */}
      <path d="M0 215 Q120 170 250 205 T520 200 Q640 180 800 210 V240 H0 Z" fill={p.far} opacity="0.75" />
      <rect y="222" width="800" height="178" fill={`url(#${id}-sea)`} />
      <path d="M470 236 H650 M500 248 H620 M530 260 H600" stroke="#fbe3b0" strokeOpacity="0.5" strokeWidth="2" />
      {/* terraced hill */}
      <path d="M0 250 Q160 215 330 262 Q420 290 520 330 L800 400 H0 Z" fill={p.hill} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M0 ${270 + i * 22} Q160 ${238 + i * 24} ${330 - i * 10} ${284 + i * 22} Q400 ${300 + i * 20} ${470 - i * 15} ${330 + i * 14}`}
          stroke={p.stone}
          strokeOpacity="0.8"
          strokeWidth="3"
          strokeDasharray="7 3"
          fill="none"
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={`v${i}`}
          d={`M0 ${262 + i * 22} Q160 ${230 + i * 24} ${320 - i * 10} ${276 + i * 22}`}
          stroke={p.near}
          strokeWidth="5"
          strokeDasharray="2 9"
          strokeLinecap="round"
          fill="none"
        />
      ))}
      {withHouse && (
        <g transform="translate(250 214)">
          <rect x="0" y="16" width="62" height="38" fill={p.stone} />
          <path d="M-6 18 L31 0 L68 18 Z" fill="#a4553a" />
          <rect x="24" y="32" width="14" height="22" rx="7" fill="#4a3426" />
          <rect x="8" y="26" width="9" height="9" fill="#4a3426" />
          <rect x="46" y="26" width="9" height="9" fill="#4a3426" />
          <path d="M80 54 V10 M74 22 Q80 6 86 22" stroke="#3f4a24" strokeWidth="4" fill="#3f4a24" />
        </g>
      )}
      <path d="M0 340 Q200 320 420 372 L520 400 H0 Z" fill={p.near} />
    </svg>
  );
}
