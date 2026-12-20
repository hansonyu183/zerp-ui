<script setup lang="ts">
import { computed, inject, ref, type VNode } from "vue";
import { useDisplay } from "vuetify";
import { VBadge, VBtn, VIcon, VSheet } from "vuetify/components";
import type { Chat } from "../../model/business-model";
import { workspaceArea } from "./workspace-layout";

const props = defineProps<{
  chat: Chat;
  instanceId: string;
  blocked: boolean;
}>();
const area = inject(workspaceArea)!;
const { mobile } = useDisplay();
const open = ref(false);
const ready = computed(() => props.chat.status === "ready");
const unread = computed(() => (ready.value ? props.chat.unread : 0));

// A reload of the same frame must reach the consumer to invalidate its handshake.
let attached: string | undefined;
function load(event: Event) {
  const frame = event.currentTarget as HTMLIFrameElement;
  if (!frame.isConnected || !frame.contentWindow) return;
  attached = props.instanceId;
  props.chat.attach(attached, frame.contentWindow);
}
// Hide the old UI before the synchronous consumer callback.
function hide(node: VNode) {
  node.el!.style.visibility = "hidden";
}
function detach(frame: VNode) {
  hide(frame);
  if (attached !== undefined) props.chat.detach(attached);
  attached = undefined;
}
</script>

<template>
  <VBtn
    @vue:before-unmount="hide"
    icon
    variant="text"
    class="ms-auto"
    aria-label="聊天"
    :aria-expanded="open"
    :aria-description="unread ? unread + ' 条未读' : undefined"
    @click="open = !open"
  >
    <VBadge :model-value="unread > 0" :content="unread" color="error">
      <VIcon icon="mdi-chat-outline" color="primary" />
    </VBadge>
  </VBtn>
  <Teleport v-if="area" :to="area">
    <VSheet
      :style="{ visibility: open ? 'visible' : 'hidden' }"
      role="region"
      aria-label="聊天"
      class="zerp-chat"
      :inert="!open || blocked || undefined"
      :width="mobile ? '100%' : 'min(28rem, 100%)'"
      :border="mobile ? false : 's'"
    >
      <iframe
        v-show="ready"
        :key="instanceId"
        :src="chat.src"
        title="聊天"
        @load="load"
        @vue:before-unmount="detach"
      />
      <div v-if="!ready" role="status">
        <template v-if="chat.status === 'unavailable'">
          聊天暂不可用
          <VBtn @click="chat.retry(instanceId)">重试</VBtn>
        </template>
        <template v-else>正在连接…</template>
      </div>
    </VSheet>
  </Teleport>
</template>

<style scoped>
.zerp-chat {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  pointer-events: auto;
  display: grid;
  place-items: center;
}
.zerp-chat iframe {
  width: 100%;
  height: 100%;
  border: 0;
}
</style>
