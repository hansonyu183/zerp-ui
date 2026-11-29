<script setup lang="ts">
import { VAutocomplete, VBtn, VListItem } from "vuetify/components";
import { computed, ref, shallowRef, watch, onBeforeUnmount, useId } from "vue";
import FieldFeedback from "./FieldFeedback.vue";
import { referenceLabel } from "./model-format";
import type {
  ReferenceValue,
  SelectOption,
  ReferenceColumn,
  ReferenceField,
  ReferencePage,
  TableOption,
} from "../../model/business-model";
import type { ReferenceAdapter } from "./reference-directory";
import {
  readReferenceDirectory,
  clearReferenceDirectory,
} from "./reference-directory";
const props = defineProps<{
  adapter: ReferenceAdapter;
  options: readonly TreeValue[];
  modelValue: ReferenceValue | readonly ReferenceValue[] | null;
  scope: string;
  label: string;
  multiple?: boolean;
  required?: boolean;
  tree?: boolean;
  columns?: readonly ReferenceColumn[];
  searchCandidates?: ReferenceField["search"];
  disabled?: boolean;
  disabledReason?: string;
}>();
const emit = defineEmits<{
  "update:modelValue": [
    value: ReferenceValue | readonly ReferenceValue[] | null,
  ];
}>();
const disabled = computed(() => props.disabled || !!props.disabledReason);
const feedbackId = `${useId()}-reference-feedback`;
const focused = ref(false);
const feedback = computed(() =>
  [error.value || props.disabledReason].filter(
    (text): text is string => !!text,
  ),
);
const open = ref(false),
  search = ref(""),
  keyword = ref(""),
  page = ref(1),
  busy = ref(false),
  error = ref("");
type TreeValue = ReferenceValue & {
  selectable?: boolean;
  children?: readonly TreeValue[];
  depth?: number;
  cells?: TableOption["cells"];
};
const pageSize = 20;
const remote = shallowRef<ReferencePage<SelectOption>>();
const refresh = ref(0);
const pendingInput = ref(false);
const previousScopeOptions = shallowRef<readonly TreeValue[]>();
const candidates = computed<readonly TreeValue[]>(() =>
  props.options === previousScopeOptions.value ? [] : props.options,
);
const expanded = ref(new Set<string>());
const selected = computed<readonly ReferenceValue[]>(() =>
  Array.isArray(props.modelValue)
    ? props.modelValue
    : props.modelValue
      ? [props.modelValue as ReferenceValue]
      : [],
);
const filtered = computed(() => {
  const text = keyword.value.toLocaleLowerCase();
  const extraColumns = props.columns?.filter(
    ({ key }) => key !== "id" && key !== "name",
  );
  const match = (node: TreeValue) =>
    [
      node.id,
      node.name,
      ...(extraColumns?.map(({ key }) => node.cells?.[key]) ?? []),
    ].some((part) =>
      String(part ?? "")
        .toLocaleLowerCase()
        .includes(text),
    );
  if (!props.tree)
    return text ? candidates.value.filter(match) : candidates.value;
  const matches = (node: TreeValue): boolean =>
    match(node) || !!node.children?.some(matches);
  const result: TreeValue[] = [];
  function visit(
    nodes: readonly TreeValue[],
    depth: number,
    inherited = false,
  ) {
    for (const node of nodes) {
      const ownMatch = !!text && match(node);
      if (text && !inherited && !ownMatch && !node.children?.some(matches))
        continue;
      result.push({ ...node, depth });
      if (node.children && (text || expanded.value.has(node.id)))
        visit(node.children, depth + 1, inherited || ownMatch);
    }
  }
  visit(candidates.value, 0);
  return result;
});
function cell(option: TreeValue, key: string) {
  if (key === "id") return option.id;
  if (key === "name") return option.name;
  return option.cells?.[key];
}
function toggle(id: string) {
  const next = new Set(expanded.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expanded.value = next;
}
const items = computed(() => {
  const result: TreeValue[] = props.searchCandidates
    ? [...((!pendingInput.value && remote.value?.options) || [])]
    : filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize);
  for (const value of selected.value)
    if (!result.some((item) => item.id === value.id))
      result.push({ ...value, selectable: false });
  return result;
});
const total = computed(() =>
  props.searchCandidates ? (remote.value?.total ?? 0) : filtered.value.length,
);
const gridStyle = computed(() => ({
  "--zerp-candidate-columns": props.columns?.length,
}));
let version = 0,
  active = true;
let release: (() => void) | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
watch(search, (value) => {
  clearTimeout(timer);
  if (
    !props.multiple &&
    selected.value.some(
      (item) => referenceLabel(item) === value || item.id === value,
    )
  ) {
    pendingInput.value = false;
    keyword.value = "";
    page.value = 1;
    return;
  }
  const term = value.trim();
  if (term === keyword.value) {
    pendingInput.value = false;
    return;
  }
  pendingInput.value = !!props.searchCandidates;
  timer = setTimeout(() => {
    keyword.value = term;
    page.value = 1;
    pendingInput.value = false;
  }, 150);
});
async function load() {
  if (disabled.value) return;
  if (props.searchCandidates) {
    if (open.value) refresh.value++;
    else open.value = true;
    return;
  }
  const request = ++version;
  const current = () => active && request === version;
  error.value = "";
  let lease: ReturnType<typeof readReferenceDirectory>;
  try {
    lease = readReferenceDirectory(props.adapter, props.scope);
    if (!lease) return;
    // 先取得新租约，避免重开同一选单时释放仍进行中的读取。
    release?.();
    if (current()) {
      release = lease.release;
      if (lease.pending) busy.value = true;
    } else {
      lease.release();
    }
    if (lease.pending) await lease.pending;
    if (current()) previousScopeOptions.value = undefined;
  } catch (cause) {
    if (current())
      error.value =
        cause instanceof Error ? cause.message : "操作失败，请重试。";
  } finally {
    lease?.release();
    if (current()) busy.value = false;
  }
}
watch(open, (value) => {
  if (value && !props.searchCandidates) void load();
});
watch(
  () =>
    [
      open.value,
      props.searchCandidates,
      keyword.value,
      page.value,
      refresh.value,
      disabled.value,
      pendingInput.value,
    ] as const,
  async (
    [isOpen, searchCandidates, keyword, page, , disabled, pendingInput],
    _,
    onCleanup,
  ) => {
    if (!searchCandidates) {
      remote.value = undefined;
      return;
    }
    if (!isOpen || disabled || pendingInput) {
      busy.value = isOpen && !disabled && pendingInput;
      remote.value = undefined;
      return;
    }
    let current = true;
    onCleanup(() => {
      current = false;
    });
    busy.value = true;
    error.value = "";
    try {
      const result = await searchCandidates({ keyword, page, pageSize });
      if (current) remote.value = result;
    } catch (cause) {
      if (current) {
        remote.value = undefined;
        error.value =
          cause instanceof Error ? cause.message : "操作失败，请重试。";
      }
    } finally {
      if (current) busy.value = false;
    }
  },
  { flush: "post" },
);
watch(disabled, (value) => {
  if (value) open.value = false;
});
watch(
  () =>
    [
      props.scope,
      props.adapter.directory,
      props.adapter.scopeKey ?? "",
      props.options,
    ] as const,
  (value, previous) => {
    if (value.slice(0, 3).every((item, index) => item === previous[index])) {
      if (value[3] !== previous[3]) previousScopeOptions.value = undefined;
      return;
    }
    version++;
    release?.();
    clearReferenceDirectory(previous[1], previous[0], previous[2]);
    open.value = false;
    previousScopeOptions.value =
      value[3] === previous[3] ? previous[3] : undefined;
    expanded.value = new Set();
    clearTimeout(timer);
    pendingInput.value = false;
    busy.value = false;
    error.value = "";
    search.value = keyword.value = "";
    page.value = 1;
  },
);
function choose(value: ReferenceValue | readonly ReferenceValue[] | null) {
  if (disabled.value) return;
  const values = Array.isArray(value) ? value : value ? [value] : [];
  if (
    values.some(
      (item) =>
        !selected.value.some((previous) => previous.id === item.id) &&
        ((props.searchCandidates && busy.value) ||
          !items.value.some(
            (candidate) =>
              candidate.id === item.id && candidate.selectable !== false,
          )),
    )
  )
    return;
  emit("update:modelValue", value);
  if (!props.multiple) open.value = false;
}
onBeforeUnmount(() => {
  active = false;
  version++;
  release?.();
  clearTimeout(timer);
});
</script>
<template>
  <div class="zerp-reference-field">
    <VAutocomplete
      v-model:menu="open"
      v-model:search="search"
      class="zerp-reference"
      :label="label"
      :aria-label="label"
      :model-value="modelValue"
      :items="items"
      :item-title="referenceLabel"
      item-value="id"
      :item-props="
        (item) => ({
          disabled:
            (!!searchCandidates && busy) ||
            (item.selectable === false && !(tree && item.children?.length)),
        })
      "
      return-object
      no-filter
      :multiple="multiple"
      :required="required"
      :chips="multiple"
      :closable-chips="multiple"
      clearable
      :disabled="disabled"
      :loading="busy"
      :error="!!error"
      hide-details
      :aria-describedby="feedback.length ? feedbackId : undefined"
      @update:focused="focused = $event"
      :aria-invalid="error ? 'true' : undefined"
      :menu-props="{ maxHeight: 360 }"
      @click:control="open = !disabled"
      @update:model-value="choose"
    >
      <template v-if="columns?.length" #prepend-item>
        <div
          class="zerp-candidate-grid zerp-candidate-heading"
          :style="gridStyle"
        >
          <span v-for="column in columns" :key="column.key">{{
            column.label
          }}</span>
        </div>
      </template>
      <template v-if="columns?.length" #item="{ item, props: itemProps }">
        <VListItem
          v-bind="itemProps"
          :title="undefined"
          :aria-label="
            columns
              .map(
                (column) => `${column.label} ${cell(item, column.key) ?? ''}`,
              )
              .join('，')
          "
        >
          <template #title>
            <div class="zerp-candidate-grid" :style="gridStyle">
              <span v-for="column in columns" :key="column.key">{{
                cell(item, column.key)
              }}</span>
            </div>
          </template>
        </VListItem>
      </template>
      <template v-else-if="tree" #item="{ item, props: itemProps }">
        <VListItem
          v-bind="itemProps"
          :title="undefined"
          class="zerp-reference-tree-item"
        >
          <template #title>
            <span
              :style="{ paddingInlineStart: `${(item.depth ?? 0) * 16}px` }"
            >
              <VBtn
                v-if="item.children?.length"
                size="small"
                variant="text"
                :aria-label="`${expanded.has(item.id) ? '收起' : '展开'}${referenceLabel(item)}`"
                :aria-expanded="!!keyword || expanded.has(item.id)"
                :icon="expanded.has(item.id) || keyword ? '$expand' : '$next'"
                @click.stop="toggle(item.id)"
              />
              {{ referenceLabel(item) }}
            </span>
          </template>
        </VListItem>
      </template>
      <template #append-item>
        <VListItem
          v-if="total > pageSize || page > 1"
          class="zerp-reference-pagination"
        >
          <VBtn :disabled="page === 1 || busy" @click.stop="page--"
            >上一页引用</VBtn
          >
          <span aria-label="引用当前页">{{ page }}</span>
          <VBtn
            :disabled="page * pageSize >= total || busy"
            @click.stop="page++"
            >下一页引用</VBtn
          >
        </VListItem>
      </template>
      <template #append-inner>
        <span class="zerp-reference-feedback" @click.stop @mousedown.stop>
          <FieldFeedback
            :id="feedbackId"
            :label="label"
            :messages="feedback"
            :focused="focused"
          >
            <template #actions
              ><VBtn v-if="error" :disabled="busy" @click.stop="load"
                >重试引用</VBtn
              ></template
            >
          </FieldFeedback>
        </span>
      </template>
    </VAutocomplete>
  </div>
</template>

<style scoped>
.zerp-candidate-grid {
  display: grid;
  grid-template-columns: repeat(var(--zerp-candidate-columns), minmax(0, 1fr));
  gap: 8px;
  white-space: normal;
  overflow-wrap: anywhere;
}
.zerp-candidate-heading {
  padding: 4px 16px;
  font-weight: 600;
}
</style>
