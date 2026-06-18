import { Plugin, WorkspaceLeaf } from "obsidian";
import { TtaDashboardView } from "./view";
import { TtaSettingTab, DEFAULT_SETTINGS, type TtaPluginSettings } from "./settings";
import { VIEW_TYPE, COMMAND_RUN } from "./constants";

export default class TtaPlugin extends Plugin {
  settings: TtaPluginSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addRibbonIcon("radar", "Text Theme Dashboard", () => {
      void this.activateView();
    });

    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new TtaDashboardView(leaf, this));

    this.addCommand({
      id: COMMAND_RUN,
      name: "Run and refresh dashboard",
      callback: () => {
        void this.activateViewAndRun();
      },
    });

    this.addSettingTab(new TtaSettingTab(this.app, this));
  }

  onunload(): void {
    // Obsidian auto-closes registered views on unload; nothing to clean up.
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  /** Reveal the dashboard leaf (creating it in the right sidebar if absent). */
  private async activateView(): Promise<WorkspaceLeaf | null> {
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE);
    let leaf: WorkspaceLeaf | null = existing.length ? existing[0] : null;
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      if (leaf) await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    if (leaf) workspace.revealLeaf(leaf);
    return leaf;
  }

  /** Command entry point: reveal the view, then trigger a re-run. */
  private async activateViewAndRun(): Promise<void> {
    const leaf = await this.activateView();
    if (!leaf) return;
    const view = leaf.view;
    if (view instanceof TtaDashboardView) {
      void view.rerun();
    }
  }
}