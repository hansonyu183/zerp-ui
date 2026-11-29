<script setup lang="ts">
import { nodeType } from "../../model/node-type";
import {
  available as nodeAvailable,
  readable as nodeReadable,
  writable as nodeWritable,
} from "../../app/nodes";
import { computed } from "vue";
import { useDisplay } from "vuetify";
import { VTable, VCard, VCheckboxBtn } from "vuetify/components";
import type {
  RecordsNode,
  ObjectNode,
  CollectionTarget,
} from "../../model/business-model";
import Node from "./Node.vue";
import RecordRows from "./RecordRows.vue";
import type { RecordRowEditor } from "./record-rows";
import Feedback from "../feedback/Feedback.vue";
import FeedbackRegion from "../feedback/FeedbackRegion.vue";
const props = defineProps<{
  node: RecordsNode;
  rowEditor?: RecordRowEditor;
  readOnly?: boolean;
  targetHref?: (target: CollectionTarget) => string | undefined;
}>();
const emit = defineEmits<{ visit: [target: CollectionTarget] }>();

const { xs } = useDisplay();
const rows = computed(() =>
  props.node.items.filter(nodeReadable).map((row) => ({
    row,
    fields: new Map(row.members.map((member) => [member.key, member])),
  })),
);
const columns = computed(() =>
  [...(rows.value[0]?.fields.values() ?? [])].filter((column) =>
    rows.value.every(({ fields }) => {
      const child = fields.get(column.key);
      return (
        child?.label === column.label &&
        child[nodeType] === column[nodeType] &&
        nodeReadable(child)
      );
    }),
  ),
);
const modelError = computed(() => {
  const first = rows.value[0]?.row.members;
  if (!first) return "";
  return rows.value
    .flatMap(({ row, fields }, index) => {
      if (fields.size !== row.members.length)
        return [`第 ${index + 1} 项的成员键重复`];
      if (
        row.members.length !== first.length ||
        row.members.some((member, position) => {
          const expected = first[position]!;
          return (
            member.key !== expected.key ||
            member.label !== expected.label ||
            member[nodeType] !== expected[nodeType]
          );
        })
      )
        return [`第 1 项与第 ${index + 1} 项的行成员定义不一致`];
      return [];
    })
    .join("\n");
});
const selectable = computed(() => nodeAvailable(props.node, "remove"));
const isGroup = (kind: string) => kind === "object" || kind === "records";
function select(row: ObjectNode, value: boolean | null) {
  if (
    props.readOnly ||
    !nodeWritable(props.node) ||
    !selectable.value ||
    !nodeReadable(row)
  )
    return;
  props.node.selected = value ? row : null;
}
</script>
<template>
  <div class="zerp-direct-records">
    <FeedbackRegion v-if="modelError">
      <Feedback :message="modelError" kind="error" />
    </FeedbackRegion>
    <RecordRows
      v-if="rowEditor"
      :group="node"
      :rows="rows"
      :columns="node.voucherRole ? [] : columns"
      :read-only="readOnly"
      @open="(row, trigger) => rowEditor!(node, row, trigger, !!readOnly)"
    />
    <p v-else-if="!rows.length">暂无记录</p>
    <template v-else-if="xs">
      <VCard
        v-for="({ row, fields }, index) in rows"
        :key="row.identity ?? row.key"
        class="zerp-owned-card"
        tag="article"
        variant="flat"
        border
        :aria-label="row.label ?? `第 ${index + 1} 项`"
      >
        <VCheckboxBtn
          v-if="selectable"
          :aria-label="`选择第 ${index + 1} 项`"
          :model-value="node.selected === row"
          :disabled="readOnly || !nodeWritable(node)"
          @update:model-value="select(row, $event)"
        />
        <div class="zerp-owned-fields">
          <div
            v-for="column in columns"
            :key="column.key"
            class="zerp-owned-field"
            :class="{
              'zerp-owned-field--wide':
                column[nodeType] === 'longText' || isGroup(column[nodeType]),
              'zerp-owned-inline': !isGroup(column[nodeType]),
            }"
          >
            <span>{{ column.label }}</span
            ><Node
              :target-href="targetHref"
              @visit="emit('visit', $event)"
              :node="fields.get(column.key)!"
              :read-only="readOnly"
            />
          </div>
        </div>
      </VCard>
    </template>
    <VTable v-else density="compact" class="zerp-compact-table">
      <thead>
        <tr>
          <th v-if="selectable" class="zerp-owned-selection" scope="col">
            选择
          </th>
          <th v-for="column in columns" :key="column.key" scope="col">
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="({ row, fields }, index) in rows"
          :key="row.identity ?? row.key"
        >
          <td v-if="selectable">
            <VCheckboxBtn
              :aria-label="`选择第 ${index + 1} 项`"
              :model-value="node.selected === row"
              :disabled="readOnly || !nodeWritable(node)"
              @update:model-value="select(row, $event)"
            />
          </td>
          <td
            v-for="column in columns"
            :key="column.key"
            class="zerp-owned-cell"
            :class="{ 'zerp-owned-inline': !isGroup(column[nodeType]) }"
          >
            <Node
              :target-href="targetHref"
              @visit="emit('visit', $event)"
              :node="fields.get(column.key)!"
              :read-only="readOnly"
            />
          </td>
        </tr>
      </tbody>
    </VTable>
  </div>
</template>
<style scoped>
.zerp-owned-card {
  padding: 8px;
  margin-block: 8px;
  min-width: 0;
}
.zerp-owned-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.zerp-owned-field {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 12rem;
  min-width: 0;
  max-width: 100%;
}
.zerp-owned-field > span {
  flex: 0 0 auto;
  max-inline-size: 40%;
  overflow-wrap: anywhere;
}
.zerp-owned-field--wide {
  flex-basis: 100%;
}
.zerp-owned-field > section {
  flex: 1;
  min-width: 0;
}
.zerp-owned-selection {
  width: 1%;
  white-space: nowrap;
}
.zerp-owned-cell {
  min-inline-size: 7rem;
}
.zerp-owned-cell.zerp-owned-inline :deep(.v-date-input),
.zerp-owned-cell.zerp-owned-inline :deep(input[type="datetime-local"]) {
  min-inline-size: 11rem;
}
.zerp-owned-cell.zerp-owned-inline :deep(.v-field__outline) {
  display: none;
}
.zerp-owned-inline :deep(.zerp-label-field__label) {
  display: none;
}
.zerp-owned-inline :deep(.v-field-label) {
  visibility: hidden;
}
.zerp-owned-cell.zerp-owned-inline :deep(.v-field__input) {
  padding-block: 4px;
}
.zerp-direct-records :deep(input) {
  min-width: 0;
}
</style>
