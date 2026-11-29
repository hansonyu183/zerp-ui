<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import { VSelect } from "vuetify/components";
import type {
  CascadeReferenceField,
  ReferenceValue,
  TreeOption,
} from "../../model/business-model";
import { formatField, referenceLabel } from "./model-format";

const props = defineProps<{
  node: CascadeReferenceField;
  disabled?: boolean;
}>();
const emit = defineEmits<{ select: [value: ReferenceValue[]] }>();
const draft = shallowRef<ReferenceValue[]>();
watch(
  () => [props.node, props.node.value, props.node.options, props.disabled],
  () => {
    draft.value = undefined;
  },
);
const path = computed(() => draft.value ?? props.node.value);
function displayed(level: number): TreeOption | null {
  const value = path.value[level];
  return value ? { ...value, children: [], selectable: false } : null;
}
const levels = computed(() => {
  const result: TreeOption[][] = [props.node.options];
  for (const value of path.value) {
    const children: TreeOption[] | undefined = result
      .at(-1)
      ?.find((item) => item.id === value.id)?.children;
    if (!children?.length) break;
    result.push(children);
  }
  return result;
});

function select(level: number, item: TreeOption | null) {
  if (props.disabled) return;
  if (!item) {
    draft.value = undefined;
    emit("select", []);
    return;
  }
  if (
    !levels.value[level]?.includes(item) ||
    (!item.selectable && !item.children.length)
  )
    return;
  const next = [
    ...path.value.slice(0, level),
    { id: item.id, name: item.name },
  ];
  if (item.children.length) draft.value = next;
  else {
    draft.value = undefined;
    emit("select", next);
  }
}
</script>

<template>
  <div v-if="disabled" :aria-label="node.label">
    {{ formatField(node) }}
  </div>
  <div v-else class="zerp-cascade">
    <VSelect
      v-for="(options, level) in levels"
      :key="level"
      :label="level ? `${node.label} · 第 ${level + 1} 级` : node.label"
      :items="options"
      :item-title="referenceLabel"
      item-value="id"
      :item-props="
        (item) => ({ disabled: !item.selectable && !item.children.length })
      "
      :model-value="displayed(level)"
      :required="node.required"
      return-object
      clearable
      hide-details
      density="compact"
      @update:model-value="select(level, $event)"
    />
  </div>
</template>

<style scoped>
.zerp-cascade {
  display: grid;
  gap: 8px;
}
</style>
