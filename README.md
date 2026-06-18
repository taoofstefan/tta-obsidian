# Text Theme Analyzer — Obsidian plugin

An [Obsidian](https://obsidian.md) plugin that runs the
[`text-theme-analyzer`](https://github.com/taoofstefan/text-theme-analyzer)
(`tta`) CLI on your vault and renders the self-contained HTML dashboard in a
dockable Obsidian pane. It's a front-end over the `tta` CLI — the analyzer does
the work, the plugin just shells out and displays the result.

> **Status:** v0.1 (MVP). Not yet in the Obsidian community browser — install
> from source for now.

## What it does

- A ribbon icon (🎯 radar) opens a **Text Theme Dashboard** pane in the right
  sidebar.
- The **"tta: Run and refresh dashboard"** command (command palette, hotkey-
  bindable) runs `tta analyze` then `tta render-to-vault` and refreshes the pane.
- The pane shows the rendered dashboard (charts, themes, clusters, stale
  ideas — whatever the analyzer produced) in an `<iframe srcdoc>`, with a
  streaming progress panel that echoes the CLI's `[stage] …` lines.
- A settings tab configures the `tta` executable path, corpus folder, output
  folder, vault render target, dashboard filename, `themes.json` copy, and
  extra `analyze` args (e.g. `--no-llm --smarter-stale`).
- On a failed run, a modal shows the `tta` stderr with a **Copy log** button.

Desktop only — the plugin spawns the `tta` Python subprocess via
`child_process`, which isn't available on mobile.

## Prerequisites

1. **Obsidian desktop** (the plugin needs `child_process`).
2. **`tta` installed** from the
   [analyzer repo](https://github.com/taoofstefan/text-theme-analyzer):
   clone it, then `pip install -e .` (or `pip install -e ".[dev,heavy]"`).
   Note the full path to the `tta` executable it creates (on Windows that's
   `<repo>\.venv\Scripts\tta.exe`).

## Install (from source)

Build the plugin, then drop `main.js` + `manifest.json` + `styles.css` into your
vault's plugin folder and enable it.

```bash
git clone https://github.com/taoofstefan/tta-obsidian.git
cd tta-obsidian
npm install
npm run build      # → dist/main.js

# Copy into your vault:
mkdir -p "<your-vault>/.obsidian/plugins/text-theme-analyzer"
cp dist/main.js manifest.json styles.css \
   "<your-vault>/.obsidian/plugins/text-theme-analyzer/"
```

Then in Obsidian: **Settings → Community plugins → Turn on community plugins**
(for the vault), find **Text Theme Analyzer** in Installed plugins, and toggle
it on. Open the dashboard via the radar ribbon icon (left ribbon) or the
command palette.

## Dev loop (live rebuild into the vault)

Set the dev vault path once (it's sensitive — kept out of git):

```bash
# Either export an env var, or create a gitignored file containing the vault path:
echo "C:/Users/you/MyVault" > .dev-vault.local   # gitignored
npm run dev   # rebuilds straight into <vault>/.obsidian/plugins/text-theme-analyzer/
```

`npm run dev` watches `src/` and rebuilds `main.js` (and re-copies
`manifest.json` + `styles.css`) into the vault on every change. Reload the
plugin in Obsidian (or use the Hot Reload community plugin) to pick up changes.

## Settings

| Setting | Default | Notes |
|---|---|---|
| tta executable | `tta` | Windows: set to the full venv `tta.exe` path. |
| Corpus folder | *(this vault)* | Folder of notes to analyze. |
| Output folder | *(temp)* | Where `tta` writes run output. |
| Vault folder (render target) | *(this vault)* | Passed to `tta render-to-vault --vault`. Sensitive. |
| Dashboard filename | `dashboard-latest.html` | Written into the vault. |
| Copy themes.json | off | Also copy `themes.json` next to the dashboard. |
| Extra analyze args | *(empty)* | e.g. `--no-llm --smarter-stale`. |

Settings are stored in the vault's plugin `data.json` (inside the vault), **never
in this repo** — so the vault path is never committed.

## Security

- The plugin spawns `tta` with **argument arrays and `shell: false`** — no
  shell string, no quoting, no shell-injection surface. Paths with spaces are
  safe.
- The vault path is sensitive. It lives only in Obsidian's plugin `data.json`
  (inside the vault) and, for dev builds, a gitignored `.dev-vault.local` /
  `TTA_DEV_VAULT` env var. **It is never committed.** (Putting the literal path
  in `.gitignore` would commit it via `.gitignore` itself — that's why it's kept
  in gitignored *files* instead.)

## Maintenance

Per the [T3.3 evaluation](https://github.com/taoofstefan/text-theme-analyzer/blob/main/.agents/plans/T3.3-obsidian-plugin.md):
budget **8–20 h/year** (minimal) / **15–35 h/year** (full) to keep the plugin
installable against Obsidian's API churn. Each Obsidian version bump may need
a `minAppVersion`/`versions.json` bump + a re-release.

## See also

- [text-theme-analyzer](https://github.com/taoofstefan/text-theme-analyzer) —
  the `tta` CLI this plugin drives.
- [T3.3 evaluation](https://github.com/taoofstefan/text-theme-analyzer/blob/main/.agents/plans/T3.3-obsidian-plugin.md)
  — the GO / separate-repo rationale.

## License

MIT