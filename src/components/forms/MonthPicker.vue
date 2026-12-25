<script setup lang="ts">
import { shallowRef } from "vue";
import {
  VBtn,
  VCard,
  VDatePickerMonths,
  VDatePickerYears,
  VMenu,
  VTextField,
} from "vuetify/components";
import type { TextField } from "../../model/business-model";

const props = defineProps<{ field: TextField }>();
const open = shallowRef(false);
const years = shallowRef(false);
const year = shallowRef(new Date().getFullYear());

function toggle(show: boolean) {
  if (show) {
    year.value = props.field.value
      ? Number(props.field.value.slice(0, 4))
      : new Date().getFullYear();
    years.value = false;
  }
  open.value = show;
}
function select(month: number) {
  props.field.value =
    String(year.value).padStart(4, "0") +
    "-" +
    String(month + 1).padStart(2, "0");
  open.value = false;
}
</script>

<template>
  <VMenu
    :model-value="open"
    @update:model-value="toggle"
    :close-on-content-click="false"
    :min-width="0"
    width="300"
  >
    <template #activator="{ props: trigger }">
      <VTextField
        v-bind="trigger"
        :label="field.label"
        :aria-label="field.label"
        :model-value="field.value"
        :required="field.required"
        readonly
        clearable
        hide-details
        density="compact"
        append-inner-icon="$calendar"
        @click:clear="
          field.value = '';
          open = false;
        "
        @keydown.enter.prevent="toggle(true)"
      />
    </template>
    <VCard>
      <div class="d-flex align-center justify-space-between pa-2">
        <VBtn
          variant="text"
          icon="$prev"
          aria-label="上一年"
          :disabled="year <= 1"
          @click="year--"
        />
        <VBtn variant="text" aria-label="选择年份" @click="years = !years"
          >{{ year }}年</VBtn
        >
        <VBtn
          variant="text"
          icon="$next"
          aria-label="下一年"
          :disabled="year >= 9999"
          @click="year++"
        />
      </div>
      <VDatePickerYears
        v-if="years"
        :model-value="year"
        @update:model-value="
          year = $event;
          years = false;
        "
      />
      <VDatePickerMonths
        v-else
        :year="year"
        :model-value="
          Number(field.value.slice(0, 4)) === year
            ? Number(field.value.slice(5)) - 1
            : -1
        "
        @update:model-value="select"
      />
    </VCard>
  </VMenu>
</template>
