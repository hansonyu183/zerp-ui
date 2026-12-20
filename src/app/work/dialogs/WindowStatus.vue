<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from "vue";
import { VBtn, VIcon, VMenu, VSheet } from "vuetify/components";
import type { RecordWindow, RecordWindowsState } from "./record-windows";

const props = defineProps<{ windows: RecordWindowsState }>();
const { collected, confirm, foreground } = props.windows;
const open = ref(false);
const status = useTemplateRef<InstanceType<typeof VBtn>>("status");
const list = useTemplateRef<InstanceType<typeof VSheet>>("list");
function focusList() {
  void nextTick(() => {
    const panel = list.value?.$el as HTMLElement | undefined;
    (panel?.querySelector<HTMLElement>("button") ?? panel)?.focus({
      preventScroll: true,
    });
  });
}
watch(open, (shown) => {
  if (shown) focusList();
});
function dismiss(event: KeyboardEvent) {
  if (!open.value) return;
  event.preventDefault();
  event.stopPropagation();
  open.value = false;
  focusStatus();
}
let confirmingFromStatus = false;
function focusStatus() {
  void nextTick(() => status.value?.$el?.focus({ preventScroll: true }));
}
watch(confirm, (entry) => {
  if (!entry && confirmingFromStatus) {
    confirmingFromStatus = false;
    focusStatus();
  }
});

function label(entry: RecordWindow) {
  const record = entry.record;
  return record.family === "voucher" && record.number
    ? record.label + " " + record.number
    : record.label;
}
function restore(entry: RecordWindow) {
  open.value = false;
  props.windows.activate(entry);
}
function close(entry: RecordWindow) {
  props.windows.requestClose(entry);
  if (confirm.value) {
    confirmingFromStatus = true;
    open.value = false;
  } else if (!collected.value.length) {
    open.value = false;
    focusStatus();
  } else focusList();
}
watch(foreground, (entry, previous) => {
  if (!entry && previous?.minimized) focusStatus();
});
</script>

<template>
  <VMenu
    v-model="open"
    location="top start"
    :close-on-content-click="false"
    :transition="false"
  >
    <template #activator="{ props: activator }">
      <VBtn
        ref="status"
        v-bind="activator"
        icon
        variant="text"
        class="zerp-window-status-button"
        aria-label="窗口"
        :aria-description="`收起的窗口 ${collected.length} 个`"
        aria-haspopup="dialog"
        @keydown.esc="dismiss"
      >
        <VIcon icon="mdi-dock-window" color="primary" />
        <span v-if="collected.length" class="zerp-window-status-count">{{
          collected.length
        }}</span>
      </VBtn>
    </template>
    <VSheet
      ref="list"
      tabindex="-1"
      role="dialog"
      @keydown.esc="dismiss"
      aria-label="收起的窗口"
      rounded="lg"
      class="zerp-window-list"
    >
      <p v-if="!collected.length">暂无收起的窗口</p>
      <ul v-else>
        <li v-for="entry in collected" :key="entry.key">
          <VBtn
            variant="text"
            class="zerp-window-list-name"
            @click="restore(entry)"
            >{{ label(entry) }}</VBtn
          >
          <VBtn
            icon="mdi-close"
            variant="text"
            :aria-label="'关闭窗口：' + label(entry)"
            :disabled="windows.managementLocked(entry)"
            @click="close(entry)"
          />
        </li>
      </ul>
    </VSheet>
  </VMenu>
</template>

<style scoped>
.zerp-window-status-button {
  min-block-size: var(--zerp-control-size);
}
.zerp-window-status-count {
  margin-inline-start: 4px;
}
.zerp-window-list {
  min-inline-size: min(12rem, 90vw);
  max-inline-size: min(22rem, 90vw);
  overflow: auto;
  overscroll-behavior: contain;
}
.zerp-window-list p {
  padding: 0.75rem;
}
.zerp-window-list ul {
  list-style: none;
  padding: 4px;
}
.zerp-window-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.zerp-window-list-name {
  flex: 1;
  min-inline-size: 0;
  justify-content: flex-start;
}
.zerp-window-list-name :deep(.v-btn__content) {
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}
</style>
