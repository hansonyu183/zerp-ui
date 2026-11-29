<script setup lang="ts">
import type { LabelField } from "../../model/business-model";

defineProps<{ field: LabelField }>();
</script>

<template>
  <dl class="zerp-label-field">
    <dt class="zerp-label-field__label">{{ field.label }}</dt>
    <dd class="zerp-label-field__value">{{ field.value }}</dd>
  </dl>
</template>

<style scoped>
.zerp-label-field {
  margin: 0;
}
.zerp-label-field__label {
  font-weight: 500;
  overflow-wrap: anywhere;
}
.zerp-label-field__value {
  min-block-size: 1lh;
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
