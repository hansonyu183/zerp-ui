import type { InjectionKey, Ref } from "vue";

export const workspaceScroll: InjectionKey<Readonly<Ref<HTMLElement | null>>> =
  Symbol();
export const workspaceArea: InjectionKey<Readonly<Ref<HTMLElement | null>>> =
  Symbol();

export const workspaceInsets: InjectionKey<
  Readonly<Ref<{ insetBlockStart: string; insetBlockEnd: string }>>
> = Symbol();
