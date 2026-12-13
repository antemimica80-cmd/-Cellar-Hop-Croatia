import { Check, Choice, Field, Group, Section, Submit, Text } from "@/components/form-fields";
import {
  DURATIONS,
  GUIDE_LANGUAGES,
  INCLUDES,
  MAX_GUESTS,
  MIN_GUESTS,
  PRICES,
  TASTING_TYPES,
  WINE_COUNTS,
  type ExperienceSetup,
} from "@/lib/winery-options";
import { saveSimpleExperience } from "../../actions";

type Exp = {
  id: string;
  setup: ExperienceSetup | null;
  duration_minutes: number;
  price_cents: number;
  min_guests: number;
  max_guests: number;
  languages: string[];
  private_available: boolean;
  transfer_available: boolean;
  is_active: boolean;
};

const hours = (m: number) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);

/** A tasting set up with clicks only. Guest text in EN/DE is composed from the choices. */
export function SimpleExperienceForm({ lang, wineryId, exp }: { lang: string; wineryId: string; exp?: Exp }) {
  const setup = exp?.setup ?? { type: "classic", wines: 4, includes: ["cellar", "water"] };
  const price = exp ? exp.price_cents / 100 : 35;
  const priceIsChip = PRICES.includes(price);
  return (
    <form action={saveSimpleExperience} className="flex flex-col gap-6">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery_id" value={wineryId} />
      {exp && <input type="hidden" name="experience_id" value={exp.id} />}

      <Section title="Što nudite?" intro="Kliknite ono što najbolje opisuje degustaciju. Naziv za strane goste složit ćemo sami.">
        <Choice name="type" required defaultValue={setup.type} options={Object.entries(TASTING_TYPES).map(([value, t]) => ({ value, label: t.hr }))} />
        <Group title="Koliko vina kušaju?">
          <Choice name="wines" required defaultValue={setup.wines} options={WINE_COUNTS.map((n) => ({ value: n, label: `${n} vina` }))} />
        </Group>
        <Group title="Što je još uključeno?">
          <div className="flex flex-wrap gap-2">
            {Object.entries(INCLUDES).map(([k, t]) => (
              <Check key={k} name="includes" value={k} label={t.hr} defaultChecked={setup.includes.includes(k)} />
            ))}
          </div>
        </Group>
      </Section>

      <Section title="Trajanje i cijena">
        <Group title="Koliko traje?">
          <Choice name="duration_minutes" required defaultValue={exp?.duration_minutes ?? 90} options={DURATIONS.map((m) => ({ value: m, label: hours(m) }))} />
        </Group>
        <Group title="Cijena po osobi" hint="Gost ne plaća nikakvu dodatnu naknadu. Provizija Cellar Hopa odbija se od ovog iznosa.">
          <Choice name="price_eur" defaultValue={priceIsChip ? price : null} options={PRICES.map((p) => ({ value: p, label: `${p} €` }))} />
          <div className="max-w-48">
            <Field label="ili upišite iznos (€)">
              <Text name="price_other" type="number" min={5} max={1000} step={1} inputMode="numeric" defaultValue={priceIsChip ? "" : price} />
            </Field>
          </div>
        </Group>
      </Section>

      <Section title="Gosti">
        <Group title="Najmanje gostiju">
          <Choice name="min_guests" defaultValue={exp?.min_guests ?? 2} options={MIN_GUESTS.map((n) => ({ value: n, label: String(n) }))} />
        </Group>
        <Group title="Najviše gostiju u jednoj grupi">
          <Choice name="max_guests" required defaultValue={exp?.max_guests ?? 10} options={MAX_GUESTS.map((n) => ({ value: n, label: String(n) }))} />
        </Group>
        <Group title="Na kojim jezicima vodite degustaciju?">
          <div className="flex flex-wrap gap-2">
            {Object.entries(GUIDE_LANGUAGES).map(([k, label]) => (
              <Check key={k} name="languages" value={k} label={label} defaultChecked={(exp?.languages ?? ["hr", "en"]).includes(k)} />
            ))}
          </div>
        </Group>
        <Group title="Dodatno">
          <div className="flex flex-wrap gap-2">
            <Check name="private_available" label="Moguća privatna degustacija" defaultChecked={exp?.private_available} />
            <Check name="transfer_available" label="Možemo organizirati prijevoz" defaultChecked={exp?.transfer_available} />
            <Check name="is_active" label="Prikaži gostima" defaultChecked={exp?.is_active ?? true} />
          </div>
        </Group>
      </Section>

      <div className="sticky bottom-4 z-10 flex justify-end">
        <Submit>{exp ? "Spremi promjene" : "Dodaj degustaciju"}</Submit>
      </div>
    </form>
  );
}
