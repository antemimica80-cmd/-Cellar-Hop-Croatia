import { AddressAutocomplete } from "@/components/address-autocomplete";
import { Flash } from "@/components/flash";
import { Area, Check, Field, Group, Section, Submit, Text } from "@/components/form-fields";
import { requireSession, requireWinery } from "@/lib/dashboard";
import { saveWineryBasics } from "../../actions";

/** Step 1: only the basics, in Croatian. Everything for guests is composed from it. */
export default async function WineryBasicsPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/winery">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const w = await requireWinery(s, id);
  const [{ data: priv }, { data: places }, { data: chosen }] = await Promise.all([
    s.supabase.from("winery_private").select("address, lat, lng, phone, email").eq("winery_id", id).maybeSingle(),
    s.supabase.from("popular_places").select("id, name_hr").order("name_hr"),
    s.supabase.from("winery_popular_places").select("popular_place_id").eq("winery_id", id),
  ]);
  const chosenIds = new Set((chosen ?? []).map((c) => c.popular_place_id));

  return (
    <form action={saveWineryBasics} className="flex flex-col gap-6">
      <Flash searchParams={searchParams} />
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery_id" value={id} />

      <Section title="Vinarija" intro="Samo osnovno. Sve što gosti vide na engleskom i njemačkom složit ćemo iz ovoga.">
        <Field label="Naziv vinarije">
          <Text name="name" defaultValue={w.name} required />
        </Field>
        <AddressAutocomplete
          defaultAddress={priv?.address ?? ""}
          defaultPlace=""
          defaultLat={priv?.lat ?? null}
          defaultLng={priv?.lng ?? null}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Mobitel za rezervacije" hint="Gost ga dobiva tek uz plaćenu rezervaciju.">
            <Text name="phone" type="tel" autoComplete="tel" defaultValue={priv?.phone ?? ""} placeholder="+385 9…" />
          </Field>
          <Field label="E-mail za obavijesti o upitima">
            <Text name="email" type="email" autoComplete="email" defaultValue={priv?.email ?? ""} />
          </Field>
        </div>
      </Section>

      <Section title="Što gost može očekivati?">
        <Group title="Označite što vrijedi">
          <div className="flex flex-wrap gap-2">
            <Check name="free_parking" label="🅿️ Besplatan parking" defaultChecked={w.free_parking} />
            <Check name="wine_shop" label="🍾 Prodaja vina" defaultChecked={w.wine_shop} />
            <Check name="wheelchair_access" label="♿ Pristup za invalidska kolica" defaultChecked={w.wheelchair_access} />
          </div>
        </Group>
        <Group title="Odakle vam gosti lako dolaze?" hint="Ako ništa ne označite, sami ćemo odabrati mjesta u krugu od 60 km.">
          <div className="flex flex-wrap gap-2">
            {(places ?? []).map((p) => (
              <Check key={p.id} name="popular_place_id" value={String(p.id)} label={p.name_hr} defaultChecked={chosenIds.has(p.id)} />
            ))}
          </div>
        </Group>
      </Section>

      <Section title="Vaša priča (neobavezno)" intro="Dvije-tri rečenice na hrvatskom: tko ste, od kada, po čemu ste posebni.">
        <Area name="story_hr" rows={4} defaultValue={w.story_hr ?? ""} placeholder="npr. Obitelj Vicelić obrađuje vinograde na Pelješcu tri generacije…" />
        <div className="max-w-48">
          <Field label="Godina osnutka">
            <Text name="founded_year" type="number" inputMode="numeric" min={1800} max={2100} defaultValue={w.founded_year ?? ""} />
          </Field>
        </div>
      </Section>

      <div className="sticky bottom-4 z-10 flex justify-end">
        <Submit>Spremi i nastavi</Submit>
      </div>
    </form>
  );
}
