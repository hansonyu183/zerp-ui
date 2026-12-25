<script
  setup
  lang="ts"
  generic="
    R extends object,
    T = never,
    K extends string | number = string | number
  "
>
// 渲染投影后的列表，在桌面使用表格、手机使用摘要表格，并处理行操作和报表呈现。
import {
  plainClick,
  renderedHref,
  renderedTarget,
} from "../../../../components/links";
import Feedback from "../../../../components/feedback/Feedback.vue";
import FeedbackRegion from "../../../../components/feedback/FeedbackRegion.vue";
import { VBtn, VTable } from "vuetify/components";
import { computed } from "vue";
import { useDisplay } from "vuetify";
import RowActions from "./RowActions.vue";
import type { RowAction } from "./row-action";
import {
  validateReportColumns,
  resolveReportGroups,
  validateReportSummary,
  type ReportCell,
} from "./report";
import type {
  ReportAppearance,
  ReportPresentation,
  ReportSummary,
} from "../../../../model/report";
import SummaryRow from "./SummaryRow.vue";
import type { Column, DisplayColumn, Page } from "./types";

const props = withDefaults(
  defineProps<{
    columns: readonly Column<R>[];
    result: Page<R>;
    page: number;
    pageSize: number;
    actions?: (row: R) => readonly RowAction[];
    showAllActions?: (row: R) => boolean;
    disabledActions?: (
      row: R,
      actions: readonly RowAction[],
    ) => Readonly<Partial<Record<RowAction, string>>>;
    pagingDisabled?: boolean;
    resultState?: "loading" | "success" | "failure";
    rowKey: (row: R) => K;
    summary?: ReportSummary<R>;
    presentation?: ReportPresentation<R, K>;
    cell?: (
      row: R,
      key: Extract<keyof R, string>,
      line?: number,
    ) => ReportCell<T> | undefined;
  }>(),
  { resultState: "success" },
);
const emit = defineEmits<{
  cell: [cell: ReportCell<T>];
  page: [value: number];
  action: [action: RowAction, row: R];
}>();
const { xs } = useDisplay();
const loading = computed(() => props.resultState === "loading");
const report = computed(() => {
  try {
    const fields = validateReportColumns(props.columns);
    const groups = resolveReportGroups(
      fields,
      props.result.items,
      props.rowKey,
      props.presentation,
    );
    if (props.summary) validateReportSummary(fields, props.summary);
    return { groups, error: "" };
  } catch (caught) {
    return {
      groups: [],
      error: caught instanceof Error ? caught.message : "列表呈现不正确。",
    };
  }
});
const rowStyles = computed(
  () => new Map(props.presentation?.rows.map((row) => [row.rowId, row])),
);
function presentationStyle(row: R, key?: Extract<keyof R, string>) {
  const fact = rowStyles.value.get(props.rowKey(row));
  const appearance: ReportAppearance = {
    ...fact?.appearance,
    ...(key ? fact?.cells?.[key] : undefined),
  };
  return {
    color: appearance.foreground,
    backgroundColor: appearance.background,
    fontWeight:
      appearance.bold === undefined
        ? undefined
        : appearance.bold
          ? "bold"
          : "normal",
    fontStyle:
      appearance.italic === undefined
        ? undefined
        : appearance.italic
          ? "italic"
          : "normal",
    textAlign: appearance.align,
  };
}
type Group = ReportPresentation<R, K>["groups"][number];
// 按行键定位组头和小计，同一结束行先显示内层小计。
const groupEdges = computed(() => {
  const start = new Map<K, Group[]>(),
    end = new Map<K, Group[]>();
  for (const group of report.value.groups) {
    const first = start.get(group.firstKey) ?? [];
    first.push(group);
    start.set(group.firstKey, first);
    const last = end.get(group.lastKey) ?? [];
    last.push(group);
    end.set(group.lastKey, last);
  }
  for (const list of end.values()) list.sort((a, b) => b.level - a.level);
  return { start, end };
});
function groups(row: R, start: boolean) {
  return groupEdges.value[start ? "start" : "end"].get(props.rowKey(row)) ?? [];
}
const colspan = computed(() => displayColumns.value.length);
const rowActions = computed(() =>
  props.result.items.map((row) => props.actions?.(row) ?? []),
);
const projectedActions = computed(() =>
  props.result.items.map((row, index) => {
    const links = new Map<string, RowAction>();
    const buttons = rowActions.value[index]!.filter((action) => {
      const link =
        action === "view" || action === "edit"
          ? "record"
          : action === "openVoucher"
            ? action
            : undefined;
      if (!link) return true;
      const column = props.columns.find(
        (c) =>
          !c.lines &&
          c.link === link &&
          row[c.key] != null &&
          String(row[c.key]).trim() &&
          !props.cell?.(row, c.key),
      );
      if (!column) return true;
      links.set(column.key, action);
      return false;
    });
    return { links, buttons };
  }),
);
const dataColumns = computed(() =>
  props.columns.map((column) => ({
    kind: "data" as const,
    key: `field:${column.key}`,
    column:
      xs.value && column.group
        ? { ...column, label: column.group + " " + column.label }
        : column,
  })),
);
const displayColumns = computed(() => {
  const data: DisplayColumn<R>[] = [...dataColumns.value];
  if (projectedActions.value.some((row) => row.buttons.length))
    data.splice(xs.value ? data.length : 1, 0, {
      kind: "actions",
      key: "actions",
    });
  return data;
});
function dispatch(action: RowAction, row: R) {
  if (loading.value || report.value.error) return;
  const actions = rowActions.value[props.result.items.indexOf(row)];
  if (
    actions?.includes(action) &&
    !props.disabledActions?.(row, actions)[action]
  )
    emit("action", action, row);
}
function drill(event: MouseEvent, row: R, index: number) {
  if (xs.value || loading.value || !plainClick(event)) return;
  const buttons = (event.currentTarget as HTMLElement)
    .closest("tr")!
    .querySelectorAll<HTMLButtonElement>("button[data-row-detail]");
  if (buttons.length === 1) buttons[0]!.click();
  else if (!buttons.length) {
    const actions = projectedActions.value[index]!.links;
    const action =
      actions.size === 1 ? actions.values().next().value : undefined;
    if (action) dispatch(action, row);
    else dispatch("openVoucher", row);
  }
}
function activateCell(
  event: MouseEvent | KeyboardEvent,
  row: R,
  key: Extract<keyof R, string>,
  line = 0,
) {
  if (report.value.error || !props.result.items.includes(row)) {
    event.preventDefault();
    return;
  }
  const intent = props.cell?.(row, key, line);
  if (
    !intent ||
    (intent.kind === "record" && renderedHref(event) !== intent.href) ||
    (intent.kind !== "record" && renderedTarget(event) !== intent.stamp)
  ) {
    event.preventDefault();
    return;
  }
  if (intent.kind === "record" && !plainClick(event)) return;
  event.preventDefault();
  emit("cell", intent);
}
function display(row: Partial<R>, key: Extract<keyof R, string>) {
  const value = Object.hasOwn(row, key) ? row[key] : undefined;
  return String(value ?? "—");
}
const headerGroups = computed(() => {
  const result: { label: string; span: number }[] = [];
  for (const entry of displayColumns.value) {
    const label = entry.kind === "data" ? (entry.column.group ?? "") : "";
    const last = result.at(-1);
    if (last?.label === label) last.span++;
    else result.push({ label, span: 1 });
  }
  return result.some((group) => group.label) ? result : [];
});
function cellLines(row: R, column: Column<R>, index: number) {
  const value = display(row, column.key);
  const action = projectedActions.value[index]!.links.get(column.key);
  return (column.lines ? value.split("\n") : [value]).map((text, line) => ({
    text,
    line,
    intent: props.cell?.(row, column.key, line),
    action,
  }));
}
</script>
<template>
  <div class="zerp-list" :aria-busy="loading">
    <FeedbackRegion
      ><Feedback :message="report.error" kind="error"
    /></FeedbackRegion>
    <template v-if="!report.error && (!loading || result.items.length)">
      <VTable
        :hover="!xs"
        density="compact"
        class="zerp-compact-table zerp-summary-table"
      >
        <thead v-if="!xs">
          <tr v-if="headerGroups.length">
            <th
              v-for="(group, i) in headerGroups"
              :key="i"
              :colspan="group.span"
              scope="colgroup"
              class="text-center"
            >
              {{ group.label }}
            </th>
          </tr>
          <tr>
            <th
              v-for="entry in displayColumns"
              :key="entry.key"
              scope="col"
              :class="{
                'zerp-list__actions': entry.kind === 'actions',
                'zerp-numeric': entry.kind === 'data' && entry.column.numeric,
              }"
            >
              <template v-if="entry.kind === 'actions'">操作</template>
              <template v-else>{{ entry.column.label }}</template>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <template v-for="(row, index) in result.items" :key="rowKey(row)">
            <tr
              v-for="group in groups(row, true)"
              :key="'group-start:' + group.id"
              class="zerp-report-group"
              role="row"
            >
              <th :colspan="colspan" scope="rowgroup" role="rowheader">
                {{ group.label }}{{ group.continuedBefore ? "（续）" : "" }}
              </th>
            </tr>
            <tr
              :data-record-key="String(rowKey(row))"
              role="row"
              :aria-label="xs ? `记录 ${index + 1}` : undefined"
              :style="presentationStyle(row)"
            >
              <td
                v-for="entry in xs && !projectedActions[index]!.buttons.length
                  ? dataColumns
                  : displayColumns"
                role="cell"
                :key="entry.key"
                @dblclick.self="
                  entry.kind === 'data' && drill($event, row, index)
                "
                :data-label="
                  entry.kind === 'data' ? entry.column.label : '操作'
                "
                :class="{
                  'zerp-list__actions': entry.kind === 'actions',
                  'zerp-numeric': entry.kind === 'data' && entry.column.numeric,
                }"
                :style="
                  entry.kind === 'data'
                    ? presentationStyle(row, entry.column.key)
                    : undefined
                "
              >
                <RowActions
                  v-if="entry.kind === 'actions'"
                  :actions="projectedActions[index]!.buttons"
                  :show-all="showAllActions?.(row)"
                  :reasons="disabledActions?.(row, rowActions[index]!)"
                  :busy="loading"
                  @action="dispatch($event, row)"
                />
                <template v-else>
                  <span v-if="xs" class="zerp-summary-label">{{
                    entry.column.label
                  }}</span>
                  <template
                    v-for="{ intent, action, text, line } in cellLines(
                      row,
                      entry.column,
                      index,
                    )"
                    :key="line"
                    ><br v-if="line" />
                    <a
                      v-if="intent?.kind === 'record'"
                      class="zerp-cell-link"
                      :href="intent.href"
                      :aria-label="intent.label"
                      @click="activateCell($event, row, entry.column.key, line)"
                      >{{ text }}</a
                    >
                    <button
                      v-else-if="intent"
                      class="zerp-cell-link"
                      type="button"
                      :aria-label="intent.label"
                      :data-target="intent.stamp"
                      :data-row-detail="intent.rowDetail || undefined"
                      @click="activateCell($event, row, entry.column.key, line)"
                    >
                      {{ text }}
                    </button>
                    <button
                      v-else-if="action"
                      type="button"
                      class="zerp-cell-link"
                      :data-row-action="action"
                      :disabled="
                        loading ||
                        !!disabledActions?.(row, rowActions[index]!)[action]
                      "
                      @click="dispatch(action, row)"
                    >
                      {{ text }}
                    </button>
                    <template v-else>{{ text }}</template>
                  </template>
                </template>
              </td>
            </tr>
            <SummaryRow
              v-for="group in groups(row, false)"
              :key="'group-end:' + group.id"
              class="zerp-report-group-summary"
              :columns="displayColumns"
              :mobile="xs"
              :summary="group.summary"
              :continued="group.continuedAfter"
            />
          </template>
        </tbody>
        <tfoot v-if="summary" :aria-label="summary.caption" role="rowgroup">
          <SummaryRow
            :columns="displayColumns"
            :mobile="xs"
            :summary="summary"
          />
        </tfoot>
      </VTable>
      <p v-if="resultState === 'success' && !result.items.length">暂无记录</p>
      <nav
        v-if="
          result.items.length ||
          (resultState === 'success' && page > 1 && result.total > 0)
        "
        aria-label="分页"
      >
        <VBtn
          type="button"
          :disabled="page <= 1 || loading || pagingDisabled"
          @click="emit('page', page - 1)"
        >
          上一页</VBtn
        ><span
          >第 {{ page }} 页 /
          {{ Math.max(1, Math.ceil(result.total / pageSize)) }} 页 · 共
          {{ result.total }} 条</span
        >
        <VBtn
          type="button"
          :disabled="
            pagingDisabled || loading || page * pageSize >= result.total
          "
          @click="emit('page', page + 1)"
        >
          下一页
        </VBtn>
      </nav>
    </template>
  </div>
</template>
