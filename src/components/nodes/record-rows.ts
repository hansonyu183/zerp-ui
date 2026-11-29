import type { InjectionKey, Ref } from "vue";
import type { Node, ObjectNode, RecordsNode } from "../../model/business-model";

export type RecordRowEditor = (
  group: RecordsNode,
  row: ObjectNode,
  trigger: HTMLElement,
  readOnly: boolean,
  fieldKey?: string,
) => void;
export const recordRowEditor: InjectionKey<{
  open: RecordRowEditor;
  mobile: Readonly<Ref<boolean>>;
}> = Symbol();

export type RecordRow = {
  row: ObjectNode;
  fields: Map<string, Node>;
};
