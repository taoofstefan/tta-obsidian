import esbuild from "esbuild";
import { existsSync, readFileSync, copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import builtins from "builtin-modules";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Resolve the dev vault root.
 *
 * The vault path is a user's real Obsidian vault and is SENSITIVE — it must
 * never be committed. It is read from `TTA_DEV_VAULT` env var or a local
 * `.dev-vault.local` file (gitignored). When set, the build outputs straight
 * into `<vault>/.obsidian/plugins/text-theme-analyzer/` so `npm run dev` is a
 * live reload loop. When unset, it builds to `dist/main.js` for release.
 */
function devVaultDir() {
  if (process.env.TTA_DEV_VAULT) return process.env.TTA_DEV_VAULT.trim();
  const local = join(__dirname, ".dev-vault.local");
  if (existsSync(local)) {
    const p = readFileSync(local, "utf8").trim();
    if (p) return p;
  }
  return null;
}

const devVault = devVaultDir();
const pluginFolder = devVault
  ? join(devVault, ".obsidian", "plugins", "text-theme-analyzer")
  : null;
const outfile = pluginFolder ? join(pluginFolder, "main.js") : "dist/main.js";

/** Copy manifest.json + styles.css next to main.js so Obsidian can load it. */
function copyStatic() {
  if (!pluginFolder) return;
  mkdirSync(pluginFolder, { recursive: true });
  for (const f of ["manifest.json", "styles.css"]) {
    const src = join(__dirname, f);
    if (existsSync(src)) copyFileSync(src, join(pluginFolder, f));
  }
}

const watch = process.argv.includes("--watch");

const ctx = await esbuild.context({
  entryPoints: ["src/main.ts"],
  outfile,
  bundle: true,
  // obsidian + electron are provided by the host; Node builtins by Electron.
  external: ["obsidian", "electron", "@codemirror/*", ...builtins],
  format: "cjs",
  target: "es2022",
  platform: "node",
  sourcemap: "inline",
  logLevel: "info",
  plugins: [
    {
      name: "tta-copy-static",
      setup(build) {
        build.onEnd(() => copyStatic());
      },
    },
  ],
});

copyStatic();
if (watch) {
  await ctx.watch();
  console.log(
    `[tta-obsidian] watching → ${pluginFolder ? `vault (${devVault})` : "dist/main.js"}`
  );
} else {
  await ctx.rebuild();
  await ctx.dispose();
}