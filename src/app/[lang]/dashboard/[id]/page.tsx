import { Flash } from "@/components/flash";
import { Area, Check, Field, Section, Select, Submit, Text } from "@/components/form-fields";
import { requireSession, requireWinery } from "@/lib/dashboard";
import { setStatus, updateProfile } from "../actions";

const statusText: Record<string, string> = {
  draft: "Skica: gosti je još ne vide.",
  pending: "Čeka odobrenje administratora.",
  approved: "Objavljena: gosti je vide u katalogu.",
  suspended: "Skrivena s javne stranice.",
};

export default async function ProfilePage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const w = await requireWinery(s, id);
  const [{ data: priv }, { data: locations }, { data: places }, { data: chosen }] = await Promise.all([
    s.supabase.from("winery_private").select("*").eq("winery_id", id).maybeSingle(),
    s.supabase.from("locations").select("id, name_hr, level, parent_id").order("level").order("name_hr"),
    s.supabase.from("popular_places").select("id, name_hr").order("name_hr"),
    s.supabase.from("winery_popular_places").select("popular_place_id").eq("winery_id", id),
  ]);
  const chosenIds = new Set((chosen ?? []).map((c) => c.popular_place_id));
  const hidden = (
    <>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery_id" value={id} />
    </>
  );

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-panel p-4">
        <p className="flex-1">{statusText[w.status]}</p>
        {w.status === "draft" && (
          <form action={setStatus}>
            {hidden}
            <input type="hidden" name="status" value="pending" />
            <Submit>Pošalji na odobrenje</Submit>
          </form>
        )}
        {s.isAdmin && w.status !== "approved" && (
          <form action={setStatus}>
            {hidden}
            <input type="hidden" name="status" value="approved" />
            <Submit>Odobri i objavi</Submit>
          </form>
        )}
        {s.isAdmin && w.status === "approved" && (
          <form action={setStatus}>
            {hidden}
            <input type="hidden" name="status" value="suspended" />
            <button className="rounded-xl border border-line px-4 py-2">Sakrij s javne stranice</button>
          </form>
        )}
      </div>

      <form action={updateProfile} className="flex flex-col gap-6">
        {hidden}
        <Section title="Osnovno">
          <Field label="Naziv vinarije">
            <Text name="name" defaultValue={w.name} required />
          </Field>
          <Field label="Lokacija" hint="Regija, vinogorje ili mjesto. Gost po tome pretražuje katalog.">
            <Select name="location_id" defaultValue={w.location_id ?? ""}>
              <option value="">–</option>
              {(locations ?? []).map((l) => (
                <option key={l.id} value={l.id}>
                  {"— ".repeat(l.level - 1)}
                  {l.name_hr}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Godina osnutka">
            <Text name="founded_year" type="number" min={1800} max={2100} defaultValue={w.founded_year ?? ""} />
          </Field>
          <div className="flex flex-wrap gap-6">
            <Check name="wheelchair_access" label="Pristup za invalide" defaultChecked={w.wheelchair_access} />
            <Check name="free_parking" label="Besplatan parking" defaultChecked={w.free_parking} />
            <Check name="wine_shop" label="Prodaja vina" defaultChecked={w.wine_shop} />
          </div>
        </Section>

        <Section title="Priča o vinariji">
          <Field label="Hrvatski">
            <Area name="story_hr" defaultValue={w.story_hr ?? ""} />
          </Field>
          <Field label="Engleski" hint="Ovo vide strani gosti. Ako ga nemate, Cellar Hop ga prevodi za vas.">
            <Area name="story_en" defaultValue={w.story_en ?? ""} />
          </Field>
          <Field label="Njemački">
            <Area name="story_de" defaultValue={w.story_de ?? ""} />
          </Field>
        </Section>

        <Section title="Kako doći (javno)">
          <p className="text-sm text-muted">
            Općenite upute koje gost vidi prije rezervacije: selo, vrijeme vožnje iz Dubrovnika ili Splita, trajekt, taksi.
            Točnu adresu ovdje ne pišite, ona ide samo u vaučer.
          </p>
          <Field label="Engleski"><Area name="getting_there_en" defaultValue={w.getting_there_en ?? ""} /></Field>
          <Field label="Njemački"><Area name="getting_there_de" defaultValue={w.getting_there_de ?? ""} /></Field>
          <Field label="Hrvatski"><Area name="getting_there_hr" defaultValue={w.getting_there_hr ?? ""} /></Field>
        </Section>

        <Section title="Popularna mjesta u blizini">
          <p className="text-sm text-muted">Strani gosti traže po poznatim mjestima. Označite ona do kojih gosti lako dolaze.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(places ?? []).map((p) => (
              <Check key={p.id} name="popular_place_id" value={String(p.id)} label={p.name_hr} defaultChecked={chosenIds.has(p.id)} />
            ))}
          </div>
        </Section>

        <Section title="Položaj na karti">
          <p className="text-sm text-muted">
            Javno se prikazuje samo približan položaj. Koordinate kopirajte iz Google Maps (desni klik na mjesto).
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Približna širina (javno)"><Text name="approx_lat" inputMode="decimal" defaultValue={w.approx_lat ?? ""} /></Field>
            <Field label="Približna dužina (javno)"><Text name="approx_lng" inputMode="decimal" defaultValue={w.approx_lng ?? ""} /></Field>
            <Field label="Točna širina (samo u vaučeru)"><Text name="lat" inputMode="decimal" defaultValue={priv?.lat ?? ""} /></Field>
            <Field label="Točna dužina (samo u vaučeru)"><Text name="lng" inputMode="decimal" defaultValue={priv?.lng ?? ""} /></Field>
          </div>
        </Section>

        <Section title="Kontakt i adresa (gost ih vidi tek nakon plaćene rezervacije)">
          <Field label="Adresa"><Text name="address" defaultValue={priv?.address ?? ""} /></Field>
          <Field label="Upute za dolazak, engleski"><Area rows={3} name="directions_en" defaultValue={priv?.directions_en ?? ""} /></Field>
          <Field label="Upute za dolazak, njemački"><Area rows={3} name="directions_de" defaultValue={priv?.directions_de ?? ""} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telefon"><Text name="phone" type="tel" defaultValue={priv?.phone ?? ""} /></Field>
            <Field label="E-mail za rezervacije"><Text name="email" type="email" defaultValue={priv?.email ?? ""} /></Field>
            <Field label="OIB"><Text name="oib" inputMode="numeric" pattern="[0-9]{11}" defaultValue={priv?.oib ?? ""} /></Field>
            <Field label="U sustavu PDV-a">
              <Select name="in_vat_system" defaultValue={priv?.in_vat_system == null ? "" : priv.in_vat_system ? "1" : "0"}>
                <option value="">–</option>
                <option value="1">Da</option>
                <option value="0">Ne</option>
              </Select>
            </Field>
          </div>
        </Section>

        <div><Submit /></div>
      </form>
    </>
  );
}
