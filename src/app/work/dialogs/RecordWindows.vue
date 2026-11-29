<script setup lang="ts">
// 渲染 WorkPage 管理的记录窗口，提供窗口切换、编辑、打印和未保存确认。
import { useDisplay } from "vuetify";
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VDialog,
} from "vuetify/components";
import { allowed, available, editable } from "../../nodes";
import { feedbackForApplication } from "../../feedback";
import type { RecordWindowsState, RecordWindow } from "./record-windows";
import RecordWindowView from "./RecordWindowView.vue";
import type {
  CollectionTarget,
  ObjectNode,
} from "../../../model/business-model";

const props = defineProps<{ windows: RecordWindowsState }>();
const emit = defineEmits<{ visit: [target: CollectionTarget] }>();

const { visible, confirm, resolveConfirmation, foreground } = props.windows;
const { xs } = useDisplay();
const { blocking } = feedbackForApplication();
function handleable(node: ObjectNode) {
  if (
    node.processing &&
    Object.keys(node.processing.operations).some((action) =>
      allowed(node, action),
    )
  )
    return true;
  return (
    [node.document, node.workflow, node.batch, node.report].some((capability) =>
      Object.keys(capability?.operations ?? {}).some((action) =>
        available(node, action),
      ),
    ) ||
    (!!node.output &&
      (available(node, "confirmPrinted") ||
        available(node, "confirmNotPrinted")))
  );
}

function locked(entry: RecordWindow) {
  return typeof entry.baseline === "string" || entry.saving;
}

function readOnly(entry: RecordWindow) {
  return (
    entry.print ||
    (!handleable(entry.record) &&
      (entry.mode === "read" || !editable(entry.record)))
  );
}
</script>

<template>
  <div class="zerp-record-layer" :inert="!!confirm || undefined">
    <RecordWindowView
      v-for="entry in visible"
      :key="entry.key"
      :entry="entry"
      :windows="windows"
      :show="!entry.minimized && (!xs || entry === foreground)"
      :background="entry !== foreground"
      :blocked="!!blocking || !!confirm"
      :locked="locked(entry)"
      :read-only="readOnly(entry)"
      @visit="emit('visit', $event)"
    />
  </div>
  <VDialog
    v-if="confirm"
    :model-value="true"
    persistent
    :aria-label="confirm.kind === 'close' ? '关闭窗口？' : '切换记录？'"
    max-width="420"
  >
    <VCard>
      <VCardText>{{
        confirm.kind === "close"
          ? "当前记录有未保存的变更，仍要关闭窗口吗？"
          : "当前记录有未保存的变更，仍要切换吗？"
      }}</VCardText>
      <VCardActions>
        <VBtn @click="resolveConfirmation(false)">取消</VBtn>
        <VBtn color="primary" @click="resolveConfirmation(true)">{{
          confirm.kind === "close" ? "关闭窗口" : "继续切换"
        }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
