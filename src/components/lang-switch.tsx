"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/catalog-types";

/** EN · HR: switches the language and keeps the guest on the same page. */
export function LangSwitch({ lang }: { lang: Lang }) {
  const pathname = usePathname() ?? `/${lang}`;
  const rest = pathname.replace(/^\/(en|hr)(?=\/|$)/, "");
  return (
    <span className="flex items-center rounded-full border border-line px-1 text-[13px] font-semibold" aria-label="Language">
      {(["en", "hr"] as const).map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}`}
          aria-current={l === lang ? "true" : undefined}
          className={`rounded-full px-2.5 py-1.5 ${l === lang ? "bg-foreground text-white" : "text-muted"}`}
        >
          {l.toUpperCase()}
        </Link>
      ))}
    </span>
  );
}
