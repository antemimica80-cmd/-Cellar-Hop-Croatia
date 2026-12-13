// Form building blocks for the Croatian winery dashboard: large touch targets,
// clickable chips instead of long text fields wherever possible.
import type { ReactNode } from "react";

const input =
  "mt-1.5 w-full rounded-2xl border border-line bg-white px-4 py-3 text-base font-normal shadow-sm outline-none transition focus:border-wine-light focus:ring-4 focus:ring-wine/10";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      {children}
      {hint && <span className="mt-1.5 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export const Text = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={input} />;
export const Area = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea rows={5} {...p} className={input} />
);
export const Select = (p: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={input} />;

const chip =
  "inline-flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-wine-light has-checked:border-wine has-checked:bg-wine has-checked:text-white has-focus-visible:ring-4 has-focus-visible:ring-wine/20";

/** A checkbox that looks like a tappable pill. */
export function Check({ name, label, defaultChecked, value }: { name: string; label: string; defaultChecked?: boolean; value?: string }) {
  return (
    <label className={chip}>
      <input type="checkbox" name={name} value={value ?? "1"} defaultChecked={defaultChecked} className="peer sr-only" />
      <span aria-hidden="true" className="hidden peer-checked:inline">✓</span>
      {label}
    </label>
  );
}

/** One choice out of several, as pills. */
export function Choice({
  name,
  options,
  defaultValue,
  required,
}: {
  name: string;
  options: { value: string | number; label: string }[];
  defaultValue?: string | number | null;
  required?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label key={o.value} className={chip}>
          <input
            type="radio"
            name={name}
            value={o.value}
            defaultChecked={String(defaultValue) === String(o.value)}
            required={required}
            className="sr-only"
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-sm font-semibold">{title}</legend>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </fieldset>
  );
}

export function Submit({ children = "Spremi" }: { children?: ReactNode }) {
  return (
    <button
      type="submit"
      className="min-h-12 rounded-2xl bg-wine px-6 font-semibold text-white shadow-md shadow-wine/20 transition hover:bg-wine-light active:scale-[0.98]"
    >
      {children}
    </button>
  );
}

export function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line/70 bg-white p-5 shadow-sm sm:p-7">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {intro && <p className="mt-1 text-sm text-muted">{intro}</p>}
      <div className="mt-5 flex flex-col gap-6">{children}</div>
    </section>
  );
}
