import { nodeType } from "./node-type";

export type NodeInput<
  T,
  Defaults extends PropertyKey = never,
> = T extends unknown ? Omit<T, typeof nodeType | Defaults> : never;

type NodeIdentity = { readonly [nodeType]: string };

export function nodeConstructor<
  T extends NodeIdentity,
  Defaults extends keyof T = never,
>(
  type: T[typeof nodeType],
  defaults?: Pick<T, Defaults>,
): new (input: NodeInput<T, Defaults>) => T {
  return class {
    get [nodeType]() {
      return type;
    }

    constructor(input: NodeInput<T, Defaults>) {
      Object.defineProperties(this, Object.getOwnPropertyDescriptors(input));
      if (defaults) Object.assign(this, defaults);
    }
  } as unknown as new (input: NodeInput<T, Defaults>) => T;
}
