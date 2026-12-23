// 按业务类型维护窗口、前台窗口和编辑基准，处理同类记录切换。
import {
  computed,
  onBeforeUnmount,
  shallowReactive,
  shallowRef,
  toRaw,
  watch,
} from "vue";
import type {
  ListCollection,
  ObjectNode,
  Operation,
  VoucherChild,
} from "../../../model/business-model";
import { nodeOperation } from "../../../model/operations";
import { useDisplay } from "vuetify";
import { isPending } from "../../usePending";
import { canSelectRecord, readable } from "../../nodes";
import { runWithFeedback } from "../../feedback";
import { readRecord } from "../reads";
import { sessionVersion } from "../../session";
import { edited, recordValues, updateBaseline } from "./record-values";

export type RecordRequest = {
  collection: ListCollection;
  record: ObjectNode;
  focus?: () => HTMLElement | null;
  print?: boolean;
  resolvedId?: string;
  parent?: RecordWindow;
};

export type RecordWindow = Omit<RecordRequest, "resolvedId"> & {
  type: string;
  key: number;
  printKey: number;
  baseline: ReturnType<typeof recordValues> | "loading" | "failed";
  saving: boolean;
  creating: boolean;
  minimized: boolean;
  level: number;
  cascade: number;
  position?: { left: number; top: number };
};

type WindowConfirmation =
  | { kind: "switch"; request: RecordRequest }
  | { kind: "create"; entry: RecordWindow; copy: boolean }
  | { kind: "close"; entry: RecordWindow };

export type RecordWindowsState = ReturnType<typeof useRecordWindows>;

export function useRecordWindows() {
  // 业务类型作为窗口键。同类切换前检查未保存编辑。
  const windows = shallowReactive(new Map<string, RecordWindow>());
  let key = 0;
  let level = 0;
  const { xs } = useDisplay();
  const confirm = shallowRef<WindowConfirmation>();
  const visible = computed(() =>
    [...windows.values()].filter((entry) => readable(entry.record)),
  );
  const ranked = computed(() =>
    [...visible.value].sort((a, b) => b.level - a.level),
  );
  const stacked = computed(() =>
    ranked.value.filter((entry) => !entry.minimized),
  );
  const foreground = computed(() => stacked.value[0]);
  const collected = computed(() =>
    ranked.value.filter(
      (entry) => entry.minimized || (xs.value && entry !== foreground.value),
    ),
  );

  function activate(entry: RecordWindow) {
    if (confirm.value || !visible.value.includes(entry)) return;
    entry.minimized = false;
    entry.level = ++level;
  }

  function resumeParent(entry: RecordWindow) {
    const parent = entry.parent;
    if (parent && !parent.minimized) activate(parent);
  }

  function managementLocked(entry: RecordWindow) {
    return (
      entry.saving ||
      entry.creating ||
      (entry.baseline !== "loading" && isPending(entry.record))
    );
  }
  watch(
    sessionVersion,
    () => {
      windows.clear();
      confirm.value = undefined;
      level = 0;
    },
    { flush: "sync" },
  );

  onBeforeUnmount(() => windows.clear());

  function open(request: RecordRequest, confirmed = false) {
    if (confirm.value) return false;
    const { record, collection, resolvedId } = request;
    const type = record.businessType;
    if (
      !type ||
      !readable(collection) ||
      !(resolvedId === undefined
        ? readable(record)
        : record.identity === resolvedId && canSelectRecord(collection, record))
    )
      return false;
    const existing = windows.get(type);
    if (
      existing &&
      readable(existing.record) &&
      (toRaw(existing.record) === toRaw(record) ||
        (record.identity !== null &&
          existing.record.identity === record.identity))
    ) {
      activate(existing);
      if (existing.saving) return true;
      existing.print = request.print;
      if (request.print) existing.printKey++;
      return true;
    }
    if (existing && managementLocked(existing)) return false;
    if (
      existing &&
      !confirmed &&
      typeof existing.baseline !== "string" &&
      edited(existing.record, existing.baseline)
    ) {
      confirm.value = { kind: "switch", request };
      return true;
    }
    const session = sessionVersion.value;
    if (existing) clearSelection(existing, true);
    if (session !== sessionVersion.value) return false;
    collection.selected = record;
    if (
      session !== sessionVersion.value ||
      !readable(record) ||
      collection.selected !== record
    )
      return false;
    const { resolvedId: _resolvedId, ...selection } = request;
    const slot = stacked.value.length % 9;
    const entry: RecordWindow = shallowReactive({
      ...selection,
      type,
      key: ++key,
      printKey: 0,
      baseline: "loading",
      saving: false,
      creating: false,
      minimized: false,
      level: ++level,
      cascade: existing?.cascade ?? Math.ceil(slot / 2) * (slot % 2 ? 24 : -24),
      position: existing?.position,
    });
    windows.set(type, entry);
    void load(entry);
    return true;
  }
  async function load(entry: RecordWindow) {
    const current = () => windows.get(entry.type) === entry;
    const pending = readRecord(entry.record, current);
    const loaded = pending ? await pending : true;
    if (current())
      entry.baseline =
        loaded && readable(entry.record)
          ? recordValues(entry.record)
          : "failed";
  }
  function retry(entry: RecordWindow) {
    if (entry.baseline !== "failed") return;
    entry.baseline = "loading";
    void load(entry);
  }
  function clearSelection(entry: RecordWindow, discardDraft = false) {
    if (entry.collection.selected === entry.record)
      entry.collection.selected = null;
    if (discardDraft && entry.collection.draft === entry.record)
      entry.collection.draft = null;
  }
  function close(entry: RecordWindow) {
    if (windows.get(entry.type) !== entry) return;
    const wasForeground = foreground.value === entry;
    windows.delete(entry.type);
    clearSelection(entry);
    if (wasForeground) resumeParent(entry);
  }
  function requestClose(entry: RecordWindow) {
    if (
      confirm.value ||
      managementLocked(entry) ||
      !visible.value.includes(entry)
    )
      return;
    if (
      typeof entry.baseline !== "string" &&
      edited(entry.record, entry.baseline)
    )
      confirm.value = { kind: "close", entry };
    else close(entry);
  }
  function minimize(entry: RecordWindow) {
    if (confirm.value || managementLocked(entry)) return;
    const wasForeground = foreground.value === entry;
    entry.minimized = true;
    if (wasForeground) resumeParent(entry);
  }
  function adjacent(entry: RecordWindow, offset: -1 | 1) {
    const rows = entry.collection.items.filter(
      (row) => row.businessType === entry.type && readable(row),
    );
    const index = rows.findIndex(
      (row) =>
        row === entry.record ||
        (entry.record.identity !== null &&
          row.identity === entry.record.identity),
    );
    return index < 0 ? undefined : rows[index + offset];
  }
  function move(entry: RecordWindow, offset: -1 | 1) {
    const record = adjacent(entry, offset);
    if (record)
      open({
        collection: entry.collection,
        record,
        focus: entry.focus,
        parent: entry.parent,
      });
  }
  async function createRecord(
    entry: RecordWindow,
    {
      child,
      trigger,
      copy = false,
      confirmed = false,
    }: {
      child?: VoucherChild;
      trigger?: HTMLElement | null;
      copy?: boolean;
      confirmed?: boolean;
    },
  ) {
    const source = entry.record;

    const collection = child?.collection ?? entry.collection;
    const operation = child?.create ?? collection.operations.create;
    const previous = collection.draft;
    const identity = source.identity;
    if (!operation) return;
    const valid = () =>
      windows.get(entry.type) === entry &&
      foreground.value === entry &&
      source.identity === identity &&
      readable(source) &&
      readable(collection) &&
      (child
        ? source.family === "voucher" &&
          source.children?.includes(child) &&
          child.create === operation
        : collection.operations.create === operation) &&
      !operation.disabled;
    if (!valid() || managementLocked(entry)) return;
    if (
      source.family !== "voucher" &&
      !confirmed &&
      typeof entry.baseline !== "string" &&
      edited(source, entry.baseline)
    ) {
      confirm.value = { kind: "create", entry, copy };
      return;
    }
    if (previous?.family === "voucher") {
      const draftWindow = windows.get(previous.businessType);
      if (draftWindow?.record === previous && readable(previous)) {
        activate(draftWindow);
        return;
      }
    }
    entry.creating = true;
    let created: boolean | undefined;
    try {
      created = await runWithFeedback(
        collection,
        () => {
          if (child && source.family === "voucher")
            return child.create.run(source);
          const create = collection.operations.create;
          return copy ? create?.copy?.(source) : create?.run();
        },
        () => !!valid(),
        source,
        true,
      );
    } finally {
      entry.creating = false;
    }
    const record = collection.draft;
    if (!created || !valid() || record === previous || !record) return;
    open(
      {
        collection,
        record,
        parent: child ? entry : entry.parent,
        focus: child ? () => trigger ?? null : entry.focus,
      },
      confirmed,
    );
  }
  function resolveConfirmation(accepted: boolean) {
    const pending = confirm.value;
    confirm.value = undefined;
    if (!accepted || !pending) return;
    if (pending.kind === "switch") open(pending.request, true);
    else if (pending.kind === "create")
      void createRecord(pending.entry, { copy: pending.copy, confirmed: true });
    else if (!managementLocked(pending.entry)) close(pending.entry);
  }
  async function save(
    entry: RecordWindow,
    node: ObjectNode,
    action = "update",
  ) {
    const baseline = entry.baseline;
    const current = () =>
      nodeOperation(node, action) as Operation<ObjectNode> | undefined;
    const operation = current();
    if (
      entry.saving ||
      typeof baseline === "string" ||
      !operation ||
      operation.disabled
    )
      return;
    // Workflow readback replaces confirmed values but does not save local edits.
    const refresh = action === "update" || !edited(node, baseline);
    const identity = node.identity;
    const raw = toRaw(node);
    // A successful save may leave the selected record read-only.
    const adoptedReadOnly = () =>
      !!node.identity &&
      node.readOnly &&
      !node.operations.update &&
      toRaw(entry.record) === raw &&
      toRaw(entry.collection.selected) === raw &&
      toRaw(entry.collection.draft) !== raw &&
      (identity !== null ||
        entry.collection.items.some((item) => toRaw(item) === raw));
    entry.saving = true;
    try {
      const result = await runWithFeedback(
        node,
        () => operation.run(node),
        () => {
          if (
            windows.get(entry.type) !== entry ||
            (identity !== null && node.identity !== identity)
          )
            return false;
          const active = current();
          return (
            (active === operation ||
              (action === "update" ? adoptedReadOnly() : !active)) &&
            readable(node)
          );
        },
        node,
        true,
      );
      if (result && refresh && windows.get(entry.type) === entry) {
        entry.baseline = updateBaseline(entry.record, baseline, node);
      }
    } finally {
      entry.saving = false;
    }
  }
  return {
    visible,
    collected,
    confirm,
    foreground,
    managementLocked,
    activate,
    minimize,
    adjacent,
    move,
    createRecord,
    close,
    requestClose,
    resolveConfirmation,
    save,
    retry,
    open,
  };
}
