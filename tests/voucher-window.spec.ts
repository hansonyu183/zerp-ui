import {
  DecimalField,
  ListCollection,
  type Node,
  ObjectNode,
  RecordsNode,
  VOU,
} from "../src/model";
import { DOMWrapper, flushPromises } from "@vue/test-utils";
import { reactive } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  fixture,
  field,
  object,
  operation,
  domainOf,
} from "./fixtures/static-model";
import { render, click, input, route } from "./fixtures/static-host";

let wrapper: Awaited<ReturnType<typeof render>> | undefined;
let width: PropertyDescriptor | undefined;
beforeEach(() => {
  width = Object.getOwnPropertyDescriptor(window, "innerWidth");
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: 390,
  });
  window.dispatchEvent(new Event("resize"));
});
afterEach(() => {
  wrapper?.unmount();
  document.body.innerHTML = "";
  if (width) Object.defineProperty(window, "innerWidth", width);
  window.dispatchEvent(new Event("resize"));
});
function voucher(
  key: string,
  label: string,
  type: string,
  fields: Node[],
): VOU {
  return reactive<VOU>(
    new VOU({
      printable: false,
      readOnly: false,
      key,
      label,
      identity: key,
      businessType: type,
      type,
      number: key,
      status: "草稿",
      members: [
        new ObjectNode({
          key: "header",
          label: "采购信息",
          identity: null,
          printable: false,
          readOnly: false,
          voucherRole: "header",
          members: fields,
          operations: {},
        }),
      ],
      operations: { update: operation() },
    }),
  );
}
const tabs = () => Array.from(document.querySelectorAll('[role="tab"]'));
it("uses business group labels, edits and removes owned rows, and preserves input on minimize", async () => {
  const { model, rows } = fixture();
  const header = field("buyer", "供应商", "原值");
  const record = voucher("AA01", "采购单", "AA", [header]);
  const row = object("line", "商品一", [
    field("quantity", "数量", "1"),
    new RecordsNode({
      key: "batches",
      label: "到货批次",
      voucherRole: "subdetails",
      readOnly: false,
      selected: null,
      items: [object("batch", "批次 A")],
      operations: {},
    }),
  ]);
  const details: RecordsNode = reactive(
    new RecordsNode({
      key: "lines",
      label: "采购商品",
      voucherRole: "details",
      readOnly: false,
      selected: null,
      items: [row],
      operations: {
        remove: {
          disabled: false,
          run(group) {
            group.items = group.items.filter(
              (child) => child !== group.selected,
            );
          },
        },
      },
    }),
  );
  record.members.push(
    details,
    new ObjectNode({
      ...object("end", "采购附注", [field("note", "单据备注")]),
      voucherRole: "tail",
    }),
  );
  rows.items = [record];
  wrapper = await render(model);
  await click("编辑");
  expect(tabs().map((tab) => tab.textContent)).toEqual([
    "采购信息",
    "采购商品",
    "到货批次",
    "采购附注",
  ]);
  await input("供应商").setValue("新值");
  record.members[0].label = "收货信息";
  await flushPromises();
  expect(tabs()[0]?.textContent).toBe("收货信息");
  expect(tabs()[0]?.getAttribute("aria-selected")).toBe("true");
  await click("采购商品");
  const detailRow = document.querySelector<HTMLButtonElement>(
    'table[aria-label="采购商品"] .zerp-record-row-open',
  )!;
  expect(detailRow.textContent).toContain("商品一");
  await new DOMWrapper(detailRow).trigger("click");
  await input("数量").setValue("3");
  await click("返回");
  await click("最小化窗口");
  await click("窗口");
  await click("采购单 AA01");
  expect(tabs()[1]?.getAttribute("aria-selected")).toBe("true");
  await click("删除 商品一");
  expect(details.items).toHaveLength(0);
  expect(tabs().map((tab) => tab.textContent)).not.toContain("到货批次");
  await click("收货信息");
  expect(input("供应商").element.value).toBe("新值");
});
it("opens a model-created child with the same component and restores the parent draft", async () => {
  const { model, rows } = fixture();
  const purchase = voucher("AA01", "采购单", "AA", [field("buyer", "供应商")]);
  const receipts: ListCollection = reactive(
    new ListCollection({
      key: "receipt",
      label: "采购入库单",
      conditions: object("receipt-query", "查询条件"),
      columns: [],
      page: 1,
      pageSize: 10,
      total: 0,
      items: [],
      draft: null,
      selected: null,
      operations: {},
    }),
  );
  model.work.members.push(domainOf(receipts));
  purchase.children = [
    {
      key: "receipt",
      label: "采购入库单",
      collection: receipts,
      create: {
        disabled: false,
        run: vi.fn((source) => {
          expect(source).toBe(purchase);
          const draft = voucher("AB01", "采购入库单", "AB", [
            field("source", "来源单据", source.number),
          ]);
          draft.identity = null;
          receipts.draft = draft;
        }),
      },
    },
  ];
  rows.items = [purchase];
  wrapper = await render(model);
  await click("编辑");
  await input("供应商").setValue("保留草稿");
  await click("创建下级");
  const option = Array.from(
    document.querySelectorAll<HTMLElement>(".v-list-item"),
  ).find((element) => element.textContent?.trim() === "采购入库单");
  expect(option).toBeDefined();
  option!.click();
  await flushPromises();
  expect(purchase.children[0]!.create.run).toHaveBeenCalledOnce();
  expect(receipts.selected).toBe(receipts.draft);
  expect(input("来源单据").element.value).toBe("AA01");
  const childButton = (label: string) =>
    document.querySelector<HTMLButtonElement>(
      `[role="dialog"][aria-label="采购入库单"] button[aria-label="${label}"]`,
    )!;
  childButton("最小化窗口").click();
  await flushPromises();
  await click("创建下级");
  Array.from(document.querySelectorAll<HTMLElement>(".v-list-item"))
    .find((element) => element.textContent?.trim() === "采购入库单")!
    .click();
  await flushPromises();
  expect(purchase.children[0]!.create.run).toHaveBeenCalledOnce();
  childButton("关闭单据窗口").click();
  await flushPromises();
  expect(receipts.selected).toBeNull();
  expect(input("供应商").element.value).toBe("保留草稿");
});

it("refreshes the baseline when saving an existing record removes editing", async () => {
  const { model, rows } = fixture();
  const amount = reactive(
    new DecimalField({
      key: "amount",
      label: "金额",
      value: "0",
      valueScale: 0.01,
      readOnly: false,
      required: false,
      format: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    }),
  );
  const record = voucher("FA01", "存取款单", "FA", [amount]);
  record.operations.update = operation(
    vi.fn(async () => {
      record.readOnly = true;
      delete record.operations.update;
    }),
  );
  rows.items = [record];
  wrapper = await render(model);
  await click("编辑");
  expect(input("金额").element.value).toBe("0.00");
  amount.value = "1234.5";
  await flushPromises();
  expect(input("金额").element.value).toBe("12.35");
  input("金额").element.focus();
  await flushPromises();
  expect(input("金额").element.value).toBe("12.345");
  amount.valueScale = 1;
  await input("金额").setValue("-");
  expect(amount.value).toBe("-");
  amount.valueScale = 0.01;
  await input("金额").setValue("");
  expect(amount.value).toBe("");
  await input("金额").setValue("12.5");
  await click("保存");
  expect(amount.value).toBe("1250");
  await click("关闭单据窗口");
  expect(rows.selected).toBeNull();
});

it.each([
  {
    adopted: true,
    outcome: "closes an adopted read-only voucher without a false prompt",
  },
  {
    adopted: false,
    outcome: "keeps changes on a draft the collection did not adopt",
  },
])("$outcome", async ({ adopted }) => {
  const { model, rows } = fixture();
  // 本例只验证保存后的草稿归属。使用金额字段，避免 jsdom 计算手机只读文本的自动高度。
  const amount = reactive(
    new DecimalField({
      key: "amount",
      label: "金额",
      value: "1",
      readOnly: false,
      required: false,
    }),
  );
  const draft = voucher("new", "存取款单", "FA", [amount]);
  draft.identity = null;
  draft.operations.update = operation(
    vi.fn(async () => {
      draft.identity = "FA01";
      draft.readOnly = true;
      delete draft.operations.update;
      if (adopted) rows.items.push(draft);
      rows.draft = null;
      rows.selected = draft;
    }),
  );
  rows.operations.create = operation(
    vi.fn(async () => {
      rows.draft = draft;
    }),
  );

  route(rows);
  wrapper = await render(model);
  await click("新增");
  const amountInput = await vi.waitFor(() => {
    expect(rows.selected).toBe(draft);
    const control = input("金额");
    expect(control.element.closest("[inert]")).toBeNull();
    return control;
  });
  await amountInput.setValue("125");
  await click("保存");
  await vi.waitFor(() =>
    expect(
      document.querySelector<HTMLButtonElement>(
        '[role="dialog"][aria-label="存取款单"] button[aria-label="关闭单据窗口"]',
      )?.disabled,
    ).toBe(false),
  );
  expect(rows.items.includes(draft)).toBe(adopted);
  expect(amount.value).toBe("125");

  await click("关闭单据窗口");
  const confirmation = document.querySelector('[aria-label="关闭窗口？"]');
  if (adopted) {
    expect(confirmation).toBeNull();
    expect(rows.selected).toBeNull();
  } else {
    expect(confirmation).not.toBeNull();
    expect(rows.selected).toBe(draft);
  }
});

it("keeps the owned-row deletion target stable during a pending callback", async () => {
  const { model, rows } = fixture();
  const record = voucher("AA01", "采购单", "AA", []);
  const first = object("first", "第一项");
  const second = object("second", "第二项");
  let finish!: () => void;
  const details: RecordsNode = reactive(
    new RecordsNode({
      key: "details",
      label: "商品",
      voucherRole: "details",
      readOnly: false,
      items: [first, second],
      selected: null,
      operations: {
        remove: {
          disabled: false,
          async run(group) {
            await new Promise<void>((resolve) => {
              finish = resolve;
            });
            group.items = group.items.filter((row) => row !== group.selected);
          },
        },
      },
    }),
  );
  record.members.push(details);
  rows.items = [record];
  wrapper = await render(model);
  await click("编辑");
  await click("商品");
  await click("删除 第一项");
  const secondButton = document.querySelector<HTMLButtonElement>(
    'button[aria-label="删除 第二项"]',
  )!;
  expect(secondButton.disabled).toBe(true);
  secondButton.click();
  finish();
  await flushPromises();
  expect(details.items).toEqual([second]);
});

it("closes the voucher window after the consumer confirms deletion", async () => {
  const { model, rows } = fixture();
  const record = voucher("AA01", "采购单", "AA", []);
  record.operations.delete = operation(
    vi.fn(async () => {
      rows.items = [];
    }),
  );
  rows.items = [record];
  wrapper = await render(model);
  await click("编辑");
  await click("更多单据操作");
  const remove = Array.from(
    document.querySelectorAll<HTMLElement>(".v-list-item"),
  ).find((element) => element.textContent?.trim() === "删除");
  expect(remove).toBeDefined();
  remove!.click();
  await flushPromises();
  expect(record.operations.delete.run).toHaveBeenCalledOnce();
  expect(rows.items).toHaveLength(0);
  expect(rows.selected).toBeNull();
});

it.each([390, 1280])(
  "keeps a single voucher section together at %i px",
  async (value) => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value });
    window.dispatchEvent(new Event("resize"));
    const { model, rows } = fixture();
    const record = Object.assign(
      voucher("X01", "收支单", "X", [field("account", "账户")]),
      { singleSection: true },
    );
    const line = object("line", "费用", [field("abstract", "摘要", "原值")]);
    record.members.push(
      new RecordsNode({
        key: "lines",
        label: "明细",
        voucherRole: "details",
        readOnly: false,
        selected: null,
        items: [line],
        operations: {},
      }),
      new ObjectNode({
        ...object("end", "经办", [field("note", "备注")]),
        voucherRole: "tail",
      }),
    );
    rows.items = [record];
    wrapper = await render(model);
    await click("编辑");
    expect(tabs()).toHaveLength(0);
    expect(document.querySelector(".zerp-record-directory")).toBeNull();
    const table = document.querySelector('section[aria-label="明细"]')!;
    expect(
      input("账户").element.compareDocumentPosition(table) &
        window.Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      input("备注").element.compareDocumentPosition(table) &
        window.Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
    if (value === 390)
      await new DOMWrapper(
        table.querySelector(".zerp-record-row-open")!,
      ).trigger("click");
    await input("摘要").setValue("改后");
    expect(line.members[0]).toMatchObject({ value: "改后" });
    if (value === 390) await click("返回");
    line.members.push(
      new RecordsNode({
        key: "parts",
        label: "分摊",
        voucherRole: "subdetails",
        readOnly: false,
        selected: null,
        items: [],
        operations: {},
      }),
    );
    await flushPromises();
    expect(tabs().map((tab) => tab.textContent)).toContain("分摊");
  },
);

it.each([true, false])(
  "keeps the correct close prompt after approval (saved: %s)",
  async (saved) => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 1280,
    });
    window.dispatchEvent(new Event("resize"));
    const { model, rows } = fixture();
    const note = field("note", "摘要", "原值");
    const record = voucher("X01", "收支单", "X", [note]);
    record.operations.approve = operation(
      vi.fn(async () => {
        if (saved) note.value = "回读值";
        record.readOnly = true;
        delete record.operations.update;
        delete record.operations.approve;
      }),
    );
    rows.items = [record];
    wrapper = await render(model);
    await click("编辑");
    await input("摘要").setValue("修改");
    async function press(label: string) {
      const button = Array.from(
        document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'),
      ).find((b) => b.textContent?.trim() === label)!;
      button.click();
      await flushPromises();
    }
    if (saved) await press("保存");
    await press("审批");
    expect(record.readOnly).toBe(true);
    expect(note.value).toBe(saved ? "回读值" : "修改");
    await click("关闭");
    expect(!!document.querySelector('[aria-label="关闭窗口？"]')).toBe(!saved);
  },
);

it.each([390, 1440])(
  "creates and copies a voucher from its own footer at %i",
  async (value) => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value });
    window.dispatchEvent(new Event("resize"));
    const { model, rows } = fixture();
    const record = voucher("FA01", "存取款单", "FA", [
      field("note", "备注", "原单"),
    ]);
    rows.items = [record];
    const create = (note: string) => {
      const draft = voucher("new", "存取款单", "FA", [
        field("note", "备注", note),
      ]);
      draft.identity = null;
      rows.draft = draft;
    };
    const copy = vi.fn((source: ObjectNode) => {
      expect(source).toBe(record);
      create("副本");
    });
    rows.operations.create = {
      disabled: false,
      run: () => create("默认"),
      copy,
    };
    wrapper = await render(model);
    const actions = () =>
      document.querySelector(".zerp-record-dialog__actions")!;
    await click("编辑");
    await input("备注").setValue("未保存");
    expect(
      actions().querySelector('[aria-label="复制新增"] .mdi-content-copy'),
    ).not.toBeNull();
    await click("复制新增");
    await click("取消");
    expect(copy).not.toHaveBeenCalled();
    await click("复制新增");
    await click("继续切换");
    expect(input("备注").element.value).toBe("副本");
    expect(actions().querySelector('[aria-label="新增"]')).toBeNull();
    await click(value === 390 ? "关闭单据窗口" : "关闭");
    await click("编辑");
    expect(
      actions().querySelector('[aria-label="新增"] .mdi-plus'),
    ).not.toBeNull();
    actions().querySelector<HTMLButtonElement>('[aria-label="新增"]')!.click();
    await flushPromises();
    expect(input("备注").element.value).toBe("默认");
  },
);
