<script setup lang="ts">
import { nodeType } from "../../model/node-type";
import {
  available as nodeAvailable,
  readable as nodeReadable,
  writable as nodeWritable,
} from "../../app/nodes";
import { computed } from "vue";
import { useDisplay } from "vuetify";
import {
  VTable,
  VBtn,
  VCheckboxBtn,
  VDefaultsProvider,
} from "vuetify/components";
import type {
  RecordsNode,
  ObjectNode,
  CollectionTarget,
  LabelField,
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
  [...(rows.value[0]?.fields.values() ?? [])].filter((column) => {
    if (
      props.rowEditor &&
      props.node.voucherRole === "details" &&
      column[nodeType] === "records" &&
      column.voucherRole === "subdetails"
    )
      return false;
    return rows.value.every(({ fields }) => {
      const child = fields.get(column.key);
      return (
        child?.label === column.label &&
        child[nodeType] === column[nodeType] &&
        nodeReadable(child)
      );
    });
  }),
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
const plain = { variant: "plain" };
const desktopCells = {
  VTextField: plain,
  VDateInput: plain,
  VSelect: plain,
  VAutocomplete: plain,
  VFileInput: plain,
  VTextarea: { ...plain, rows: 1, noResize: true },
};
function open(row: ObjectNode, trigger: HTMLElement, fieldKey?: string) {
  props.rowEditor?.(props.node, row, trigger, !!props.readOnly, fieldKey);
}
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
      v-if="xs && rowEditor"
      :group="node"
      :rows="rows"
      :columns="columns"
      :read-only="readOnly"
      @open="open"
    />
    <p v-else-if="!rows.length">暂无记录</p>
    <VDefaultsProvider v-else :defaults="xs ? undefined : desktopCells">
      <VTable
        density="compact"
        class="zerp-compact-table zerp-summary-table zerp-owned-table"
        :class="{ 'zerp-window-detail-table': rowEditor }"
      >
        <thead v-if="!xs">
          <tr>
            <th v-if="selectable" class="zerp-owned-selection" scope="col">
              选择
            </th>
            <th v-for="column in columns" :key="column.key" scope="col">
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr
            v-for="({ row, fields }, index) in rows"
            :key="row.identity ?? row.key"
            role="row"
            :aria-label="xs ? row.label : undefined"
          >
            <td v-if="selectable" role="cell">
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
              role="cell"
              :title="
                rowEditor && column[nodeType] === 'label'
                  ? (fields.get(column.key) as LabelField).value
                  : undefined
              "
              :class="{
                'zerp-owned-inline': !isGroup(column[nodeType]),
                'zerp-owned-field--wide':
                  column[nodeType] === 'longText' || isGroup(column[nodeType]),
              }"
            >
              <span v-if="xs" class="zerp-summary-label">{{
                column.label
              }}</span>
              <VBtn
                v-if="rowEditor && isGroup(column[nodeType])"
                variant="text"
                :aria-label="`打开${column.label} ${row.label || `第 ${index + 1} 项`}`"
                @click="
                  open(row, $event.currentTarget as HTMLElement, column.key)
                "
                >打开</VBtn
              >
              <Node
                v-else
                :target-href="targetHref"
                @visit="emit('visit', $event)"
                :node="fields.get(column.key)!"
                :read-only="readOnly"
              />
            </td>
          </tr>
        </tbody>
      </VTable>
    </VDefaultsProvider>
  </div>
</template>
<style scoped>
@media (max-width: 599px) {
  .zerp-owned-table .zerp-owned-cell {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 12rem;
    min-inline-size: 0;
  }
  .zerp-owned-table .zerp-owned-field--wide {
    flex-basis: 100%;
  }
  .zerp-owned-cell > span {
    max-inline-size: 40%;
  }
  .zerp-owned-cell > section {
    flex: 1;
    min-inline-size: 0;
  }
}
.zerp-owned-selection {
  width: 1%;
  white-space: nowrap;
}
.zerp-owned-cell {
  min-inline-size: 7rem;
}
@media (min-width: 600px) {
  .zerp-compact-table.zerp-window-detail-table :deep(tbody > tr) > td {
    padding-block: 0;
  }
  .zerp-window-detail-table
    .zerp-owned-inline
    :deep(.v-input--density-compact .v-field) {
    --v-input-control-height: 32px;
  }
  .zerp-window-detail-table
    .zerp-owned-inline
    :deep(.v-field--variant-plain .v-field__append-inner) {
    align-items: center;
    padding-block: 0;
  }
  .zerp-window-detail-table .zerp-owned-inline :deep(.v-field__input) {
    flex-wrap: nowrap;
  }
  .zerp-window-detail-table .zerp-owned-inline :deep(textarea) {
    white-space: pre;
  }
  .zerp-window-detail-table .zerp-owned-inline :deep(.zerp-label-field__value) {
    max-inline-size: 14rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .zerp-owned-cell.zerp-owned-inline :deep(.v-date-input),
  .zerp-owned-cell.zerp-owned-inline :deep(input[type="datetime-local"]) {
    min-inline-size: 11rem;
  }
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
