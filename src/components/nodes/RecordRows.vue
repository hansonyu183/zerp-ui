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
const numbered = computed(() => props.group.voucherRole === "details");
const keyOf = (row: ObjectNode) => row.identity ?? row.key;

function summary({ row, fields }: RecordRow) {
  const facts = props.group.voucherRole ? [...(row.voucherSummary ?? [])] : [];
  const numbers: string[] = [];
  for (const { key } of props.columns) {
    const field = fields.get(key)!;
    const type = field[nodeType];
    if (
      type === "object" ||
      type === "records" ||
      type === "output" ||
      type === "interactions" ||
      type === "password" ||
      type === "secret"
    )
      continue;
    try {
      const value =
        type === "date" ? field.value.replaceAll("-", "") : formatField(field);
      const text = [field.label, value].filter(Boolean).join(" ");
      if (type === "integer" || type === "decimal" || type === "money")
        numbers.push(text);
      else facts.push(text);
    } catch {
      // The full row editor presents the field's validation feedback.
    }
  }
  return { facts, numbers };
}

const summarizedRows = computed(() =>
  props.rows.map((entry) => ({ row: entry.row, ...summary(entry) })),
);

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
  <table v-else class="zerp-record-rows" :aria-label="group.label">
    <tbody>
      <tr
        v-for="({ row, facts, numbers }, index) in summarizedRows"
        :key="keyOf(row)"
        class="zerp-record-row"
      >
        <td>
          <button
            type="button"
            class="zerp-record-row-open"
            @click="emit('open', row, $event.currentTarget as HTMLElement)"
          >
            <span v-if="numbered" aria-hidden="true">{{ index + 1 }}</span>
            <span class="zerp-record-row-facts">
              <strong :class="{ 'zerp-sr-only': numbered && !row.label }">{{
                row.label || `第 ${index + 1} 项`
              }}</strong>
              <span v-for="(value, position) in facts" :key="position">{{
                value
              }}</span>
            </span>
            <span v-if="numbers.length" class="zerp-record-row-numbers">
              <span v-for="(value, position) in numbers" :key="position">{{
                value
              }}</span>
            </span>
          </button>
        </td>
        <td
          v-if="editable && available(group, 'remove')"
          class="zerp-record-row-remove"
        >
          <VBtn
            :disabled="isPending(group)"
            :aria-label="'删除 ' + (row.label || `第 ${index + 1} 项`)"
            icon="mdi-delete-outline"
            variant="text"
            color="error"
            @click="remove(row)"
          />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.zerp-record-row-tools {
  display: flex;
  justify-content: flex-end;
}
.zerp-record-rows {
  inline-size: 100%;
  table-layout: fixed;
  border-collapse: collapse;
}
.zerp-record-row {
  border-block-end: thin solid
    rgba(var(--v-border-color), var(--v-border-opacity));
}
.zerp-record-row-remove {
  inline-size: var(--zerp-control-size);
}
.zerp-record-row-remove .v-btn {
  inline-size: var(--zerp-control-size);
  block-size: var(--zerp-control-size);
}
.zerp-record-row-open {
  appearance: none;
  background: transparent;
  border: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  inline-size: 100%;
  min-block-size: var(--zerp-control-size);
  padding: 6px 0;
  text-align: start;
  overflow-wrap: anywhere;
}
.zerp-record-row-open:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
.zerp-record-row-facts {
  flex: 1;
  min-inline-size: 0;
}
.zerp-record-row-facts > span,
.zerp-record-row-numbers > span {
  display: block;
}
.zerp-record-row-facts > span {
  font-size: 0.85em;
}
.zerp-record-row-numbers {
  max-inline-size: 50%;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
</style>
