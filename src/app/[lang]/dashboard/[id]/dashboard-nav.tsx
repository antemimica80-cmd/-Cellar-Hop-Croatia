"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Scrollable pill tabs; the current one is highlighted. */
export function DashboardNav({ tabs }: { tabs: [string, string][] }) {
  const path = usePathname();
  const current = tabs.reduce<string | null>(
    (best, [href]) => ((path === href || path.startsWith(`${href}/`)) && href.length > (best?.length ?? 0) ? href : best),
    null,
  );
  return (
    <nav className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
      {tabs.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={href === current ? "page" : undefined}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
            href === current ? "bg-foreground text-background shadow" : "bg-white/70 text-foreground ring-1 ring-line hover:ring-wine-light"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
