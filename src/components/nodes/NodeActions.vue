<script setup lang="ts">
import { nodeType } from "../../model/node-type";
import { useBriefNotice } from "../../app/feedback";
import { computed } from "vue";
import { isPending } from "../../app/usePending";
import { runOperation } from "../../app/node-actions";
import { nodeOperations } from "../../model/operations";
import {
  readable as nodeReadable,
  writable as nodeWritable,
} from "../../app/nodes";
import type { Node, ObjectNode } from "../../model/business-model";
import ActionGroup from "./ActionGroup.vue";

const props = defineProps<{
  node: Node;
  readOnly?: boolean;
  voucherAction?: (action: string) => Promise<void>;
  editing?: boolean;
  profile?: boolean;
  formAction?: { name: string; disabled: boolean; run: () => unknown };
  save?: (node: ObjectNode) => Promise<void>;
}>();
const actions = computed(() => {
  const { node, formAction } = props;
  if (!nodeReadable(node)) return [];
  const actions = Object.entries(nodeOperations(node, !!formAction))
    .filter(
      ([name, operation]) =>
        !!operation &&
        !operation.disabled &&
        name !== formAction?.name &&
        !(name === "print" && node[nodeType] === "output") &&
        (!props.readOnly ||
          node[nodeType] === "output" ||
          (props.voucherAction &&
            node[nodeType] === "object" &&
            node.family === "voucher" &&
            [
              "undo",
              "send",
              "withdraw",
              "approve",
              "unapprove",
              "complete",
              "uncomplete",
            ].includes(name)) ||
          [
            "reconcile",
            "preview",
            "print",
            "export",
            "audit",
            "openVoucher",
          ].includes(name)),
    )
    .map(([name]) => name);
  if (formAction && !formAction.disabled && !props.readOnly)
    actions.push(formAction.name);
  return actions;
});
const saveUnavailable = computed(() => {
  const node = props.node;
  return (
    node[nodeType] === "object" &&
    (props.editing || (props.profile && nodeWritable(node))) &&
    !actions.value.includes("update")
  );
});
const unavailable = computed(() => (saveUnavailable.value ? {} : undefined));
const showUnavailable = useBriefNotice(() => unavailable.value);
const pending = computed(() => isPending(props.node));
async function action(name: string) {
  const node = props.node;
  if (name === "update" && props.save && node[nodeType] === "object") {
    await props.save(node);
    return;
  }
  if (name === props.formAction?.name) {
    await props.formAction.run();
    return;
  }
  if (props.voucherAction) return props.voucherAction(name);
  await runOperation(node, name, !!props.formAction);
}
</script>
<template>
  <ActionGroup
    v-if="actions.length || saveUnavailable"
    class="zerp-business-actions"
    :actions="actions"
    :pending="pending"
    :aria-label="`${node.label ?? ''}操作`"
    @action="action"
  >
    <p v-if="showUnavailable" role="status">当前无法保存。</p>
    <button
      v-else-if="saveUnavailable"
      type="button"
      aria-label="查看保存提示"
      @click="showUnavailable = true"
    >
      ⓘ
    </button>
  </ActionGroup>
</template>
