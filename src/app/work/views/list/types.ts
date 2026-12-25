import type { Column as ModelColumn } from "../../../../model/business-model";
// 约定列表渲染需要的投影列和分页结果数据。
export type Page<T> = { items: readonly T[]; total: number };
export type Column<R> = {
  group?: string;
  lines?: boolean;
  key: Extract<keyof R, string>;
  label: string;
  numeric?: boolean;
  link?: ModelColumn["link"];
};
export type DisplayColumn<R> =
  | { kind: "data"; key: string; column: Column<R> }
  | { kind: "actions"; key: string };
