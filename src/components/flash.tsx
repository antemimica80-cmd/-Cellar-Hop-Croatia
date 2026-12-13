const messages: Record<string, string> = {
  saved: "Spremljeno.",
  created: "Vinarija je upisana.",
  deleted: "Obrisano.",
  invited: "Poziv je poslan na e-mail.",
  pending: "Poslano na odobrenje. Javit ćemo vam se.",
  approved: "Vinarija je odobrena i vidljiva gostima.",
  suspended: "Vinarija je skrivena s javne stranice.",
  draft: "Vinarija je vraćena u skicu.",
  accepted: "Potvrđeno. Mjesta su rezervirana, gost je obaviješten na svojoj stranici.",
  sent: "Odgovor je poslan gostu.",
};

/** Result banner after a dashboard form redirect (?msg= or ?error=). */
export async function Flash({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const msg = typeof sp.msg === "string" ? messages[sp.msg] : null;
  if (error) return <p role="alert" className="mb-6 rounded-xl bg-red-50 p-3 text-red-800">{error}</p>;
  if (msg) return <p role="status" className="mb-6 rounded-xl bg-emerald-50 p-3 text-emerald-800">{msg}</p>;
  return null;
}
