import { existsSync, readFileSync } from "fs";

/** Read a file as UTF-8 text, or null if it doesn't exist. */
export function readHtmlFile(path: string): string | null {
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8");
}

/** Render HTML into an iframe via `srcdoc` (real document context → inline JS runs). */
export function setIframeSrcdoc(iframe: HTMLIFrameElement, html: string): void {
  // srcdoc sidesteps CSP / `app://` resource-path issues vs. raw innerHTML.
  iframe.srcdoc = html;
}