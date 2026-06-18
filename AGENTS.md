# AGENTS.md

## Project purpose
Obsidian plugin (TypeScript + esbuild) that shells out to the
[`text-theme-analyzer`](https://github.com/taoofstefan/text-theme-analyzer)
(`tta`) Python CLI and renders the self-contained HTML dashboard in an
Obsidian `ItemView` via `<iframe srcdoc>`. It is a front-end over a CLI binary,
not a module of the analyzer — the two repos are deliberately separate (the
analyzer is Python, this is TS/esbuild, and they track different release
cadences).

## Commands
- Install deps: `npm install`
- Build (prod): `npm run build` → `dist/main.js`
- Type-check: `npm run typecheck` (`tsc --noEmit`)
- Dev (live rebuild into a vault): `npm run dev` (requires `TTA_DEV_VAULT` env
  var or a gitignored `.dev-vault.local` containing the vault path)

## Hard rules
- **Never commit a vault path.** The user's real Obsidian vault path is
  sensitive. It lives only in the vault's plugin `data.json` (inside the vault)
  and, for dev builds, a gitignored `.dev-vault.local` / `TTA_DEV_VAULT` env var.
  Do **not** put the literal path in `.gitignore` (that would commit it via
  `.gitignore`); keep it in gitignored *files* instead.
- **Spawn with argument arrays, `shell: false`.** Never shell-string together
  a command with user-controlled paths — pass args as an array to `child_process.spawn`.
  This is the RCE-surface path; argument arrays remove the quoting/injection risk.
- **Keep `src/main.ts` minimal** (lifecycle + wiring only); split logic into
  `src/` modules, matching the official sample-plugin convention.
- **`manifest.json#isDesktopOnly` stays `true`** — the plugin uses
  `child_process`, which is desktop-only.
- **Maintenance is real.** State the budget (8–20 h/yr minimal / 15–35 h/yr
  full) in the README; track Obsidian API churn against `minAppVersion`.

## Important files
- `src/main.ts` — `TtaPlugin` (Plugin): ribbon, command, `registerView`,
  settings tab wiring.
- `src/view.ts` — `TtaDashboardView` (ItemView): Re-run button, streaming
  progress panel, `<iframe srcdoc>` render of the dashboard.
- `src/runner.ts` — `runTtaPipeline`: two sequential `spawn` calls (analyze →
  render-to-vault), arg arrays, line streaming, `RunError`.
- `src/settings.ts` — settings interface + `resolveRunPaths` +
  `vaultRootPath` (precise cast; the `DataAdapter` stub hides `getBasePath`)
  + `TtaSettingTab`.
- `src/errorModal.ts` — `TtaErrorModal` (Modal) with Copy-log.
- `src/render.ts` — `readHtmlFile` + `setIframeSrcdoc`.
- `esbuild.config.mjs` — build config; `TTA_DEV_VAULT` / `.dev-vault.local`
  redirects `outfile` into the vault's plugin folder and copies static files.
- `manifest.json` — Obsidian manifest (`id: text-theme-analyzer`,
  `isDesktopOnly: true`).

## The `tta` CLI contract (what this plugin shells out to)
- `tta analyze <corpus> -o html --output-dir <dir> [--no-llm] [--smarter-stale] …`
- `tta render-to-vault --output-dir <dir> --vault <dir> --target-name <name> [--with-json]`
  (auto-finds the latest run in `--output-dir`; `--vault` is the render target).
If the analyzer's CLI flags change, update `src/runner.ts` / `src/settings.ts`.