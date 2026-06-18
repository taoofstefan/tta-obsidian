import { App, Modal, Notice } from "obsidian";
import { RunError } from "./runner";

/** Surface a run failure as a modal with the stderr excerpt + a "copy log" button. */
export function showRunError(app: App, err: unknown): void {
  let body: string;
  if (err instanceof RunError) {
    body = `tta exited with code ${err.exitCode}.\n\n${err.stderr.trim() || "(no stderr)"}`;
  } else if (err instanceof Error) {
    body = err.message;
  } else {
    body = String(err);
  }
  new TtaErrorModal(app, body).open();
}

export class TtaErrorModal extends Modal {
  constructor(app: App, private body: string) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText("tta run failed");
    this.modalEl.addClass("tta-error-modal");
    this.contentEl.createEl("div", { cls: "tta-error-body", text: this.body });
    const actions = this.contentEl.createDiv({ cls: "tta-error-actions" });
    const copy = actions.createEl("button", { text: "Copy log" });
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(this.body);
        new Notice("Log copied to clipboard");
      } catch {
        new Notice("Could not copy log");
      }
    };
    const closeBtn = actions.createEl("button", { text: "Close", cls: "mod-warning" });
    closeBtn.onclick = () => this.close();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}