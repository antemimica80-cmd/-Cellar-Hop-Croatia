// Prepares a throwaway checkout for the static GitHub Pages preview.
// Runs only in CI (see .github/workflows/pages.yml): it deletes server-only code,
// which static export cannot build. Never run it in your working copy.
import { rmSync, writeFileSync } from "node:fs";

if (!process.env.CI) {
  console.error("prepare-pages: refusing to run outside CI, it deletes source files.");
  process.exit(1);
}

for (const path of ["src/proxy.ts", "src/app/auth", "src/app/[lang]/dashboard"]) {
  rmSync(path, { recursive: true, force: true });
}

// The login form shows "not configured" instead of calling a Server Action.
writeFileSync(
  "src/app/[lang]/login/actions.ts",
  `export type LoginState = { status: "idle" | "sent" | "error" | "not_configured" };

export async function sendLoginLink(_prev: LoginState, _formData: FormData): Promise<LoginState> {
  return { status: "not_configured" };
}
`,
);
