<script setup lang="ts">
import { nodeType } from "../../model/node-type";
import { computed } from "vue";
import { VBtn } from "vuetify/components";
import { available, readable, writable } from "../../app/nodes";
import { runOperation } from "../../app/node-actions";
import { isPending } from "../../app/usePending";
import type { Node, ObjectNode, RecordsNode } from "../../model/business-model";
import { formatField } from "../forms/model-format";
import type { RecordRow } from "./record-rows";

const props = defineProps<{
  group: RecordsNode;
  readOnly?: boolean;
  rows: readonly RecordRow[];
  columns: readonly Node[];
}>();
const emit = defineEmits<{ open: [row: ObjectNode, trigger: HTMLElement] }>();
const editable = computed(() => !props.readOnly && writable(props.group));
const keyOf = (row: ObjectNode) => row.identity ?? row.key;

function summary({ row, fields }: RecordRow) {
  if (props.group.voucherRole) return row.voucherSummary ?? [];
  return props.columns.flatMap(({ key }) => {
    const field = fields.get(key)!;
    if (
      field[nodeType] === "object" ||
      field[nodeType] === "records" ||
      field[nodeType] === "output" ||
      field[nodeType] === "interactions" ||
      field[nodeType] === "password" ||
      field[nodeType] === "secret"
    )
      return [];
    try {
      const value =
        field[nodeType] === "date"
          ? field.value.replaceAll("-", "")
          : formatField(field);
      return [
        field.label && value
          ? field.label + " " + value
          : (field.label ?? value),
      ];
    } catch {
      // The full row editor presents the field's validation feedback.
      return [];
    }
  });
}

async function remove(row: ObjectNode) {
  const group = props.group;
  if (
    !editable.value ||
    isPending(group) ||
    !available(group, "remove") ||
    !readable(row)
  )
    return;
  group.selected = row;
  await runOperation(group, "remove");
  if (group.selected === row && !group.items.includes(row))
    group.selected = null;
}
</script>

<template>
  <div
    v-if="editable && available(group, 'create')"
    class="zerp-record-row-tools"
  >
    <VBtn
      :disabled="isPending(group)"
      variant="text"
      @click="runOperation(group, 'create')"
      >新增</VBtn
    >
  </div>
  <p v-if="!rows.length">暂无记录</p>
  <div
    v-for="(entry, index) in rows"
    :key="keyOf(entry.row)"
    class="zerp-record-row"
  >
    <button
      type="button"
      class="zerp-record-row-open"
      @click="emit('open', entry.row, $event.currentTarget as HTMLElement)"
    >
      <strong>{{ entry.row.label ?? `第 ${index + 1} 项` }}</strong>
      <span v-for="(value, position) in summary(entry)" :key="position">{{
        value
      }}</span>
    </button>
    <VBtn
      v-if="editable && available(group, 'remove')"
      :disabled="isPending(group)"
      :aria-label="'删除 ' + (entry.row.label ?? `第 ${index + 1} 项`)"
      icon="mdi-delete-outline"
      variant="text"
      color="error"
      @click="remove(entry.row)"
    />
  </div>
</template>

<style scoped>
.zerp-record-row-tools {
  display: flex;
  justify-content: flex-end;
}
.zerp-record-row {
  display: flex;
  align-items: center;
  border-block-end: thin solid
    rgba(var(--v-border-color), var(--v-border-opacity));
}
.zerp-record-row-open {
  flex: 1;
  min-inline-size: 0;
  text-align: start;
  padding-block: 8px;
  min-block-size: 48px;
  overflow-wrap: anywhere;
}
.zerp-record-row-open span {
  display: block;
  font-size: 0.85em;
}
</style>
