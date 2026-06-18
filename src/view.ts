import { ItemView, WorkspaceLeaf } from "obsidian";
import { join } from "path";
import { tmpdir } from "os";
import type TtaPlugin from "./main";
import { VIEW_TYPE } from "./constants";
import { resolveRunPaths, vaultRootPath } from "./settings";
import { readHtmlFile, setIframeSrcdoc } from "./render";
import { runTtaPipeline } from "./runner";
import { showRunError } from "./errorModal";

/** Stable temp dir for `tta analyze` output when no output folder is configured. */
const TEMP_DIR = join(tmpdir(), "tta-obsidian");

export class TtaDashboardView extends ItemView {
  plugin: TtaPlugin;
  private bodyEl: HTMLElement | null = null;
  private progressEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private rerunBtn: HTMLButtonElement | null = null;
  private terminateFn: (() => void) | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: TtaPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE;
  }
  getDisplayText(): string {
    return "Text Theme Dashboard";
  }
  getIcon(): string {
    return "radar";
  }

  async onOpen(): Promise<void> {
    const c = this.contentEl;
    c.empty();
    c.addClass("tta-dashboard-view");

    const header = c.createDiv({ cls: "tta-dashboard-header" });
    this.rerunBtn = header.createEl("button", { text: "Re-run" });
    this.rerunBtn.onclick = () => void this.rerun();
    const terminateBtn = header.createEl("button", { text: "Terminate" });
    terminateBtn.onclick = () => this.terminate();
    this.statusEl = header.createDiv({ cls: "tta-status", text: "Idle." });

    this.progressEl = c.createDiv({ cls: "tta-dashboard-progress" });
    this.bodyEl = c.createDiv({ cls: "tta-dashboard-body" });
    this.renderDashboard();
  }

  async onClose(): Promise<void> {
    this.terminate();
  }

  /** Public entry point for the "Run and refresh dashboard" command. */
  async rerun(): Promise<void> {
    if (this.rerunBtn?.disabled) return;
    if (this.progressEl) this.progressEl.empty();
    this.setRunning(true);
    this.setStatus("Running…");

    const vaultRoot = vaultRootPath(this.app);
    const paths = resolveRunPaths(this.plugin.settings, vaultRoot, TEMP_DIR);

    const handle = runTtaPipeline(paths, (line) => this.logLine(line));
    this.terminateFn = handle.terminate;

    try {
      await handle.promise;
      this.setStatus("Done.");
      this.renderDashboard();
    } catch (err) {
      this.setStatus("Failed.");
      showRunError(this.app, err);
    } finally {
      this.setRunning(false);
    }
  }

  terminate(): void {
    if (this.terminateFn) {
      this.terminateFn();
      this.setStatus("Terminated.");
    }
  }

  private setStatus(text: string): void {
    if (this.statusEl) this.statusEl.setText(text);
  }

  private logLine(line: string): void {
    if (!this.progressEl) return;
    this.progressEl.createEl("div", { text: line });
    this.progressEl.scrollTop = this.progressEl.scrollHeight;
  }

  private setRunning(running: boolean): void {
    if (this.progressEl) this.progressEl.toggleClass("is-active", running);
    if (this.rerunBtn) this.rerunBtn.disabled = running;
    if (!running) this.terminateFn = null;
  }

  private renderDashboard(): void {
    if (!this.bodyEl) return;
    this.bodyEl.empty();
    const vaultRoot = vaultRootPath(this.app);
    const paths = resolveRunPaths(this.plugin.settings, vaultRoot, TEMP_DIR);
    const file = join(paths.vaultDir, paths.targetName);
    const html = readHtmlFile(file);
    if (!html) {
      this.bodyEl.createDiv({ cls: "tta-dashboard-empty", text: "No dashboard yet. Click Re-run." });
      return;
    }
    const iframe = this.bodyEl.createEl("iframe", { cls: "tta-dashboard-iframe" });
    setIframeSrcdoc(iframe, html);
  }
}