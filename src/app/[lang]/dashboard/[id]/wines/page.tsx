import { Flash } from "@/components/flash";
import { Area, Check, Field, Section, Select, Submit, Text } from "@/components/form-fields";
import { requireSession } from "@/lib/dashboard";
import { deleteWine, saveWine } from "../../actions";

const COLORS = [
  ["white", "bijelo"],
  ["rose", "rosé"],
  ["red", "crno"],
  ["orange", "narančasto"],
  ["sparkling", "pjenušac"],
  ["dessert", "desertno"],
];

export default async function WinesPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/wines">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const [{ data: wines }, { data: grapes }] = await Promise.all([
    s.supabase.from("wines").select("id, name, vintage, color, wine_grapes ( grape_varieties ( name ) )").eq("winery_id", id).order("name"),
    s.supabase.from("grape_varieties").select("id, name, color").order("name"),
  ]);
  return (
    <>
      <Flash searchParams={searchParams} />
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {(wines ?? []).map((w) => (
          <li key={w.id} className="flex items-center justify-between gap-4 p-4">
            <span>
              <span className="font-semibold">{[w.name, w.vintage].filter(Boolean).join(" ")}</span>
              <span className="text-sm text-muted">
                {" "}
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- nested Supabase rows */}
                {(w.wine_grapes as any[]).map((g) => g.grape_varieties?.name).filter(Boolean).join(", ")}
              </span>
            </span>
            <form action={deleteWine}>
              <input type="hidden" name="lang" value={lang} />
              <input type="hidden" name="winery_id" value={id} />
              <input type="hidden" name="wine_id" value={w.id} />
              <button className="text-sm text-red-700 hover:underline">Obriši</button>
            </form>
          </li>
        ))}
        {!wines?.length && <li className="p-4 text-muted">Još nema vina.</li>}
      </ul>

      <form action={saveWine} className="mt-8">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="winery_id" value={id} />
        <Section title="Novo vino">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Naziv"><Text name="name" required placeholder="npr. Dingač" /></Field>
            <Field label="Berba"><Text name="vintage" type="number" min={1950} max={2100} /></Field>
            <Field label="Vrsta">
              <Select name="color" defaultValue="red">
                {COLORS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </Field>
          </div>
          <p className="text-sm font-semibold">Sorte</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(grapes ?? []).map((g) => (
              <Check key={g.id} name="grape_id" value={String(g.id)} label={g.name} />
            ))}
          </div>
          <Field label="Priznanja"><Text name="awards" /></Field>
          <Field label="Kratki opis, engleski"><Area rows={3} name="description_en" /></Field>
          <Field label="Kratki opis, njemački"><Area rows={3} name="description_de" /></Field>
          <div><Submit>Dodaj vino</Submit></div>
        </Section>
      </form>
    </>
  );
}
