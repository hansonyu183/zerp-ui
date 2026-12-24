<script setup lang="ts">
import {
  computed,
  ref,
  useTemplateRef,
  type ComponentPublicInstance,
} from "vue";
import { useDisplay } from "vuetify";
import { VBtn, VList, VListItem, VMenu } from "vuetify/components";
import type {
  CollectionTarget,
  VoucherChild,
} from "../../../model/business-model";
import { nodeOperations } from "../../../model/operations";
import { labels } from "../../../components/nodes/operation-labels";
import { available, readable } from "../../nodes";
import { runOperation } from "../../node-actions";
import ModelFeedback from "../../ModelFeedback.vue";
import TemplatePrint from "../TemplatePrint.vue";
import RecordDialog from "./RecordDialog.vue";
import RecordBody from "./RecordBody.vue";
import NodeActions from "../../../components/nodes/NodeActions.vue";
import type { RecordWindow, RecordWindowsState } from "./record-windows";

const props = defineProps<{
  entry: RecordWindow;
  windows: RecordWindowsState;
  show: boolean;
  background: boolean;
  blocked: boolean;
  locked: boolean;
  readOnly: boolean;
}>();
const emit = defineEmits<{ visit: [target: CollectionTarget] }>();
const { xs } = useDisplay();
const record = computed(() => props.entry.record);
const voucher = computed(() =>
  record.value.family === "voucher" ? record.value : undefined,
);
const mobileVoucher = computed(() => xs.value && !!voucher.value);
const title = computed(() =>
  props.entry.collection.draft === record.value && !voucher.value
    ? "新增"
    : record.value.label,
);
const rowEditing = ref(false);
const showActions = computed(
  () =>
    !rowEditing.value &&
    !props.entry.print &&
    props.entry.baseline !== "failed",
);
const childTrigger = useTemplateRef<ComponentPublicInstance>("childTrigger");
const closeBlocked = computed(
  () => props.blocked || props.windows.managementLocked(props.entry),
);
const busy = computed(() => props.locked || closeBlocked.value);
const editing = computed(
  () =>
    !props.readOnly &&
    !record.value.readOnly &&
    !!record.value.operations.update,
);
const children = computed(
  () =>
    voucher.value?.children?.filter(
      (child) => !child.create.disabled && readable(child.collection),
    ) ?? [],
);
const forward = computed(() => {
  const action = voucher.value?.forwardAction;
  return action && available(record.value, action) ? action : undefined;
});
const forwardNames = ["submit", "send", "approve"];
const overflow = computed(() =>
  Object.keys(nodeOperations(record.value)).filter(
    (action) =>
      action !== "update" &&
      !forwardNames.includes(action) &&
      available(record.value, action),
  ),
);
function returnFocus() {
  const front = props.windows.foreground.value;
  return !front || front === props.entry.parent
    ? (props.entry.focus?.() ?? null)
    : null;
}
async function run(action: string) {
  if (busy.value || props.background) return;
  if (
    [
      ...forwardNames,
      "withdraw",
      "unapprove",
      "complete",
      "uncomplete",
      "void",
      "unvoid",
    ].includes(action)
  )
    return props.windows.save(props.entry, record.value, action);
  const completed = await runOperation(record.value, action);
  if (mobileVoucher.value && action === "delete" && completed)
    props.windows.close(props.entry);
}
async function create(target?: VoucherChild | "copy") {
  if (busy.value || props.background) return;
  await props.windows.createRecord(
    props.entry,
    target === "copy"
      ? { copy: true }
      : { child: target, trigger: childTrigger.value?.$el },
  );
}
</script>

<template>
  <RecordDialog
    :show="show"
    :background="background"
    workspace
    :title="title"
    :close-label="mobileVoucher ? '关闭单据窗口' : '关闭'"
    :blocked="closeBlocked"
    :form-locked="locked || blocked"
    :reading="entry.baseline === 'loading'"
    :return-focus="returnFocus"
    :level="entry.level"
    :cascade="entry.cascade"
    :position="entry.position"
    @update:position="entry.position = $event"
    @activate="windows.activate(entry)"
    @minimize="windows.minimize(entry)"
    @close="windows.requestClose(entry)"
  >
    <template v-if="mobileVoucher && voucher?.status" #title-status>
      <span class="zerp-voucher-heading-status" role="status">{{
        voucher.status
      }}</span>
    </template>
    <template v-if="mobileVoucher && voucher?.number" #title-details>
      <div class="zerp-voucher-heading-number">{{ voucher.number }}</div>
    </template>
    <template #actions>
      <template
        v-if="
          showActions &&
          entry.collection.draft !== record &&
          available(entry.collection, 'create')
        "
      >
        <VBtn
          class="zerp-record-create"
          icon="mdi-plus"
          variant="text"
          aria-label="新增"
          title="新增"
          :disabled="busy"
          @click="create()"
        />
        <VBtn
          v-if="entry.collection.operations.create?.copy"
          icon="mdi-content-copy"
          variant="text"
          aria-label="复制新增"
          title="复制新增"
          :disabled="busy"
          @click="create('copy')"
        />
      </template>
      <VBtn
        icon="mdi-chevron-left"
        variant="text"
        :aria-label="voucher ? '上一单' : '上一项'"
        :disabled="busy || !windows.adjacent(entry, -1)"
        @click="windows.move(entry, -1)"
      />
      <VBtn
        icon="mdi-chevron-right"
        variant="text"
        :aria-label="voucher ? '下一单' : '下一项'"
        :disabled="busy || !windows.adjacent(entry, 1)"
        @click="windows.move(entry, 1)"
      />

      <TemplatePrint
        v-if="mobileVoucher || (!locked && entry.collection.draft !== record)"
        :key="entry.printKey"
        :collection="entry.collection"
        :record="record"
        :disabled="busy"
        :auto-open="entry.print"
        :button-label="mobileVoucher ? '打印' : '单条打印'"
      />
    </template>
    <VBtn
      v-if="entry.baseline === 'failed'"
      variant="text"
      @click="windows.retry(entry)"
      >重试读取</VBtn
    >
    <RecordBody
      v-else
      :record="record"
      :show="show"
      :inert="locked || undefined"
      :save="(node) => windows.save(entry, node)"
      :read-only="readOnly || locked"
      @visit="emit('visit', $event)"
      @row-editing="rowEditing = $event"
    />
    <template v-if="showActions" #footer>
      <div class="zerp-record-footer">
        <template v-if="mobileVoucher">
          <VBtn
            v-if="editing && available(record, 'update')"
            variant="outlined"
            :disabled="busy"
            @click="windows.save(entry, record)"
            >保存</VBtn
          >
          <VBtn
            v-if="forward"
            color="primary"
            :disabled="busy"
            @click="run(forward)"
            >{{
              forward === "send"
                ? "送审"
                : forward === "approve"
                  ? "审核"
                  : labels[forward]
            }}</VBtn
          >
          <VMenu v-if="children.length">
            <template #activator="{ props: activator }"
              ><VBtn
                ref="childTrigger"
                v-bind="activator"
                variant="text"
                :disabled="busy"
                >创建下级</VBtn
              ></template
            >
            <VList
              ><VListItem
                v-for="child in children"
                :key="child.key"
                :title="child.label"
                @click="create(child)"
            /></VList>
          </VMenu>
          <VMenu v-if="overflow.length">
            <template #activator="{ props: activator }"
              ><VBtn
                v-bind="activator"
                variant="text"
                aria-label="更多单据操作"
                :disabled="busy"
                >…</VBtn
              ></template
            >
            <VList
              ><VListItem
                v-for="action in overflow"
                :key="action"
                :title="labels[action]"
                @click="run(action)"
            /></VList>
          </VMenu>
        </template>
        <NodeActions
          v-else
          :node="record"
          :read-only="readOnly"
          :editing="editing"
          :voucher-action="voucher ? run : undefined"
          :save="(node) => windows.save(entry, node)"
        />
      </div>
    </template>
    <template #feedback
      ><ModelFeedback
        :target="record"
        :blocked="editing && !available(record, 'update')"
    /></template>
  </RecordDialog>
</template>

<style scoped>
.zerp-voucher-heading-number,
.zerp-voucher-heading-status {
  font-size: 12px;
}
.zerp-voucher-heading-number {
  color: rgb(var(--v-theme-on-surface-variant));
  overflow-wrap: anywhere;
}
.zerp-voucher-heading-status {
  color: rgb(var(--v-theme-primary));
  margin-inline-start: 6px;
  white-space: nowrap;
}
</style>
