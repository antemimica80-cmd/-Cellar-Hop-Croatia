import { notFound } from "next/navigation";
import { Flash } from "@/components/flash";
import { Field, Section, Submit, Text } from "@/components/form-fields";
import { requireSession, requireWinery } from "@/lib/dashboard";
import { createAdminClient } from "@/lib/supabase/admin";
import { inviteMember, removeMember, setCommission } from "../../actions";

export default async function AccessPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/access">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  if (!s.isAdmin) notFound();
  const w = await requireWinery(s, id);
  const { data: members } = await s.supabase.from("winery_members").select("user_id").eq("winery_id", id);

  let emails: Record<string, string> = {};
  if (process.env.SUPABASE_SECRET_KEY && members?.length) {
    const admin = createAdminClient();
    const users = await Promise.all(members.map((m) => admin.auth.admin.getUserById(m.user_id)));
    emails = Object.fromEntries(users.map((u, i) => [members[i].user_id, u.data.user?.email ?? "?"]));
  }
  const hidden = (
    <>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery_id" value={id} />
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      <Flash searchParams={searchParams} />
      <Section title="Tko može uređivati ovu vinariju">
        <ul className="divide-y divide-line">
          {(members ?? []).map((m) => (
            <li key={m.user_id} className="flex items-center justify-between py-2">
              <span>{emails[m.user_id] ?? m.user_id}</span>
              <form action={removeMember}>
                {hidden}
                <input type="hidden" name="user_id" value={m.user_id} />
                <button className="text-sm text-red-700 hover:underline">Ukloni</button>
              </form>
            </li>
          ))}
          {!members?.length && <li className="py-2 text-muted">Nitko još nije povezan.</li>}
        </ul>
        <form action={inviteMember} className="flex flex-wrap items-end gap-3">
          {hidden}
          <div className="min-w-64 flex-1">
            <Field label="Pozovi vinara e-mailom" hint="Dobit će link za prijavu. Postojeći korisnik se samo poveže.">
              <Text name="email" type="email" required />
            </Field>
          </div>
          <Submit>Pošalji poziv</Submit>
        </form>
        {!process.env.SUPABASE_SECRET_KEY && (
          <p className="text-sm text-red-700">Za pozivanje treba SUPABASE_SECRET_KEY u postavkama Vercela.</p>
        )}
      </Section>

      <Section title="Provizija">
        <form action={setCommission} className="flex flex-wrap items-end gap-3">
          {hidden}
          <Field label="Postotak (12–15 %)">
            <Text name="commission_pct" type="number" min={12} max={15} step="0.5" defaultValue={w.commission_bps / 100} />
          </Field>
          <Submit />
        </form>
      </Section>
    </div>
  );
}
