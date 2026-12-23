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
  <fieldset class="zerp-period" :disabled="locked">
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
        max-width="calc(100vw - 24px)"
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
  container-type: inline-size;
  display: flex;
  align-items: center;
  gap: 4px;
  min-inline-size: 0;
  margin: 0;
  padding: 0 6px 0 16px;
  height: max(40px, var(--zerp-control-size));
  border: 1px solid rgba(var(--v-theme-on-surface), 0.38);
  border-radius: 4px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
[class*="v-theme--zerp-md1-"] .zerp-period {
  height: var(--zerp-control-size);
  border-radius: 2px;
}
[class*="v-theme--zerp-md2-"] .zerp-period {
  border-radius: 4px 4px 0 0;
}
legend {
  float: inline-start;
  padding: 0;
  font-size: 12px;
}
@container (max-width: 310px) {
  legend {
    max-width: 2em;
  }
}
.zerp-period:focus-within {
  color: rgb(var(--v-theme-primary));
  border-color: currentColor;
  box-shadow: inset 0 0 0 1px currentColor;
}
input {
  min-width: 0;
  flex: 1;
  appearance: none;
  border: 0;
  outline: none;
  background: transparent;
  padding: 0;
  color: rgb(var(--v-theme-on-surface));
  caret-color: rgb(var(--v-theme-primary));
  text-align: center;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 599px) {
  .zerp-period {
    padding-inline: 4px;
    gap: 0;
  }
  input {
    font-size: 16px;
  }
}
</style>
