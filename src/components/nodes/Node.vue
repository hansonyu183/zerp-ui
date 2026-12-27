<script setup lang="ts">
import { nodeType } from "../../model/node-type";
import { computed, inject } from "vue";
import { recordRowEditor } from "./record-rows";
import { sessionScope } from "../../app/session";
import {
  readable as nodeReadable,
  writable as nodeWritable,
} from "../../app/nodes";
import type {
  Node,
  ObjectNode,
  CollectionTarget,
  RecordsNode,
  FieldNode,
  DateField,
} from "../../model/business-model";
import PeriodField from "../forms/PeriodField.vue";
import Field from "../forms/Field.vue";
import LinkField from "../forms/LinkField.vue";
import NodeActions from "./NodeActions.vue";
import Records from "./Records.vue";
import Groups from "./Groups.vue";
import NodeContent from "./NodeContent.vue";
const props = defineProps<{
  node: Node;
  targetHref?: (target: CollectionTarget) => string | undefined;
  readOnly?: boolean;
  filter?: boolean;
  profile?: boolean;
  formAction?: { name: string; disabled: boolean; run: () => unknown };
  save?: (node: ObjectNode) => Promise<void>;
}>();
const emit = defineEmits<{ visit: [target: CollectionTarget] }>();
const rowEditor = inject(recordRowEditor, undefined);
const content = computed(() => {
  const node = props.node;
  return node[nodeType] === "output" || node[nodeType] === "interactions"
    ? node
    : null;
});
const link = computed(() => {
  const node = props.node;
  return node[nodeType] === "recordLink" || node[nodeType] === "collectionLink"
    ? node
    : null;
});
const records = computed(() => props.node as RecordsNode);
const field = computed(() => props.node as FieldNode);
const visible = computed(() =>
  props.node[nodeType] === "object"
    ? props.node.members.filter(nodeReadable)
    : [],
);
const periods = computed(() => {
  const pairs = new Map<string, { start: DateField; end: DateField }>();
  if (props.filter && !props.readOnly)
    for (const start of visible.value) {
      if (
        start[nodeType] !== "date" ||
        !start.periodEndKey ||
        !nodeWritable(start)
      )
        continue;
      const end = visible.value.find((n) => n.key === start.periodEndKey);
      if (end?.[nodeType] === "date" && nodeWritable(end))
        pairs.set(start.key, { start, end });
    }
  return pairs;
});
const runs = computed(() => {
  const result: {
    key: string;
    grouped: boolean;
    entries: Node[];
  }[] = [];
  const ends = new Set(Array.from(periods.value.values(), (p) => p.end));
  for (const entry of visible.value) {
    if (entry[nodeType] === "date" && ends.has(entry)) continue;
    const grouped =
      entry[nodeType] === "object" || entry[nodeType] === "records";
    const previous = result.at(-1);
    if (previous?.grouped === grouped) previous.entries.push(entry);
    else
      result.push({
        key: `${grouped ? "groups" : "fields"}-${entry.key}`,
        grouped,
        entries: [entry],
      });
  }
  return result;
});
</script>
<template>
  <section
    v-if="nodeReadable(node)"
    :aria-label="node.label ?? undefined"
    :class="{ 'zerp-object-node': node[nodeType] === 'object' }"
  >
    <template v-if="node[nodeType] === 'object'">
      <div
        v-for="run in runs"
        :key="run.key"
        class="zerp-direct-form-run"
        :class="{
          'zerp-direct-form': !run.grouped,
          'zerp-direct-form--short':
            !run.grouped && !filter && run.entries.length <= 3,
          'zerp-direct-form--filter': !run.grouped && filter,
        }"
      >
        <Groups
          v-if="run.grouped"
          :entries="run.entries"
          :name="node.label ?? ''"
          :target-href="targetHref"
          @visit="emit('visit', $event)"
          :read-only="readOnly"
          :filter="filter"
          :save="save"
        />
        <template v-else>
          <template v-for="child in run.entries" :key="child.key">
            <PeriodField
              v-if="periods.has(child.key)"
              v-bind="periods.get(child.key)!"
            />
            <Node
              v-else
              :node="child"
              :filter="filter"
              :target-href="targetHref"
              @visit="emit('visit', $event)"
              :read-only="readOnly"
              :class="{
                'zerp-direct-form-wide':
                  !filter && child[nodeType] === 'longText',
              }"
            />
          </template>
        </template>
      </div>
    </template>
    <Records
      v-else-if="node[nodeType] === 'records'"
      :node="records"
      :row-editor="rowEditor?.open"
      :target-href="targetHref"
      @visit="emit('visit', $event)"
      :read-only="readOnly"
    />
    <NodeContent
      v-else-if="content"
      :node="content"
      :target-href="targetHref"
      @visit="emit('visit', $event)"
      :read-only="readOnly"
    />
    <LinkField
      v-else-if="link"
      :node="link"
      :target-href="targetHref"
      @visit="emit('visit', $event)"
    />
    <Field
      v-else
      :node="field"
      :filter="filter"
      :read-only="readOnly || !nodeWritable(node)"
      :scope="sessionScope"
    />
    <NodeActions
      v-if="
        node[nodeType] === 'object' ||
        node[nodeType] === 'output' ||
        (node[nodeType] === 'records' && !rowEditor?.mobile.value)
      "
      :node="node"
      :read-only="readOnly"
      :profile="profile"
      :form-action="formAction"
      :save="save"
    />
  </section>
</template>
<style scoped>
section {
  min-width: 0;
}
.zerp-object-node {
  container-type: inline-size;
}
.zerp-direct-form {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}
.zerp-direct-form-run + .zerp-direct-form-run {
  margin-block-start: 12px;
}
.zerp-direct-form > * {
  min-width: 0;
}
.zerp-direct-form-wide {
  grid-column: 1/-1;
}
@container (min-width:520px) {
  .zerp-direct-form {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@container (min-width:800px) {
  .zerp-direct-form {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.zerp-direct-form--filter {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
@media (width < 600px) {
  .zerp-direct-form--filter {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.zerp-direct-form--short {
  grid-template-columns: 1fr;
}
.zerp-direct-form--filter > .zerp-period {
  grid-column: span 2;
}
@container (min-width: 1120px) {
  .zerp-direct-form--filter > .zerp-period {
    grid-column: span 1;
  }
}
@container (max-width: 570px) {
  .zerp-direct-form--filter > .zerp-period {
    grid-column: 1/-1;
  }
}
</style>
