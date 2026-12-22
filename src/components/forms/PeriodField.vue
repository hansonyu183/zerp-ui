<script setup lang="ts">
import { computed, inject, ref } from "vue";
import { useDate } from "vuetify";
import { VDatePicker, VMenu, VBtn } from "vuetify/components";
import type { DateField } from "../../model/business-model";
import { formLocked } from "../../app/nodes";

const props = defineProps<{ start: DateField; end: DateField }>();
const locked = inject(formLocked, undefined);
const calendar = useDate();
const open = ref(false);
const dates = computed(() =>
  [props.start.value, props.end.value]
    .filter(Boolean)
    .map((v) => calendar.parseISO(v)),
);
function choose(values: unknown[]) {
  if (locked?.value) return;
  props.start.value = values.length ? calendar.toISO(values[0]) : "";
  props.end.value = values.length > 1 ? calendar.toISO(values.at(-1)) : "";
  if (values.length > 1) open.value = false;
}
function commit(field: DateField, event: Event) {
  const input = event.target as HTMLInputElement;
  const iso = input.value.trim().replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
  if (
    !locked?.value &&
    (!iso ||
      (/^\d{4}-\d{2}-\d{2}$/.test(iso) &&
        calendar.toISO(calendar.parseISO(iso)) === iso))
  )
    field.value = iso;
  input.value = field.value.replaceAll("-", "");
}
</script>
<template>
  <fieldset
    class="zerp-period"
    :class="{ named: start.periodLabel }"
    :disabled="locked"
  >
    <legend>{{ start.periodLabel || "期间" }}</legend>
    <template v-for="(field, i) in [start, end]" :key="field.key">
      <span v-if="i" aria-hidden="true">—</span>
      <input
        :aria-label="field.label"
        :required="field.required"
        inputmode="numeric"
        placeholder="YYYYMMDD"
        maxlength="10"
        :value="field.value.replaceAll('-', '')"
        @change="commit(field, $event)"
        @keydown.enter="commit(field, $event)"
      />
    </template>
    <VBtn
      v-if="start.value || end.value"
      aria-label="清空期间"
      icon="$clear"
      size="x-small"
      variant="text"
      @click="choose([])"
    />
    <VMenu v-model="open" :close-on-content-click="false">
      <template #activator="{ props: trigger }"
        ><VBtn
          v-bind="trigger"
          aria-label="选择期间"
          icon="$calendar"
          size="x-small"
          variant="text"
      /></template>
      <VDatePicker
        multiple="range"
        hide-header
        :model-value="dates"
        @update:model-value="choose"
      />
    </VMenu>
  </fieldset>
</template>
<style scoped>
.zerp-period {
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  min-inline-size: 0;
  padding-inline-start: 30px;
  border: 0;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.45);
  min-height: 44px;
}
legend {
  position: absolute;
  inset-inline-start: 0;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.zerp-period:focus-within {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: inset 0 -1px rgb(var(--v-theme-primary));
}
input {
  min-width: 0;
  flex: 1;
  text-align: center;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 599px) {
  input {
    font-size: 16px;
  }
}
@media (max-width: 374px) {
  .zerp-period {
    padding-inline-start: 0;
    gap: 0;
  }
  legend {
    clip-path: inset(50%);
  }
}
.zerp-period.named {
  padding: 14px 0 0;
  min-height: 50px;
}
.named legend {
  clip-path: none;
  top: 0;
  transform: none;
}
</style>
