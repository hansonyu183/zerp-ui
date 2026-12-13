<script setup lang="ts">
defineOptions({ inheritAttrs: false });
import { inject } from "vue";
import { feedbackTargetKey } from "./feedback-scope";
const destination = inject(feedbackTargetKey, undefined);
</script>
<template>
  <Teleport :to="destination ?? 'body'" :disabled="!destination">
    <div v-bind="$attrs" class="zerp-feedback-region"><slot /></div>
  </Teleport>
</template>
