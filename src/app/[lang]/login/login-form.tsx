"use client";

import { useActionState } from "react";
import { sendLoginLink, type LoginState } from "./actions";

type Labels = { email: string; submit: string; sent: string; error: string; notConfigured: string };

export function LoginForm({ lang, labels }: { lang: string; labels: Labels }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendLoginLink, {
    status: "idle",
  });

  if (state.status === "sent") {
    return <p role="status" className="rounded-xl bg-panel p-4">{labels.sent}</p>;
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="lang" value={lang} />
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {labels.email}
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          className="rounded-xl border border-line bg-background px-3 py-2 text-base font-normal"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-xl bg-wine px-5 font-semibold text-white disabled:opacity-60"
      >
        {labels.submit}
      </button>
      {state.status === "error" && <p role="alert" className="text-sm text-red-700">{labels.error}</p>}
      {state.status === "not_configured" && (
        <p role="alert" className="text-sm text-muted">{labels.notConfigured}</p>
      )}
    </form>
  );
}
