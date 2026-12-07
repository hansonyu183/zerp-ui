import type { ScriptCall, ScriptReply } from "./worker";

export type PublishedScriptRun = {
  source: string;
  input: unknown;
  signal: AbortSignal;
  call(
    method: string,
    path: string,
    input: unknown,
    signal: AbortSignal,
  ): Promise<unknown>;
};

/** Execute the published module supplied by the consumer. */
export async function runPublishedScript(
  run: PublishedScriptRun,
): Promise<unknown> {
  run.signal.throwIfAborted();
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  const context = new AbortController();
  let source: string | undefined;
  try {
    source = URL.createObjectURL(
      new Blob([run.source], { type: "text/javascript" }),
    );
    return await new Promise((resolve, reject) => {
      const abort = () => reject(run.signal.reason);
      run.signal.addEventListener("abort", abort, {
        once: true,
        signal: context.signal,
      });
      worker.onerror = (error) =>
        reject(new Error(error.message || "Script worker failed"));
      worker.onmessageerror = () =>
        reject(new Error("Script worker response could not be read"));
      worker.onmessage = ({ data }: MessageEvent<ScriptReply>) => {
        switch (data.kind) {
          case "result":
            resolve(data.value);
            break;
          case "error":
            reject(new Error(data.message));
            break;
          case "call": {
            const { id } = data;
            void (async () => {
              try {
                context.signal.throwIfAborted();
                const value = await run.call(
                  data.method,
                  data.path,
                  data.input,
                  context.signal,
                );
                if (!context.signal.aborted)
                  worker.postMessage({ id, value } satisfies ScriptCall);
              } catch (error) {
                if (!context.signal.aborted) {
                  const message =
                    error instanceof Error
                      ? error.message
                      : "Script API call failed";
                  worker.postMessage({
                    id,
                    error: message,
                  } satisfies ScriptCall);
                }
              }
            })();
            break;
          }
        }
      };
      worker.postMessage({ source, input: run.input });
    });
  } finally {
    context.abort();
    worker.terminate();
    if (source) URL.revokeObjectURL(source);
  }
}
