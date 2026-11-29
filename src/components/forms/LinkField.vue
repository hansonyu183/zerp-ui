<script setup lang="ts">
import { nodeType } from "../../model/node-type";
import { computed, inject } from "vue";
import { VBtn } from "vuetify/components";
import type { CollectionTarget, LinkField } from "../../model/business-model";
import { formLocked, readable } from "../../app/nodes";
import { availableTarget, targetStamp } from "../../app/target";
import { plainClick, renderedHref, renderedTarget } from "../links";
import { formatField } from "./model-format";

const props = defineProps<{
  node: LinkField;
  targetHref?: (target: CollectionTarget) => string | undefined;
}>();
const emit = defineEmits<{ visit: [target: CollectionTarget] }>();
const locked = inject(formLocked, undefined);
const recordLink = computed(() => props.node[nodeType] === "recordLink");
const text = computed(() => formatField(props.node));
const target = computed(() => {
  const { node } = props;
  const target = node.target;
  return target &&
    node.value &&
    readable(node) &&
    (node[nodeType] === "collectionLink" ||
      target.record?.identity === node.value.id) &&
    availableTarget(target)
    ? target
    : undefined;
});
const href = computed(() => target.value && props.targetHref?.(target.value));

function visit(event: MouseEvent) {
  const current = target.value;
  if (
    !current ||
    locked?.value ||
    renderedTarget(event) !== targetStamp(current) ||
    renderedHref(event) !== (href.value ?? null)
  ) {
    event.preventDefault();
    return;
  }
  if (href.value && !plainClick(event)) return;
  event.preventDefault();
  emit("visit", current);
}
</script>

<template>
  <VBtn
    v-if="target"
    :href="href"
    :data-target="targetStamp(target)"
    :disabled="locked"
    :class="{ 'zerp-record-link': recordLink }"
    :color="recordLink ? 'primary' : undefined"
    :append-icon="recordLink ? 'mdi-dock-window' : undefined"
    variant="text"
    size="small"
    @click="visit"
    >{{ text }}</VBtn
  >
  <span v-else>{{ text }}</span>
</template>

<style scoped>
.zerp-record-link {
  block-size: auto;
  text-align: start;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
.zerp-record-link :deep(.v-btn__content) {
  overflow-wrap: anywhere;
  white-space: normal;
}
</style>
