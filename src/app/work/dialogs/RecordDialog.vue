<script setup lang="ts">
// 提供记录窗口与打印预览的容器，管理关闭、焦点进入和返回。
import FeedbackHost from "../../../components/feedback/FeedbackHost.vue";
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  provide,
  useTemplateRef,
  watch,
} from "vue";
import { workspaceArea } from "../workspace-layout";
import { useDisplay } from "vuetify";
import { compactRecordFields, formLocked } from "../../nodes";
import { injectDefaults } from "vuetify/lib/composables/defaults.js";
import {
  VDialog,
  VBtn,
  VCard,
  VCardTitle,
  VCardText,
  VDefaultsProvider,
} from "vuetify/components";
const props = withDefaults(
  defineProps<{
    title: string;
    blocked?: boolean;
    show?: boolean;
    workspace?: boolean;
    closeLabel?: string;
    level?: number;
    cascade?: number;
    position?: { left: number; top: number };
    reading?: boolean;
    formLocked?: boolean;
    returnFocus?: () => HTMLElement | null;
    background?: boolean;
  }>(),
  { reading: undefined, show: true },
);
const emit = defineEmits<{
  close: [];
  minimize: [];
  activate: [];
  "update:position": [position: { left: number; top: number }];
}>();
const defaults = injectDefaults();
const { xs } = useDisplay();
provide(
  compactRecordFields,
  computed(() => !!props.workspace && xs.value),
);
provide(
  formLocked,
  computed(() => !!props.formLocked),
);
const header = useTemplateRef<HTMLElement>("header");
const card = useTemplateRef<{ $el: HTMLElement }>("card");
const area = inject(workspaceArea);
let drag: { id: number; x: number; y: number } | undefined;
function place(position = props.position) {
  const element = card.value?.$el;
  const box = area?.value;
  if (!props.workspace || !props.show || !element || !box) return;
  const { width, height } = element.getBoundingClientRect();
  const maxX = Math.max(0, box.clientWidth - width);
  const maxY = Math.max(0, box.clientHeight - height);
  const offset = xs.value ? 0 : (props.cascade ?? 0);
  const left = Math.max(0, Math.min(position?.left ?? maxX / 2 + offset, maxX));
  const top = Math.max(0, Math.min(position?.top ?? maxY / 2 + offset, maxY));
  element.style.left = left + "px";
  element.style.top = top + "px";
  return { left, top };
}
watch(
  () => [card.value?.$el, area?.value] as const,
  ([element, box], _previous, onCleanup) => {
    if (!props.workspace || !element || !box) return;
    const observer = new ResizeObserver(() => place());
    observer.observe(element);
    observer.observe(box);
    onCleanup(() => observer.disconnect());
    place();
  },
  { flush: "post" },
);
watch(
  () => [props.show, xs.value],
  () => place(),
  { flush: "post" },
);
function dragStart(event: PointerEvent) {
  if (
    !props.workspace ||
    props.background ||
    props.blocked ||
    event.button !== 0
  )
    return;
  if (!(event.target as HTMLElement).closest(".zerp-record-dialog__title"))
    return;
  const position = place();
  if (!position) return;
  drag = {
    id: event.pointerId,
    x: event.clientX - position.left,
    y: event.clientY - position.top,
  };
  header.value?.setPointerCapture(event.pointerId);
}
function dragMove(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return;
  const position = place({
    left: event.clientX - drag.x,
    top: event.clientY - drag.y,
  });
  if (position) emit("update:position", position);
}
function escapeWindow(event: KeyboardEvent) {
  if (!props.workspace) return;
  event.stopPropagation();
  if (!props.blocked) emit("close");
}
function focusWorkspace() {
  const element = header.value;
  if (
    props.workspace &&
    !props.background &&
    props.show &&
    element &&
    !element.closest(".zerp-record-dialog")?.contains(document.activeElement)
  )
    element.focus({ preventScroll: true });
}
watch(
  () => [props.show, props.background],
  () => void nextTick(focusWorkspace),
  { immediate: true },
);
const initialTrigger =
  typeof document === "undefined" ? null : document.activeElement;
onBeforeUnmount(() => {
  if (props.background) return;
  void nextTick(() => {
    const trigger = props.returnFocus ? props.returnFocus() : initialTrigger;
    if (
      trigger instanceof HTMLElement &&
      trigger.isConnected &&
      !trigger.matches(":disabled")
    )
      trigger.focus({ preventScroll: true });
  });
});
</script>
<template>
  <component
    :is="workspace ? 'div' : VDialog"
    v-show="show"
    v-bind="
      workspace
        ? {
            class: 'zerp-record-surface',
            style: { zIndex: level },
            role: show && !background ? 'dialog' : undefined,
            'aria-modal': 'false',
            'aria-hidden': !show || background ? 'true' : undefined,
          }
        : {
            modelValue: show,
            persistent: blocked,
            maxWidth: 1100,
            scrollable: true,
          }
    "
    :aria-label="title"
    @keydown.esc="escapeWindow"
    @update:model-value="!$event && !blocked && emit('close')"
  >
    <VDefaultsProvider :defaults="defaults">
      <VCard
        ref="card"
        class="zerp-record-dialog"
        :class="{ 'zerp-workspace-dialog': workspace }"
        tag="section"
        role="region"
        :aria-label="title"
      >
        <div
          v-if="background && show"
          class="zerp-record-activate"
          @click.stop="emit('activate')"
        />
        <FeedbackHost>
          <header
            :inert="background || undefined"
            ref="header"
            :tabindex="workspace ? -1 : undefined"
            class="zerp-record-dialog__header"
            @pointerdown="dragStart"
            @pointermove="dragMove"
            @lostpointercapture="drag = undefined"
          >
            <div class="zerp-record-dialog__title">
              <VCardTitle
                :class="{
                  'zerp-record-dialog__title-line': $slots['title-status'],
                }"
              >
                <span class="zerp-record-dialog__name">{{ title }}</span>
                <slot name="title-status" />
              </VCardTitle>
              <slot name="title-details" />
              <span
                v-if="reading !== undefined"
                class="zerp-record-dialog__status"
                role="status"
                >{{ reading ? "正在读取…" : "" }}</span
              >
            </div>
            <div v-if="workspace" class="zerp-record-dialog__actions">
              <slot name="actions" />
            </div>
            <div v-if="workspace" class="zerp-record-dialog__controls">
              <VBtn
                type="button"
                icon="mdi-minus"
                variant="text"
                aria-label="最小化窗口"
                :disabled="blocked"
                @click="emit('minimize')"
              />
              <VBtn
                type="button"
                icon="mdi-close"
                variant="text"
                :aria-label="closeLabel ?? '关闭'"
                :disabled="blocked"
                @click="emit('close')"
              />
            </div>
          </header>
          <VCardText
            class="zerp-record-dialog__body"
            :aria-busy="reading"
            :inert="background || undefined"
          >
            <slot />
          </VCardText>
          <div
            v-if="$slots.footer || $slots.feedback"
            :inert="background || undefined"
            class="zerp-record-bottom"
          >
            <slot name="footer" />
            <div v-if="$slots.feedback" class="zerp-record-feedback">
              <slot name="feedback" />
            </div>
          </div>
        </FeedbackHost>
      </VCard>
    </VDefaultsProvider>
  </component>
</template>

<style scoped>
.zerp-record-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  padding-inline-end: 0.5rem;
  border-block-end: thin solid
    rgba(var(--v-border-color), var(--v-border-opacity));
}
.zerp-record-dialog__header .v-card-title {
  min-inline-size: 0;
  padding-inline: 1rem;
  font-weight: 500;
  white-space: normal;
  overflow-wrap: anywhere;
}
.zerp-record-dialog__header .v-btn {
  flex-shrink: 0;
}
.zerp-record-dialog__status {
  font-size: 0.8rem;
  white-space: nowrap;
}
.zerp-record-dialog__status:empty {
  display: none;
}
.zerp-record-dialog__body {
  min-block-size: 0;
  padding: 1rem;
  overscroll-behavior: contain;
}
.zerp-record-dialog__title {
  min-inline-size: 0;
}
.zerp-record-surface {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.zerp-workspace-dialog {
  --zerp-record-directory-width: 128px;
  display: flex;
  flex-direction: column;
  position: absolute;
  inline-size: min(1100px, calc(100% - 32px));
  max-block-size: calc(100% - 24px);
  overflow: hidden;
  pointer-events: auto;
}
.zerp-record-activate {
  position: absolute;
  inset: 0;
  z-index: 2;
  cursor: pointer;
}
.zerp-record-bottom {
  flex: none;
  position: relative;
}
.zerp-record-feedback {
  position: absolute;
  inset-inline: 8px;
  inset-block-end: 100%;
  z-index: 1;
}
.zerp-workspace-dialog .zerp-record-dialog__header {
  gap: 4px;
  padding: 8px 4px 8px 16px;
}
.zerp-workspace-dialog .zerp-record-dialog__title {
  flex: 1 1 auto;
  touch-action: none;
  user-select: none;
  cursor: grab;
}
.zerp-workspace-dialog .v-card-title {
  padding: 0;
}
.zerp-record-dialog__title-line {
  display: flex;
  align-items: baseline;
}
.zerp-record-dialog__title-line .zerp-record-dialog__name {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.zerp-workspace-dialog .zerp-record-dialog__body {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
}
.zerp-record-dialog__controls,
.zerp-record-dialog__actions {
  display: flex;
  flex: none;
  max-inline-size: 100%;
  overflow-x: auto;
  align-items: center;
}
.zerp-record-dialog__header :deep(.v-btn--icon) {
  flex: none;
  inline-size: 48px;
  block-size: 48px;
}
.zerp-record-dialog__header :deep(.v-btn:focus-visible) {
  outline-offset: -3px;
}
.zerp-workspace-dialog :deep(.zerp-record-footer) {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
  margin: 0;
  padding: 8px;
  border-block-start: thin solid
    rgba(var(--v-border-color), var(--v-border-opacity));
}
.zerp-workspace-dialog :deep(.zerp-record-footer .zerp-business-actions) {
  margin-block: 0;
}
.zerp-workspace-dialog :deep(.zerp-record-footer .v-btn) {
  min-block-size: var(--zerp-control-size);
}
@media (width >= 960px) {
  .zerp-workspace-dialog:has(.zerp-record-directory)
    .zerp-record-dialog__header {
    padding-inline-start: calc(16px + var(--zerp-record-directory-width));
  }
}
@media (max-width: 599px) {
  .zerp-workspace-dialog {
    inline-size: min(390px, calc(100% - 12px));
  }
  .zerp-workspace-dialog .zerp-record-dialog__header {
    flex-wrap: wrap;
    padding-inline-start: 12px;
  }
  .zerp-record-dialog__actions {
    margin-inline-start: auto;
  }
  .zerp-workspace-dialog
    :deep(.zerp-record-dialog__header:has(.zerp-record-create)) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .zerp-record-dialog__actions {
    grid-row: 2;
    grid-column: 1 / -1;
  }
}
@media (max-width: 599px) and (max-height: 399px) {
  .zerp-workspace-dialog {
    max-block-size: 100%;
  }
  .zerp-workspace-dialog .zerp-record-dialog__header {
    padding-block: 0;
    row-gap: 0;
  }
  .zerp-workspace-dialog :deep(.zerp-record-footer) {
    padding-block: 0;
  }
}
</style>
