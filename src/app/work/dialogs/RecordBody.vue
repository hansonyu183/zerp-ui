<script setup lang="ts">
import { nodeType } from "../../../model/node-type";
import {
  computed,
  nextTick,
  provide,
  ref,
  shallowRef,
  useId,
  watch,
} from "vue";
import { useDisplay } from "vuetify";
import { VBtn, VTab, VTabs } from "vuetify/components";
import { independent, readable, writable } from "../../nodes";

import { formatVoucherAmount } from "../../../components/forms/model-format";
import Node from "../../../components/nodes/Node.vue";
import { recordRowEditor } from "../../../components/nodes/record-rows";
import type {
  CollectionTarget,
  Node as ModelNode,
  ObjectNode,
  RecordsNode,
} from "../../../model/business-model";
import { targetHref } from "../work-router";

const props = defineProps<{
  record: ObjectNode;
  readOnly: boolean;
  save: (node: ObjectNode) => Promise<void>;
}>();
const { xs } = useDisplay();
const voucher = computed(() =>
  props.record.family === "voucher" ? props.record : undefined,
);
const emit = defineEmits<{
  visit: [target: CollectionTarget];
  rowEditing: [editing: boolean];
}>();
const selected = ref<string>();
const parentKey = ref<string>();
type RowEdit = {
  group: RecordsNode;
  row: ObjectNode;
  trigger: HTMLElement;
  readOnly: boolean;
  scroll: number;
};
const edits = shallowRef<RowEdit[]>([]);
const rowEdit = computed(() => edits.value.at(-1));
watch(
  () => !!rowEdit.value,
  (editing) => emit("rowEditing", editing),
);
watch(
  () =>
    edits.value.findIndex(
      ({ group, row }) =>
        !readable(group) || !readable(row) || !group.items.includes(row),
    ),
  (invalid) => {
    if (invalid >= 0) edits.value = edits.value.slice(0, invalid);
  },
);
const panel = ref<HTMLElement>();
const tabId = useId();
const keyOf = (row: ObjectNode) => row.identity ?? row.key;
const rootMembers = computed<ModelNode[]>(() =>
  props.record.members.filter(readable),
);
const header = computed(() => voucher.value?.members[0]);
const details = computed(() =>
  rootMembers.value.find(
    (node): node is RecordsNode =>
      node[nodeType] === "records" && node.voucherRole === "details",
  ),
);
const isGroup = (node: ModelNode): node is ObjectNode | RecordsNode =>
  node[nodeType] === "object" || node[nodeType] === "records";
const direct = computed(() =>
  rootMembers.value.filter((node) => !isGroup(node)),
);
const parents = computed(() =>
  (details.value?.items.filter(readable) ?? []).flatMap((row) => {
    const members: ModelNode[] = row.members;
    const group = members.find(
      (node): node is RecordsNode =>
        node[nodeType] === "records" &&
        node.voucherRole === "subdetails" &&
        readable(node),
    );
    return group ? [{ row, group }] : [];
  }),
);
const parent = computed(
  () =>
    parents.value.find(({ row }) => keyOf(row) === parentKey.value) ??
    parents.value[0],
);
const childTab = computed(() => parents.value[0]?.group);

const showDirectAbove = computed(
  () =>
    !!voucher.value && (!xs.value || !header.value || !readable(header.value)),
);
type Tab = { key: string; label: ModelNode["label"] } & (
  | {
      kind: "fields";
      fields: ModelNode[];
      owner?: ObjectNode;
      totals?: boolean;
    }
  | { kind: "group"; node: ObjectNode | RecordsNode }
  | { kind: "child" }
);
const tabs = computed<Tab[]>(() => {
  const sections: Tab[] = [];
  if (!voucher.value && direct.value.length)
    sections.push({
      key: "fields",
      label: "基本信息",
      kind: "fields",
      fields: direct.value,
    });
  for (const node of rootMembers.value.filter(isGroup)) {
    const heading = node === header.value;
    const key = "group:" + node.key;
    if (
      node[nodeType] === "object" &&
      (heading || (xs.value && voucher.value && node.voucherRole === "tail"))
    ) {
      sections.push({
        key,
        label: node.label,
        kind: "fields",
        owner: node,
        totals: heading,
        fields:
          heading && !showDirectAbove.value
            ? [...node.members, ...direct.value]
            : node.members,
      });
    } else {
      sections.push({ key, label: node.label, kind: "group", node });
    }
    if (node === details.value && childTab.value)
      sections.push({
        key: "subdetails:" + childTab.value.key,
        label: childTab.value.label,
        kind: "child",
      });
  }
  return sections;
});
const visited = ref(new Set<string>());
const scrollPositions = new Map<string, number>();
watch(
  selected,
  async (key, previous) => {
    if (previous && panel.value)
      scrollPositions.set(previous, panel.value.scrollTop);
    if (key) visited.value.add(key);
    await nextTick();
    if (panel.value && selected.value === key)
      panel.value.scrollTop = scrollPositions.get(key ?? "") ?? 0;
  },
  { flush: "sync" },
);
watch(
  tabs,
  (value) => {
    if (!value.some((tab) => tab.key === selected.value)) {
      edits.value = [];
      selected.value = value[0]?.key;
    }
  },
  { immediate: true },
);
const totals = computed(() => voucher.value?.totals);
function renderInRow(group: RecordsNode, node: ModelNode) {
  return (
    readable(node) &&
    !(
      group === details.value &&
      node[nodeType] === "records" &&
      node.voucherRole === "subdetails"
    )
  );
}
function wideField(node: ModelNode) {
  return (
    ["longText", "interactions", "output", "records", "object"].includes(
      node[nodeType],
    ) ||
    (node[nodeType] === "text" &&
      (props.readOnly || node.readOnly) &&
      node.value.length > 80)
  );
}
async function editRow(
  group: RecordsNode,
  row: ObjectNode,
  trigger: HTMLElement,
  readOnly: boolean,
  fieldKey?: string,
) {
  edits.value = [
    ...edits.value,
    { group, row, trigger, readOnly, scroll: panel.value?.scrollTop ?? 0 },
  ];
  await nextTick();
  const target = fieldKey
    ? panel.value?.lastElementChild?.querySelector<HTMLElement>(
        `[data-row-field="${CSS.escape(fieldKey)}"]`,
      )
    : undefined;
  (target ?? panel.value)?.focus({ preventScroll: true });
  if (target) target.scrollIntoView({ block: "nearest" });
  else if (panel.value) panel.value.scrollTop = 0;
}
provide(recordRowEditor, { open: editRow, mobile: xs });

async function returnToRows() {
  const edit = rowEdit.value;
  if (!edit) return;
  edits.value = edits.value.slice(0, -1);
  await nextTick();
  if (panel.value) panel.value.scrollTop = edit.scroll;
  (edit.trigger.isConnected ? edit.trigger : panel.value)?.focus({
    preventScroll: true,
  });
}
</script>

<template>
  <div class="zerp-record-sections">
    <VTabs
      v-if="!rowEdit && tabs.length > 1"
      v-model="selected"
      class="zerp-record-tabs"
      :aria-label="voucher ? '单据区块' : '记录区块'"
      density="compact"
      show-arrows
    >
      <VTab
        v-for="tab in tabs"
        :key="tab.key"
        :value="tab.key"
        :id="tabId + '-tab-' + tab.key"
        :aria-controls="tabId + '-panel-' + tab.key"
        @focus="selected = tab.key"
        >{{ tab.label }}</VTab
      >
    </VTabs>
    <div ref="panel" class="zerp-record-panel" tabindex="-1">
      <div v-show="!rowEdit">
        <div
          v-if="showDirectAbove && direct.length"
          class="zerp-record-fields zerp-record-fields--above"
          :class="{ 'zerp-record-fields--short': direct.length <= 3 }"
        >
          <Node
            v-for="field in direct"
            :key="field.key"
            :node="field"
            :class="{ 'zerp-record-field-wide': wideField(field) }"
            :read-only="readOnly"
            :target-href="targetHref"
            @visit="emit('visit', $event)"
          />
        </div>
        <template v-for="tab in tabs" :key="tab.key">
          <div
            v-if="visited.has(tab.key)"
            v-show="selected === tab.key"
            :id="tabId + '-panel-' + tab.key"
            :role="tabs.length > 1 ? 'tabpanel' : undefined"
            :aria-labelledby="
              tabs.length > 1 ? tabId + '-tab-' + tab.key : undefined
            "
          >
            <template v-if="tab.kind === 'fields'">
              <div
                class="zerp-record-fields"
                :class="{
                  'zerp-record-fields--short':
                    !xs && !tab.owner && tab.fields.length <= 3,
                }"
              >
                <Node
                  v-for="field in tab.fields"
                  :key="field.key"
                  :node="field"
                  :class="{ 'zerp-record-field-wide': wideField(field) }"
                  :read-only="readOnly || (!!tab.owner && !writable(tab.owner))"
                  :target-href="targetHref"
                  @visit="emit('visit', $event)"
                />
              </div>
              <dl
                v-if="
                  tab.totals && (totals?.quantities?.length || totals?.amount)
                "
                class="zerp-voucher-totals"
              >
                <template v-if="totals.quantities?.length">
                  <dt>数量合计</dt>
                  <dd>
                    <span
                      v-for="quantity in totals.quantities"
                      :key="quantity.unit"
                      >{{ quantity.value }} {{ quantity.unit }}</span
                    >
                  </dd>
                </template>
                <template v-if="totals.amount">
                  <dt>金额合计</dt>
                  <dd>
                    {{
                      formatVoucherAmount(
                        totals.amount.value,
                        totals.amount.currency,
                      )
                    }}
                  </dd>
                </template>
              </dl>
            </template>
            <template v-else-if="tab.kind === 'child' && parent">
              <label>
                所属主明细
                <select
                  :value="keyOf(parent.row)"
                  @change="
                    parentKey = ($event.target as HTMLSelectElement).value
                  "
                >
                  <option
                    v-for="entry in parents"
                    :key="keyOf(entry.row)"
                    :value="keyOf(entry.row)"
                  >
                    {{ entry.row.label }}
                  </option>
                </select>
              </label>
              <Node
                :node="parent.group"
                :read-only="readOnly"
                :target-href="targetHref"
                @visit="emit('visit', $event)"
              />
            </template>
            <Node
              v-else-if="tab.kind === 'group'"
              :node="tab.node"
              :read-only="independent(tab.node) ? false : readOnly"
              :save="save"
              :target-href="targetHref"
              @visit="emit('visit', $event)"
            />
          </div>
        </template>
      </div>
      <div
        v-for="(edit, index) in edits"
        v-show="edit === rowEdit"
        :key="keyOf(edit.row) + ':' + index"
      >
        <h3>{{ edit.row.label }}</h3>
        <div class="zerp-record-fields">
          <Node
            v-for="field in edit.row.members.filter((field) =>
              renderInRow(edit.group, field),
            )"
            :key="field.key"
            :node="field"
            :data-row-field="field.key"
            tabindex="-1"
            :class="{ 'zerp-record-field-wide': wideField(field) }"
            :read-only="readOnly || edit.readOnly || !writable(edit.row)"
            :target-href="targetHref"
            @visit="emit('visit', $event)"
          />
        </div>
      </div>
    </div>
    <div v-if="rowEdit" class="zerp-record-footer">
      <VBtn variant="text" @click="returnToRows">返回</VBtn>
      <VBtn
        v-if="!readOnly && !rowEdit.readOnly && writable(rowEdit.row)"
        color="primary"
        @click="returnToRows"
        >完成</VBtn
      >
    </div>
  </div>
</template>

<style scoped>
.zerp-record-sections {
  display: flex;
  flex-direction: column;
  min-block-size: 0;
  flex: 1;
}
.zerp-record-tabs {
  flex: none;
  --v-tabs-height: max(36px, var(--zerp-control-size));
}
.zerp-record-panel {
  min-block-size: 0;
  overflow: auto;
  flex: 1 1 auto;
  container-type: inline-size;
  overscroll-behavior: contain;
  padding: 12px 16px;
}
.zerp-record-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.zerp-record-field-wide {
  grid-column: 1 / -1;
}
@container (max-width: 305px) {
  .zerp-record-fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
@container (min-width: 800px) {
  .zerp-record-fields {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.zerp-record-fields--short {
  grid-template-columns: minmax(0, 1fr);
}
.zerp-record-fields--above {
  margin-block-end: 12px;
}
.zerp-record-panel :deep(.v-input--density-compact .v-field) {
  --v-input-control-height: 44px;
}
@media (max-width: 599px) {
  .zerp-record-panel :deep(.zerp-field-error) {
    --zerp-control-size: 44px;
  }
  .zerp-record-panel
    :deep(.zerp-field-error:not(.zerp-reference-feedback .zerp-field-error)) {
    top: 0;
  }
  .zerp-record-panel :deep(.zerp-field-error::before) {
    content: "";
    position: absolute;
    inset: -2px;
  }
}
.zerp-voucher-totals {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 12px;
  margin-block-start: 12px;
}
.zerp-voucher-totals dd {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin: 0;
}
</style>
