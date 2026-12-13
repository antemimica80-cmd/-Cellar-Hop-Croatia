import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { LoginForm } from "./login-form";

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-display text-3xl font-semibold">{dict.auth.title}</h1>
      <p className="mb-6 mt-2 text-muted">{dict.auth.intro}</p>
      <LoginForm lang={lang} labels={dict.auth} />
    </main>
  );
}
