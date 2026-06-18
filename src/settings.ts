import { App, PluginSettingTab, Setting } from "obsidian";
import type TtaPlugin from "./main";
import { DEFAULT_TARGET_NAME } from "./constants";

/** Plugin settings, persisted in the vault's plugin data.json (never in the repo). */
export interface TtaPluginSettings {
  /** Path to the `tta` executable. Default "tta" (PATH lookup). Windows users should
   * point this at the analyzer's venv, e.g. `C:\path\to\.venv\Scripts\tta.exe`. */
  ttaPath: string;
  /** Folder of notes to analyze. Empty = the current vault root. */
  corpusDir: string;
  /** Where `tta` writes run output. Empty = a temp dir. */
  outputDir: string;
  /** Vault root passed to `tta render-to-vault --vault`. Empty = the current vault root.
   *  Sensitive — stored only in the vault's plugin data, never committed. */
  vaultDir: string;
  /** Dashboard filename written into the vault. */
  targetName: string;
  /** Also copy themes.json next to the dashboard. */
  withJson: boolean;
  /** Extra args for `tta analyze` (e.g. `--no-llm --smarter-stale`), whitespace-split. */
  extraArgs: string;
}

export const DEFAULT_SETTINGS: TtaPluginSettings = {
  ttaPath: "tta",
  corpusDir: "",
  outputDir: "",
  vaultDir: "",
  targetName: DEFAULT_TARGET_NAME,
  withJson: false,
  extraArgs: "",
};

/** Resolved, absolute paths ready for the runner. `extraArgs` is split into tokens. */
export interface RunPaths {
  ttaPath: string;
  corpusDir: string;
  outputDir: string;
  vaultDir: string;
  targetName: string;
  withJson: boolean;
  extraArgs: string[];
}

/** The adapter exposes `getBasePath()` at runtime, but the `DataAdapter` type stub
 *  doesn't declare it. This precise cast (no `any`) gets the vault root path. */
interface BasePathAdapter {
  getBasePath(): string;
}

export function vaultRootPath(app: App): string {
  return (app.vault.adapter as unknown as BasePathAdapter).getBasePath();
}

export function resolveRunPaths(
  settings: TtaPluginSettings,
  vaultRoot: string,
  tempDir: string,
): RunPaths {
  return {
    ttaPath: settings.ttaPath.trim() || "tta",
    corpusDir: settings.corpusDir.trim() || vaultRoot,
    outputDir: settings.outputDir.trim() || tempDir,
    vaultDir: settings.vaultDir.trim() || vaultRoot,
    targetName: settings.targetName.trim() || DEFAULT_TARGET_NAME,
    withJson: settings.withJson,
    extraArgs: settings.extraArgs.trim().split(/\s+/).filter(Boolean),
  };
}

export class TtaSettingTab extends PluginSettingTab {
  plugin: TtaPlugin;

  constructor(app: App, plugin: TtaPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("tta executable")
      .setDesc(
        "Path to the `tta` executable. On Windows, point this at the analyzer's " +
          "venv, e.g. `C:\\…\\text-theme-analyzer\\.venv\\Scripts\\tta.exe`. " +
          "Default `tta` uses PATH lookup.",
      )
      .addText((text) =>
        text
          .setPlaceholder("tta")
          .setValue(this.plugin.settings.ttaPath)
          .onChange(async (v) => {
            this.plugin.settings.ttaPath = v;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Corpus folder")
      .setDesc("Folder of notes to analyze. Empty = this vault root.")
      .addText((text) =>
        text
          .setPlaceholder("(this vault)")
          .setValue(this.plugin.settings.corpusDir)
          .onChange(async (v) => {
            this.plugin.settings.corpusDir = v;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Output folder")
      .setDesc("Where `tta` writes run output. Empty = a temp dir.")
      .addText((text) =>
        text
          .setPlaceholder("(temp)")
          .setValue(this.plugin.settings.outputDir)
          .onChange(async (v) => {
            this.plugin.settings.outputDir = v;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Vault folder (render target)")
      .setDesc(
        "Vault root passed to `tta render-to-vault --vault`. Empty = this " +
          "vault root. Sensitive — stored only in the vault's plugin data, never committed.",
      )
      .addText((text) =>
        text
          .setPlaceholder("(this vault)")
          .setValue(this.plugin.settings.vaultDir)
          .onChange(async (v) => {
            this.plugin.settings.vaultDir = v;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Dashboard filename")
      .setDesc("Dashboard filename written into the vault.")
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_TARGET_NAME)
          .setValue(this.plugin.settings.targetName)
          .onChange(async (v) => {
            this.plugin.settings.targetName = v;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Copy themes.json")
      .setDesc("Also copy themes.json next to the dashboard.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.withJson)
          .onChange(async (v) => {
            this.plugin.settings.withJson = v;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Extra analyze args")
      .setDesc("Extra args for `tta analyze`, whitespace-separated (e.g. `--no-llm --smarter-stale`).")
      .addText((text) =>
        text
          .setPlaceholder("--no-llm")
          .setValue(this.plugin.settings.extraArgs)
          .onChange(async (v) => {
            this.plugin.settings.extraArgs = v;
            await this.plugin.saveSettings();
          }),
      );
  }
}