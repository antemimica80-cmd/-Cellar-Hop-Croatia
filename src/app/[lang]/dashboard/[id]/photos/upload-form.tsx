"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { registerPhotos } from "../../actions";

const TAGS = [
  ["tasting", "degustacija"],
  ["winemaker", "vinar"],
  ["winery", "vinarija"],
  ["vineyard", "vinograd"],
  ["cellar", "podrum"],
];
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 10 * 1024 * 1024;

export function UploadForm({ wineryId }: { wineryId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    const tags = form.getAll("tags").map(String);
    const bad = files.find((f) => !TYPES[f.type] || f.size > MAX_BYTES);
    if (!files.length) return setStatus("Odaberite barem jednu fotografiju.");
    if (bad) return setStatus(`${bad.name}: dopušteni su JPG, PNG i WebP do 10 MB.`);

    setBusy(true);
    const supabase = createClient();
    const paths: string[] = [];
    for (const [i, file] of files.entries()) {
      setStatus(`Učitavam ${i + 1} od ${files.length}…`);
      const path = `${wineryId}/${crypto.randomUUID()}.${TYPES[file.type]}`;
      const { error } = await supabase.storage.from("winery-photos").upload(path, file, { contentType: file.type });
      if (error) {
        setBusy(false);
        return setStatus(`${file.name}: ${error.message}`);
      }
      paths.push(path);
    }
    const res = await registerPhotos(wineryId, paths, tags);
    setBusy(false);
    setStatus(res.error ?? "Učitano.");
    if (!res.error) {
      e.currentTarget?.reset();
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4 rounded-2xl border border-line p-5">
      <h2 className="font-display text-xl font-semibold">Dodaj fotografije</h2>
      <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple required className="text-sm" />
      <p className="text-sm text-muted">JPG, PNG ili WebP, do 10 MB po fotografiji. Najbolje vodoravne, barem 1600 px široke.</p>
      <div className="flex flex-wrap gap-4">
        {TAGS.map(([v, l]) => (
          <label key={v} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="tags" value={v} className="size-5" />
            {l}
          </label>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-wine px-5 font-semibold text-white disabled:opacity-60">
          Učitaj
        </button>
        {status && <span role="status" className="text-sm">{status}</span>}
      </div>
    </form>
  );
}
