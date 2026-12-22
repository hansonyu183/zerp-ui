<script setup lang="ts" generic="R extends object">
import { computed } from "vue";
import type { ReportSummary } from "../../../../model/report";
import type { DisplayColumn } from "./types";

const props = defineProps<{
  columns: readonly DisplayColumn<R>[];
  summary: ReportSummary<R>;
  mobile: boolean;
  continued?: boolean;
}>();

// Desktop retains empty cells for column alignment; mobile only needs populated fields.
const cells = computed(() =>
  props.columns.flatMap((entry) => {
    const column = entry.kind === "data" ? entry.column : undefined;
    const values = props.summary.values;
    const value =
      column && Object.hasOwn(values, column.key)
        ? values[column.key]
        : undefined;
    if (props.mobile && (value == null || value === "")) return [];
    return [
      { key: entry.key, label: column?.label, numeric: column?.numeric, value },
    ];
  }),
);
const caption = computed(
  () => props.summary.caption + (props.continued ? "（续）" : ""),
);
</script>

<template>
  <tr role="row" class="zerp-summary-row">
    <th v-if="mobile" scope="row" role="rowheader">{{ caption }}</th>
    <td
      v-for="(cell, index) in cells"
      :key="cell.key"
      role="cell"
      :data-label="cell.label"
      :class="{ 'zerp-numeric': cell.numeric }"
    >
      <span v-if="mobile" class="zerp-summary-label">{{ cell.label }}</span>
      <span v-else-if="index === 0" class="zerp-summary-caption">{{
        caption
      }}</span
      >{{ cell.value }}
    </td>
  </tr>
</template>
