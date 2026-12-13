// Small form building blocks for the Croatian winery dashboard.
import type { ReactNode } from "react";

const input = "mt-1 w-full rounded-xl border border-line bg-background px-3 py-2 text-base font-normal";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export const Text = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={input} />;
export const Area = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea rows={5} {...p} className={input} />
);
export const Select = (p: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={input} />;

export function Check({ name, label, defaultChecked, value }: { name: string; label: string; defaultChecked?: boolean; value?: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} value={value ?? "1"} defaultChecked={defaultChecked} className="size-5" />
      {label}
    </label>
  );
}

export function Submit({ children = "Spremi" }: { children?: ReactNode }) {
  return (
    <button type="submit" className="min-h-11 rounded-xl bg-wine px-5 font-semibold text-white">
      {children}
    </button>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-5">
      <h2 className="mb-4 font-display text-xl font-semibold">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
