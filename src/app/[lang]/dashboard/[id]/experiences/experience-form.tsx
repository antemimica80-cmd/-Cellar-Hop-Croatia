import { Area, Check, Field, Section, Select, Submit, Text } from "@/components/form-fields";
import { saveExperience } from "../../actions";

/* eslint-disable @typescript-eslint/no-explicit-any -- untyped Supabase rows */

const LANGS = [
  ["en", "engleski"],
  ["de", "njemački"],
  ["hr", "hrvatski"],
  ["it", "talijanski"],
  ["fr", "francuski"],
];

export function ExperienceForm({
  lang,
  wineryId,
  exp,
  wines,
  selectedWineIds = [],
}: {
  lang: string;
  wineryId: string;
  exp?: any;
  wines: { id: string; name: string; vintage: number | null }[];
  selectedWineIds?: string[];
}) {
  const v = (k: string, d: string | number = "") => (exp?.[k] ?? d) as string | number;
  return (
    <form action={saveExperience} className="flex flex-col gap-6">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery_id" value={wineryId} />
      {exp && <input type="hidden" name="experience_id" value={exp.id} />}

      <Section title="Naziv i opis">
        <Field label="Naziv, engleski (obavezno)"><Text name="title_en" required defaultValue={v("title_en")} /></Field>
        <Field label="Naziv, njemački"><Text name="title_de" defaultValue={v("title_de")} /></Field>
        <Field label="Naziv, hrvatski"><Text name="title_hr" defaultValue={v("title_hr")} /></Field>
        <Field label="Opis, engleski"><Area name="description_en" defaultValue={v("description_en")} /></Field>
        <Field label="Opis, njemački"><Area name="description_de" defaultValue={v("description_de")} /></Field>
      </Section>

      <Section title="Cijena i kapacitet">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cijena po osobi (€)" hint="Ista cijena kao kad gost rezervira izravno. Gost ne plaća naknadu.">
            <Text name="price_eur" type="number" min={1} step="0.5" required defaultValue={exp ? exp.price_cents / 100 : ""} />
          </Field>
          <Field label="Trajanje (minute)"><Text name="duration_minutes" type="number" min={15} step={5} required defaultValue={v("duration_minutes", 90)} /></Field>
          <Field label="Najmanje gostiju"><Text name="min_guests" type="number" min={1} defaultValue={v("min_guests", 2)} /></Field>
          <Field label="Najviše gostiju"><Text name="max_guests" type="number" min={1} required defaultValue={v("max_guests", 10)} /></Field>
        </div>
        <Check name="food_included" label="Uključena hrana" defaultChecked={exp?.food_included} />
      </Section>

      <Section title="Što je uključeno">
        <p className="text-sm text-muted">
          Američki gosti prije rezervacije žele točno znati što dobivaju. Jedna stavka po retku, npr. &quot;5 vina iz vlastitih vinograda&quot;.
        </p>
        <Field label="Uključeno, engleski"><Area name="includes_en" defaultValue={v("includes_en")} /></Field>
        <Field label="Uključeno, njemački"><Area name="includes_de" defaultValue={v("includes_de")} /></Field>
        <Field label="Uključeno, hrvatski"><Area name="includes_hr" defaultValue={v("includes_hr")} /></Field>
        <Check name="private_available" label="Moguća privatna degustacija samo za jednu grupu" defaultChecked={exp?.private_available} />
        <Check name="transfer_available" label="Možemo organizirati prijevoz" defaultChecked={exp?.transfer_available} />
        <Field label="Prijevoz, engleski" hint="Odakle i po kojoj cijeni, npr. &quot;Pickup from Hvar Town harbor, €15 per person&quot;.">
          <Text name="transfer_note_en" defaultValue={v("transfer_note_en")} />
        </Field>
        <Field label="Prijevoz, njemački"><Text name="transfer_note_de" defaultValue={v("transfer_note_de")} /></Field>
        <Field label="Prijevoz, hrvatski"><Text name="transfer_note_hr" defaultValue={v("transfer_note_hr")} /></Field>
      </Section>

      <Section title="Način rezervacije">
        <Field label="Kako gost rezervira">
          <Select name="booking_mode" defaultValue={v("booking_mode", "request")}>
            <option value="instant">Trenutno: gost odmah plaća slobodan termin</option>
            <option value="request">Na upit: vi potvrđujete svaki upit</option>
            <option value="hybrid">Hibridno: trenutno samo ako je termin dovoljno unaprijed</option>
          </Select>
        </Field>
        <Field label="Najkraće vrijeme prije termina (sati)" hint="Gosti s kruzera često rezerviraju dan prije. 12 sati je dobar početak.">
          <Text name="min_notice_hours" type="number" min={0} max={168} defaultValue={v("min_notice_hours", 12)} />
        </Field>
        <Field label="Hibridno: trenutna rezervacija od koliko dana unaprijed">
          <Text name="instant_after_days" type="number" min={0} max={60} defaultValue={v("instant_after_days", 2)} />
        </Field>
      </Section>

      <Section title="Jezici i vina">
        <div className="flex flex-wrap gap-4">
          {LANGS.map(([code, label]) => (
            <Check key={code} name="languages" value={code} label={label} defaultChecked={(exp?.languages ?? ["en"]).includes(code)} />
          ))}
        </div>
        {wines.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {wines.map((w) => (
              <Check key={w.id} name="wine_id" value={w.id} label={[w.name, w.vintage].filter(Boolean).join(" ")} defaultChecked={selectedWineIds.includes(w.id)} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Vina dodajte na kartici Vina, pa ih ovdje označite.</p>
        )}
      </Section>

      <Check name="is_active" label="Aktivna: gosti je vide (kad je vinarija objavljena)" defaultChecked={exp?.is_active ?? true} />
      <div><Submit /></div>
    </form>
  );
}
