export type ScriptReply =
  | { kind: "call"; id: number; method: string; path: string; input: unknown }
  | { kind: "result"; value: unknown }
  | { kind: "error"; message: string };

export type ScriptCall = { id: number } & (
  { value: unknown } | { error: string }
);

type ScriptInput = { source: string; input: unknown };

const worker = self as unknown as {
  onmessage: ((event: MessageEvent<ScriptInput | ScriptCall>) => void) | null;
  postMessage(message: ScriptReply): void;
};

const pending = new Map<
  number,
  {
    resolve(value: unknown): void;
    reject(error: Error): void;
  }
>();
let next = 0;
function api(method: string, path: string, input?: unknown): Promise<unknown> {
  const id = next++;
  return new Promise((resolve, reject) => {
    worker.postMessage({ kind: "call", id, method, path, input });
    pending.set(id, { resolve, reject });
  });
}

async function execute({ source, input }: ScriptInput) {
  try {
    const module = await import(/* @vite-ignore */ source);
    if (typeof module.default !== "function")
      throw new Error("Script must export a default function");
    const value = await module.default({ input, api });
    worker.postMessage({ kind: "result", value });
  } catch (error) {
    worker.postMessage({
      kind: "error",
      message: error instanceof Error ? error.message : "Script failed",
    });
  }
}

worker.onmessage = ({ data }) => {
  if ("source" in data) {
    void execute(data);
    return;
  }
  const call = pending.get(data.id);
  pending.delete(data.id);
  if ("error" in data) call?.reject(new Error(data.error));
  else call?.resolve(data.value);
};
