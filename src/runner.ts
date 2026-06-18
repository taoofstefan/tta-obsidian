import { spawn, type ChildProcessWithoutNullStreams } from "child_process";
import type { RunPaths } from "./settings";

/** Thrown when a `tta` subprocess exits non-zero. Carries the captured stderr. */
export class RunError extends Error {
  constructor(public exitCode: number, public stderr: string) {
    super(`tta exited with code ${exitCode}`);
    this.name = "RunError";
  }
}

export interface RunHandle {
  /** Resolves on full success; rejects with RunError (or Error) on failure. */
  promise: Promise<void>;
  /** Kill the running subprocess (no-op if idle). */
  terminate: () => void;
}

/** Returns a callback that emits complete lines from a byte stream. */
function makeLineSplitter(onLine: (line: string) => void, prefix?: string): (data: Buffer) => void {
  let buf = "";
  return (data: Buffer) => {
    buf += data.toString("utf8");
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).replace(/\r$/, "");
      buf = buf.slice(nl + 1);
      if (line.trim()) onLine(prefix ? `${prefix} ${line}` : line);
    }
  };
}

/**
 * Run the two-stage `tta` pipeline (analyze → render-to-vault) via two sequential
 * `spawn` calls with **argument arrays and `shell: false`**. Passing args as an
 * array (not through a shell string) means paths with spaces are safe and there
 * is no shell-injection / Windows-quoting RCE surface.
 *
 * stdout lines stream to `onLine`; stderr lines stream prefixed `[stderr]`.
 */
export function runTtaPipeline(paths: RunPaths, onLine: (line: string) => void): RunHandle {
  let child: ChildProcessWithoutNullStreams | null = null;
  let stopped = false;

  const runStage = (label: string, args: string[]): Promise<void> => {
    onLine(`$ ${paths.ttaPath} ${args.join(" ")}`);
    return new Promise<void>((resolve, reject) => {
      // shell:false + arg array → no shell quoting, no injection surface.
      const c = spawn(paths.ttaPath, args, { shell: false });
      child = c;
      let stderr = "";
      const onOut = makeLineSplitter((l) => onLine(l));
      const onErr = makeLineSplitter((l) => onLine(`[stderr] ${l}`));
      c.stdout.on("data", (d: Buffer) => {
        onOut(d);
        stderr += d.toString("utf8");
      });
      c.stderr.on("data", (d: Buffer) => {
        onErr(d);
        stderr += d.toString("utf8");
      });
      c.on("error", (err: Error) => {
        child = null;
        reject(
          new Error(
            `Could not start \`${paths.ttaPath}\` (${err.message}). ` +
              `Set the "tta executable" setting to the full path of your venv's tta.exe.`,
          ),
        );
      });
      c.on("close", (code: number | null) => {
        child = null;
        if (stopped) {
          resolve();
          return;
        }
        if (code === 0) resolve();
        else reject(new RunError(code ?? -1, stderr));
      });
    });
  };

  const analyzeArgs = [
    "analyze",
    paths.corpusDir,
    "-o",
    "html",
    "--output-dir",
    paths.outputDir,
    ...paths.extraArgs,
  ];
  const renderArgs = [
    "render-to-vault",
    "--output-dir",
    paths.outputDir,
    "--vault",
    paths.vaultDir,
    "--target-name",
    paths.targetName,
  ];
  if (paths.withJson) renderArgs.push("--with-json");

  const promise = (async () => {
    await runStage("analyze", analyzeArgs);
    if (stopped) return;
    await runStage("render-to-vault", renderArgs);
    onLine("[render-to-vault] dashboard updated.");
  })();

  const terminate = () => {
    stopped = true;
    if (child) {
      try {
        child.kill();
      } catch {
        // ignore
      }
    }
  };

  return { promise, terminate };
}