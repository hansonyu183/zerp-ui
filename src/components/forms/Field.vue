<script setup lang="ts">
import { nodeType } from "../../model/node-type";
import {
  compactRecordFields,
  formLocked,
  readable as nodeReadable,
} from "../../app/nodes";
import { computed, inject, shallowRef, useId } from "vue";
import {
  VCheckbox,
  VDateInput,
  VFileInput,
  VTextField,
  VTextarea,
  VSelect,
} from "vuetify/components";
import { useDate, useDisplay } from "vuetify";
import type { FieldNode, ReferenceValue } from "../../model/business-model";
import type { ReferenceAdapter } from "./reference-directory";
import MonthPicker from "./MonthPicker.vue";
import LabelField from "./LabelField.vue";
import ReferencePicker from "./ReferencePicker.vue";
import CascadePicker from "./CascadePicker.vue";
import {
  currencySymbol,
  decimal,
  formatField,
  referenceLabel,
  scaleDecimal,
} from "./model-format";
import Feedback from "../feedback/Feedback.vue";
import FeedbackRegion from "../feedback/FeedbackRegion.vue";
import FieldFeedback from "./FieldFeedback.vue";
const props = defineProps<{
  node: FieldNode;
  readOnly?: boolean;
  scope: string;
  publicAuth?: boolean;
  filter?: boolean;
}>();
const locked = inject(formLocked, undefined);
const compactRecord = inject(compactRecordFields, undefined);
const readOnly = computed(() => props.readOnly || props.node.readOnly);
const disabled = computed(() => readOnly.value || locked?.value);
const { xs } = useDisplay();
const calendar = useDate();
const dateValue = computed(() => {
  if (props.node[nodeType] !== "date" || !props.node.value) return null;
  const date = new Date(`${props.node.value}T00:00:00`);
  return Number.isFinite(date.getTime()) ? date : null;
});
const localDateTime = computed(() => {
  if (props.node[nodeType] !== "datetime" || !props.node.value) return "";
  const date = new Date(props.node.value);
  if (!Number.isFinite(date.getTime())) return "";
  date.setUTCMinutes(date.getUTCMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, -1);
});
const wrapReadOnlyText = computed(
  () =>
    xs.value &&
    readOnly.value &&
    (props.node[nodeType] === "text" || props.node[nodeType] === "longText"),
);
const labelField = computed(() =>
  props.node[nodeType] === "label" ? props.node : null,
);
const selectField = computed(() =>
  props.node[nodeType] === "select" ? props.node : null,
);
const cascadeField = computed(() =>
  props.node[nodeType] === "cascadeReference" ? props.node : null,
);
const fileField = computed(() =>
  props.node[nodeType] === "attachments" ? props.node : null,
);
const monthField = computed(() =>
  props.node[nodeType] === "text" && props.node.picker === "month"
    ? props.node
    : null,
);
const dateField = computed(() =>
  props.node[nodeType] === "date" ? props.node : null,
);
const secret = computed(() =>
  props.node[nodeType] === "secret" ? props.node : null,
);
const reference = computed(() =>
  props.node[nodeType] === "reference" ||
  props.node[nodeType] === "treeReference" ||
  props.node[nodeType] === "tableReference"
    ? props.node
    : null,
);
const fixedOptions = computed<
  readonly (ReferenceValue & { selectable?: boolean })[]
>(() => selectField.value?.options ?? []);
const numericField = computed(() => {
  const node = props.node;
  if (node[nodeType] === "decimal" || node[nodeType] === "money") return node;
});
const focused = shallowRef(false);
const filterDraft = shallowRef<string>();
function setFocused(value: boolean) {
  focused.value = value;
  if (!value) {
    scaledDraft.value = undefined;
    filterDraft.value = undefined;
  }
}
const scaledDraft = shallowRef<{
  node: FieldNode;
  scale: number;
  modelValue: string;
  text: string;
  error?: string;
}>();
const display = computed(() => {
  const node = props.node;
  try {
    if (disabled.value && compactRecord?.value && node[nodeType] === "date") {
      formatField(node);
      return { value: node.value.replaceAll("-", "") };
    }
    if (disabled.value) return { value: formatField(node) };
    const symbol =
      node[nodeType] === "money" ? currencySymbol(node) : undefined;
    const field = numericField.value;
    if (!field) return { symbol };
    const draft = scaledDraft.value;
    if (
      draft?.node === field &&
      draft.scale === (field.valueScale ?? 1) &&
      draft.modelValue === field.value
    )
      return { value: draft.text, symbol, error: draft.error };
    const value = scaleDecimal(field.value, field.valueScale);
    const places =
      field.format?.minimumFractionDigits ===
      field.format?.maximumFractionDigits
        ? field.format?.minimumFractionDigits
        : undefined;
    return {
      value: !focused.value
        ? decimal(value, {
            minimumFractionDigits: places,
            maximumFractionDigits: places,
            locale: "en",
          })
        : value,
      symbol,
    };
  } catch (cause) {
    return {
      value: "",
      error: cause instanceof Error ? cause.message : "显示格式无效。",
    };
  }
});
function setSecretIntent(intent: "keep" | "replace" | "clear") {
  if (disabled.value || !secret.value) return;
  secret.value.value =
    intent === "replace" ? { intent, value: "" } : { intent };
}
function setSecretValue(value: unknown) {
  if (!disabled.value && secret.value?.value.intent === "replace")
    secret.value.value.value = String(value ?? "");
}
const loadDisabledReason = computed(() =>
  reference.value?.load &&
  (reference.value.load.disabled ||
    (!props.publicAuth && !nodeReadable(reference.value)))
    ? "当前不能读取候选值。"
    : undefined,
);
const feedbackId = useId();
const adapter = computed<ReferenceAdapter>(() => {
  const node = reference.value!;
  return {
    directory: node,
    scopeKey: node.scopeKey,
    load() {
      if (!node.load) return;
      const reason = loadDisabledReason.value;
      if (reason) throw Error(reason);
      return node.load.run();
    },
  };
});
function setValue(value: unknown) {
  if (disabled.value) return;
  const field = numericField.value;
  if (field) {
    const text = String(value ?? "");
    const scale = field.valueScale ?? 1;
    let modelValue = field.value;
    let error: string | undefined;
    try {
      const partial = /^[+-]?\.?$/.test(text) && text !== "";
      if (scale === 1 || !partial) {
        modelValue = scaleDecimal(text, scale, true);
        field.value = modelValue;
      }
    } catch (cause) {
      error = cause instanceof Error ? cause.message : "十进制值无效";
    }
    scaledDraft.value = { node: field, scale, modelValue, text, error };
    return;
  }
  const node = props.node;
  if (node[nodeType] === "boolean") node.value = Boolean(value);
  else if (props.filter && node[nodeType] === "text") {
    const text = String(value ?? "");
    filterDraft.value = focused.value ? text : undefined;
    node.value = text.trim();
  } else if (node[nodeType] === "datetime") {
    if (!value) node.value = "";
    else {
      const date = new Date(String(value));
      if (Number.isFinite(date.getTime())) node.value = date.toISOString();
    }
  } else if (node[nodeType] === "integer")
    node.value = value === "" || value == null ? null : Number(value);
  else if (node[nodeType] === "attachments")
    node.value = Array.isArray(value)
      ? value
      : value instanceof File
        ? [value]
        : [];
  else if (node[nodeType] === "cascadeReference")
    node.value = value as ReferenceValue[];
  else if (
    node[nodeType] === "reference" ||
    node[nodeType] === "treeReference" ||
    node[nodeType] === "tableReference" ||
    node[nodeType] === "select"
  ) {
    if (node.multiple)
      node.value = Array.isArray(value)
        ? value.map((item: ReferenceValue) => ({
            id: item.id,
            name: item.name,
          }))
        : [];
    else {
      const item = Array.isArray(value)
        ? null
        : (value as ReferenceValue | null);
      node.value = item ? { id: item.id, name: item.name } : null;
    }
  } else if (
    node[nodeType] !== "secret" &&
    node[nodeType] !== "recordLink" &&
    node[nodeType] !== "collectionLink"
  )
    node.value = value == null ? "" : String(value);
}
function setDate(value: unknown) {
  if (value == null) setValue("");
  else if (value instanceof Date && Number.isFinite(value.getTime()))
    setValue(calendar.toISO(value).padStart(10, "0"));
}
function commitCompactDate(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return;
  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(event.target.value.trim());
  if (!compact) return;
  const [, year, month, day] = compact;
  const iso = `${year}-${month}-${day}`;
  if (calendar.toISO(calendar.parseISO(iso)) === iso) setValue(iso);
}
function dateDisplay(date: unknown) {
  return calendar.toISO(date).replaceAll("-", "");
}
</script>
<template>
  <LabelField v-if="labelField" :field="labelField" />
  <div v-else-if="secret">
    <VSelect
      density="compact"
      hide-details
      :label="node.label ?? undefined"
      :aria-label="node.label ?? undefined"
      :model-value="secret.value.intent"
      :disabled="disabled"
      :items="[
        { title: '保留', value: 'keep' },
        { title: '修改', value: 'replace' },
        { title: '清除', value: 'clear' },
      ]"
      @update:model-value="setSecretIntent"
    />
    <VTextField
      v-if="secret.value.intent === 'replace'"
      density="compact"
      hide-details
      :label="`新的${node.label}`"
      :aria-label="`新的${node.label}`"
      type="password"
      autocomplete="new-password"
      :model-value="secret.value.value"
      :readonly="disabled"
      @update:model-value="setSecretValue"
    />
  </div>
  <VCheckbox
    v-else-if="node[nodeType] === 'boolean'"
    density="compact"
    hide-details
    :label="node.label ?? undefined"
    :model-value="node.value"
    :disabled="disabled"
    @update:model-value="setValue"
  />
  <VTextField
    v-else-if="readOnly && (reference || selectField || cascadeField)"
    :label="node.label"
    :aria-label="node.label"
    :model-value="display.value"
    :aria-describedby="loadDisabledReason ? feedbackId : undefined"
    readonly
    hide-details
    density="compact"
  >
    <template v-if="reference?.load" #append-inner>
      <span class="zerp-reference-feedback" @click.stop @mousedown.stop>
        <FieldFeedback
          :id="feedbackId"
          :label="node.label"
          :messages="loadDisabledReason ? [loadDisabledReason] : []"
        />
      </span>
    </template>
  </VTextField>
  <fieldset
    v-else-if="
      reference && node.transferRole === 'feePayer' && !reference.multiple
    "
    class="zerp-fee-payer"
    :disabled="disabled"
  >
    <legend>{{ node.label }}</legend>
    <label v-for="option in reference.options" :key="option.id">
      <input
        type="radio"
        :checked="reference.value?.id === option.id"
        :disabled="!option.selectable"
        @change="setValue(option)"
      />
      {{ option.name }}
    </label>
  </fieldset>
  <ReferencePicker
    v-else-if="reference"
    :adapter="adapter"
    :options="reference.options ?? []"
    :search-candidates="reference.search"
    :columns="'columns' in reference ? reference.columns : undefined"
    :scope="scope"
    :label="node.label ?? ''"
    :model-value="reference.value"
    :required="reference.required"
    :multiple="reference.multiple"
    :tree="reference[nodeType] === 'treeReference'"
    :disabled="disabled"
    :disabled-reason="loadDisabledReason"
    @update:model-value="setValue"
  />
  <VSelect
    v-else-if="selectField"
    :label="node.label"
    :aria-label="node.label"
    :model-value="selectField.value"
    :items="fixedOptions"
    :item-title="referenceLabel"
    item-value="id"
    :item-props="(item) => ({ disabled: item.selectable === false })"
    :multiple="selectField.multiple"
    :disabled="disabled"
    :required="selectField.required"
    return-object
    clearable
    hide-details
    density="compact"
    @update:model-value="setValue"
  />
  <CascadePicker
    v-else-if="cascadeField"
    :node="cascadeField"
    :disabled="disabled"
    @select="setValue"
  />
  <VFileInput
    v-else-if="fileField"
    density="compact"
    hide-details
    :label="node.label ?? undefined"
    :model-value="fileField.value"
    :multiple="fileField.multiple"
    :disabled="disabled"
    @update:model-value="setValue"
  />
  <VTextarea
    v-else-if="node[nodeType] === 'longText' || wrapReadOnlyText"
    :auto-grow="wrapReadOnlyText"
    :rows="wrapReadOnlyText ? 1 : undefined"
    :class="{ 'zerp-readonly-text': wrapReadOnlyText }"
    density="compact"
    hide-details
    :label="node.label ?? undefined"
    :aria-label="node.label ?? undefined"
    :model-value="node.value"
    :readonly="disabled"
    @update:model-value="setValue"
  />
  <MonthPicker v-else-if="monthField && !disabled" :field="monthField" />
  <VDateInput
    v-else-if="dateField && !disabled"
    density="compact"
    hide-details
    prepend-icon=""
    append-inner-icon="$calendar"
    input-format="yyyy-MM-dd"
    placeholder="YYYYMMDD"
    :display-format="dateDisplay"
    clearable
    :label="node.label"
    :aria-label="node.label"
    :required="dateField.required"
    :model-value="dateValue"
    @blur.capture="commitCompactDate"
    @keydown.enter.capture="commitCompactDate"
    @update:model-value="setDate"
  />
  <div v-else>
    <VTextField
      density="compact"
      hide-details
      :label="node.label ?? undefined"
      :aria-label="node.label ?? undefined"
      :model-value="
        numericField ||
        (disabled && ['date', 'datetime'].includes(node[nodeType]))
          ? display.value
          : node[nodeType] === 'datetime'
            ? localDateTime
            : filterDraft?.trim() === node.value
              ? filterDraft
              : node.value
      "
      :type="
        node[nodeType] === 'password'
          ? 'password'
          : disabled
            ? 'text'
            : node[nodeType] === 'datetime'
              ? 'datetime-local'
              : node[nodeType] === 'integer'
                ? 'number'
                : 'text'
      "
      :inputmode="numericField ? 'decimal' : undefined"
      :prefix="display.symbol"
      :step="node[nodeType] === 'datetime' ? '0.001' : undefined"
      :required="'required' in node && node.required"
      :readonly="disabled"
      @update:model-value="setValue"
      @update:focused="setFocused"
    />
    <FeedbackRegion
      ><Feedback :message="display.error" kind="error"
    /></FeedbackRegion>
  </div>
</template>

<style scoped>
.zerp-readonly-text :deep(textarea) {
  overflow-wrap: anywhere;
}

.zerp-fee-payer {
  display: flex;
  align-items: center;
  position: relative;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.45);
  border-radius: var(--v-border-radius);
  padding: 4px;
  min-height: 44px;
}
.zerp-fee-payer legend {
  position: absolute;
  top: 0;
  transform: translateY(-50%);
  left: 10px;
  padding-inline: 4px;
  font-size: 12px;
  background: rgb(var(--v-theme-surface));
}
.zerp-fee-payer label {
  flex: 1;
  text-align: center;
  padding: 6px;
  border-radius: var(--v-border-radius);
  cursor: pointer;
  font-size: 12px;
}
.zerp-fee-payer label:has(:checked) {
  background: rgb(
    var(--v-theme-secondary-container, var(--v-theme-surface-variant))
  );
  color: rgb(
    var(--v-theme-on-secondary-container, var(--v-theme-on-surface-variant))
  );
}
.zerp-fee-payer input {
  accent-color: rgb(var(--v-theme-primary));
  vertical-align: middle;
}
</style>
