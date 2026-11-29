<script setup lang="ts">
// 管理工作区公共布局，包括顶部工具栏、响应式导航和反馈容器。
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  ref,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { useDisplay } from "vuetify";
import {
  VBtn,
  VDefaultsProvider,
  VLayout,
  VFooter,
  VIcon,
  VMain,
  VNavigationDrawer,
  VThemeProvider,
} from "vuetify/components";
import FeedbackHost from "../../components/feedback/FeedbackHost.vue";
import {
  shellDefaults,
  shellThemeName,
  type ThemeChoice,
} from "../../styles/theme";

import {
  workspaceArea,
  workspaceInsets,
  workspaceScroll,
} from "./workspace-layout";

const props = defineProps<{ theme: ThemeChoice; blocked: boolean }>();
const { mobile } = useDisplay();
const id = useId();
const navigationId = `zerp-work-navigation-${id}`;
const toggleId = `zerp-work-toggle-${id}`;
const overlayId = `zerp-shell-overlays-${id.replace(/:/g, "-")}`;
const layout = useTemplateRef<InstanceType<typeof VLayout>>("layout");
const barHeight = computed(
  () => layout.value?.getLayoutItem("app-bar")?.size ?? 0,
);
const statusHeight = computed(
  () => layout.value?.getLayoutItem("status-bar")?.size ?? 0,
);
const scroll = useTemplateRef<HTMLElement>("scroll");
const area = useTemplateRef<HTMLElement>("area");
provide(workspaceScroll, scroll);
provide(workspaceArea, area);
defineExpose({ scroll });

const viewport =
  typeof window === "undefined" ? undefined : window.visualViewport;
const visual = ref<{
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
}>();
function fitViewport() {
  if (viewport)
    visual.value = {
      top: viewport.offsetTop,
      left: viewport.offsetLeft,
      width: viewport.width,
      height: viewport.height,
      bottom: Math.max(
        0,
        window.innerHeight - viewport.offsetTop - viewport.height,
      ),
    };
}
provide(
  workspaceInsets,
  computed(() => ({
    insetBlockStart: barHeight.value + (visual.value?.top ?? 0) + "px",
    insetBlockEnd: statusHeight.value + (visual.value?.bottom ?? 0) + "px",
  })),
);
onMounted(() => {
  viewport?.addEventListener("resize", fitViewport);
  viewport?.addEventListener("scroll", fitViewport);
  fitViewport();
});
onUnmounted(() => {
  viewport?.removeEventListener("resize", fitViewport);
  viewport?.removeEventListener("scroll", fitViewport);
});
const overlayDefaults = { attach: `#${overlayId}`, contained: true };
const defaults = computed(() => ({
  ...shellDefaults(props.theme),
  VOverlay: overlayDefaults,
  VDialog: overlayDefaults,
  VMenu: overlayDefaults,
  VTooltip: overlayDefaults,
  VSnackbar: overlayDefaults,
}));
const drawer = ref<boolean | null>(null);
const navigationOpen = computed(() => drawer.value ?? !mobile.value);
function toggle() {
  drawer.value = !navigationOpen.value;
}
function closeNavigation() {
  if (mobile.value) drawer.value = false;
}
watch(drawer, async (open, previous) => {
  if (open || !previous || !mobile.value) return;
  const active = document.activeElement;
  if (
    active !== document.body &&
    !document.getElementById(navigationId)?.contains(active)
  )
    return;
  await nextTick();
  document.getElementById(toggleId)?.focus({ preventScroll: true });
});
function escapeNavigation(event: KeyboardEvent) {
  if (
    event.key !== "Escape" ||
    event.defaultPrevented ||
    (event.target instanceof Element && event.target.closest(".v-overlay")) ||
    !mobile.value ||
    !drawer.value
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  drawer.value = false;
}
</script>

<template>
  <VThemeProvider
    :theme="shellThemeName(theme)"
    with-background
    class="zerp-shell"
  >
    <VDefaultsProvider :defaults="defaults">
      <VLayout
        ref="layout"
        class="zerp-work-layout"
        :style="{
          position: 'fixed',
          '--zerp-viewport-top': visual && visual.top + 'px',
          '--zerp-viewport-left': visual && visual.left + 'px',
          '--zerp-viewport-width': visual && visual.width + 'px',
          '--zerp-viewport-height': visual && visual.height + 'px',
          '--zerp-app-bar-height': barHeight + 'px',
          '--zerp-status-bar-height': statusHeight + 'px',
        }"
        @keydown="escapeNavigation"
      >
        <FeedbackHost>
          <slot name="toolbar" :blocked="blocked" />
          <VNavigationDrawer
            v-model="drawer"
            :width="224"
            :order="1"
            absolute
            :inert="blocked || undefined"
            :retain-focus="mobile"
            :capture-focus="mobile"
          >
            <slot
              name="navigation"
              :id="navigationId"
              :close="closeNavigation"
            />
          </VNavigationDrawer>
          <VMain class="zerp-work-main" :inert="blocked || undefined">
            <div ref="scroll" class="zerp-view-scroll">
              <div class="zerp-shell-content"><slot /></div>
            </div>
          </VMain>
          <div ref="area" class="zerp-workspace-area">
            <slot name="windows" />
            <div :id="overlayId" class="zerp-shell-overlays" />
          </div>
          <VFooter
            name="status-bar"
            app
            absolute
            :inert="blocked || undefined"
            class="zerp-status-bar"
          >
            <VBtn
              :id="toggleId"
              :aria-controls="navigationId"
              :aria-expanded="navigationOpen"
              aria-label="切换导航"
              icon
              variant="text"
              @click="toggle"
            >
              <VIcon icon="mdi-menu" color="primary" />
            </VBtn>
            <slot name="status" />
          </VFooter>
        </FeedbackHost>
      </VLayout>
    </VDefaultsProvider>
  </VThemeProvider>
</template>
