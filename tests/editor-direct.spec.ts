import {
  DateField,
  DecimalField,
  MoneyField,
  ObjectNode,
  RecordsNode,
  VOU,
} from "../src/model";
import { flushPromises } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { fixture, field, object, operation } from "./fixtures/static-model";
import { render, click, input } from "./fixtures/static-host";

let wrapper: Awaited<ReturnType<typeof render>> | undefined;
const originalWidth = window.innerWidth;
function viewport(width: number) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: width,
  });
  window.dispatchEvent(new Event("resize"));
}
afterEach(() => {
  wrapper?.unmount();
  viewport(originalWidth);
  document.body.innerHTML = "";
});
it("shows record loading only while the dialog reads the record", async () => {
  const { model, rows, record, name } = fixture();
  let finishRead!: () => void;
  let finishSave!: () => void;
  let failRead!: (error: Error) => void;
  record.load = operation(
    vi
      .fn<() => Promise<void>>()
      .mockImplementationOnce(async () => {
        await new Promise<void>((resolve) => {
          finishRead = resolve;
        });
        name.value = "已读取的名称";
      })
      .mockImplementationOnce(
        () =>
          new Promise<void>((_, reject) => {
            failRead = reject;
          }),
      ),
  ).run;
  record.operations.update = operation(
    vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishSave = resolve;
        }),
    ),
  );
  wrapper = await render(model);
  const dialog = () => document.querySelector('[role="dialog"]');
  const status = () => dialog()?.querySelector('[role="status"]')?.textContent;

  await click("编辑");
  expect(status()).toBe("正在读取…");
  finishRead();
  await flushPromises();
  expect(status()).toBe("");
  expect(input("名称").element.value).toBe("已读取的名称");

  await click("保存");
  expect(record.operations.update.run).toHaveBeenCalledOnce();
  expect(status()).toBe("");
  finishSave();
  await flushPromises();
  await click("关闭");
  expect(rows.selected).toBeNull();

  model.session = {
    state: "ready",
    owner: { ledger: "synthetic", operator: "another", generation: "2" },
  };
  await flushPromises();
  await click("编辑");
  expect(status()).toBe("正在读取…");
  failRead(Error("合成读取失败"));
  await flushPromises();
  expect(status()).toBe("");
  expect(
    wrapper.get('[aria-label="页面消息"] [role="alert"]').text(),
  ).toContain("操作失败");
});
it("uses ordered Material groups on mobile and displays the same model inline on desktop", async () => {
  viewport(390);
  const { model, record } = fixture();
  const first = field("first", "第一字段", "one"),
    second = field("second", "第二字段", "two");
  record.members = [
    object("second-group", "第二组", [
      second,
      object("nested-one", "子组一", [field("one", "子字段一", "nested one")]),
      object("nested-two", "子组二", [field("two", "子字段二", "nested two")]),
    ]),
    object("first-group", "第一组", [first]),
    object("hidden-group", "隐藏组", [field("secret", "不可见", "hidden")]),
  ];
  record.members[2]!.readable = false;
  wrapper = await render(model);
  await click("编辑");
  const tabs = Array.from(
    document.querySelectorAll<HTMLElement>('.zerp-record-tabs [role="tab"]'),
  );
  expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
    "第二组",
    "第一组",
  ]);
  expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
  await input("第二字段").setValue("changed");
  tabs[0]!.focus();
  tabs[0]!.dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
  );
  await flushPromises();
  expect(tabs[1]!.getAttribute("aria-selected")).toBe("true");
  tabs[0]!.click();
  await flushPromises();
  expect(input("第二字段").element.value).toBe("changed");
  expect(document.body.textContent).not.toContain("不可见");

  viewport(1440);
  await flushPromises();
  const dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.querySelector('[role="tablist"]')).toBeNull();
  expect(
    Array.from(dialog.querySelectorAll("h3, h4"), (heading) =>
      heading.textContent?.trim(),
    ),
  ).toEqual(["第二组", "子组一", "子组二", "第一组"]);
  expect(input("子字段一").element.value).toBe("nested one");
  expect(input("子字段二").element.value).toBe("nested two");
  expect(input("第一字段").element.value).toBe("one");
  expect(input("第二字段").element.value).toBe("changed");
  expect(dialog.textContent).not.toContain("不可见");

  record.members[1]!.readable = false;
  await flushPromises();
  expect(dialog.querySelector('[aria-label="第一字段"]')).toBeNull();
  expect(dialog.querySelector("nav")).toBeNull();
  viewport(390);
  await flushPromises();
  expect(input("第二字段").element.value).toBe("changed");
});
it("does not manufacture Tabs for zero or a single visible group", async () => {
  const { model, record } = fixture();
  record.members = [object("only", "唯一组", [field()])];
  wrapper = await render(model);
  await click("编辑");
  expect(document.querySelector('[role="tablist"]')).toBeNull();
  expect(input("名称").exists()).toBe(true);
  record.members = [];
  await flushPromises();
  expect(document.querySelector('[role="tablist"]')).toBeNull();
});
it("scales prices and amounts exactly before display and reverses edits before save", async () => {
  const { model, rows, record } = fixture();
  const price = new DecimalField({
    key: "price",
    label: "单价",
    value: "1.23456",
    valueScale: 10,
    readOnly: false,
    required: false,
    format: { maximumFractionDigits: 2 },
  });
  const money = new MoneyField({
    key: "money",
    label: "金额",
    value: "9007199254740993123.5",
    valueScale: 0.01,
    readOnly: false,
    required: false,
    format: { maximumFractionDigits: 2 },
  });
  record.members = [price, money];
  rows.columns = [
    { key: price.key, label: "单价" },
    { key: money.key, label: "金额" },
  ];
  const save = vi.fn();
  record.operations.update = {
    disabled: false,
    async run() {
      save(price.value, money.value);
    },
  };
  wrapper = await render(model);
  expect(document.body.textContent).toContain("12.35");
  expect(document.body.textContent).toContain("90071992547409931.24");
  await click("编辑");
  expect(input("单价").element.value).toBe("12.3456");
  expect(input("金额").element.value).toBe("90071992547409931.235");
  await input("单价").setValue("-");
  expect(input("单价").element.value).toBe("-");
  expect(price.value).toBe("1.23456");
  await input("单价").setValue("-.125");
  await input("金额").setValue("12.");
  expect(input("金额").element.value).toBe("12.");
  await input("金额").setValue("12.345");
  await click("保存");
  expect(save).toHaveBeenCalledExactlyOnceWith("-0.0125", "1234.5");
});

it("writes owned detail edits to the model before the parent save", async () => {
  const { model, record } = fixture();
  const quantity = field("quantity", "数量", "2");
  const rows: RecordsNode = new RecordsNode({
    key: "lines",
    label: "明细",
    readOnly: false,
    items: [object("line", "明细行", [quantity])],
    selected: null,
    operations: {
      create: operation(
        vi.fn(async () => {
          rows.items.push(
            object("new", "明细行", [field("quantity", "数量", "1")]),
          );
        }),
      ),
    },
  });
  record.members = [rows];
  wrapper = await render(model);
  await click("编辑");
  await input("数量").setValue("3");
  expect(quantity.value).toBe("3");
  expect(input("数量").element.value).toBe("3");
  expect(record.operations.update!.run).not.toHaveBeenCalled();
  await click("保存");
  expect(record.operations.update!.run).toHaveBeenCalledTimes(1);
});

it.each([1440, 390])(
  "shares ordered readable detail members at width %i",
  async (width) => {
    const previousWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: width,
    });
    window.dispatchEvent(new Event("resize"));
    try {
      const { model, record } = fixture();
      const first = object("one", "第一项", [
        field("z-note", "备注", ""),
        field("a-quantity", "数量", "0"),
        field("hidden", "隐藏字段", "标签隐藏值"),
        field("restricted", "权限字段", "第一行的值"),
      ]);
      const second = object("two", "第二项", [
        field("z-note", "备注", "次行"),
        field("a-quantity", "数量", "2"),
        field("hidden", "隐藏字段", "另一个标签隐藏值"),
        field("restricted", "权限字段", "第二行的值"),
      ]);
      const detail: RecordsNode = new RecordsNode({
        key: "lines",
        label: "明细",
        readOnly: false,
        items: [],
        selected: null,
        operations: {},
      });
      record.members.push(detail);
      first.members[2]!.readable = false;
      second.members[2]!.readable = false;
      second.members[3]!.readable = false;
      wrapper = await render(model);
      await click("编辑");
      await click("明细");
      const view = () => document.querySelector(".zerp-direct-records")!;
      expect(view().textContent).toContain("暂无记录");
      expect(view().querySelector("table, .zerp-record-row")).toBeNull();

      const group = record.members.at(-1) as RecordsNode;
      group.items = [first, second];
      await flushPromises();
      expect(view().textContent).not.toMatch(
        /权限字段|隐藏值|行成员定义不一致/,
      );
      if (width === 390) {
        const row = view().querySelector<HTMLButtonElement>(
          ".zerp-record-row-open",
        )!;
        expect(
          Array.from(row.querySelectorAll("span > span"), (label) =>
            label.textContent?.trim(),
          ),
        ).toEqual(["备注", "数量 0"]);
        row.click();
        await flushPromises();
      } else {
        expect(
          Array.from(view().querySelectorAll("th"), (label) =>
            label.textContent?.trim(),
          ),
        ).toEqual(["备注", "数量"]);
      }
      expect(input("备注").element.value).toBe("");
      expect(input("数量").element.value).toBe("0");
      if (width === 390) await click("返回");

      group.items[1]!.members.reverse();
      await flushPromises();
      expect(document.querySelector('[role="alert"]')?.textContent).toContain(
        "第 1 项与第 2 项的行成员定义不一致",
      );
      group.items[1]!.members.reverse();
      await flushPromises();
      expect(document.querySelector('[role="alert"]')).toBeNull();
      group.items[1]!.members.pop();
      await flushPromises();
      const error = document.querySelector('[role="alert"]');
      expect(error?.textContent).toContain(
        "第 1 项与第 2 项的行成员定义不一致",
      );
      expect(error?.textContent).not.toMatch(/权限字段|restricted/);
    } finally {
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        value: previousWidth,
      });
      window.dispatchEvent(new Event("resize"));
    }
  },
);

it("keeps the primary record action in reach on phones and gathers secondary actions", async () => {
  const previousWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: 390,
  });
  window.dispatchEvent(new Event("resize"));
  try {
    const { model, record } = fixture();
    record.load = vi.fn(async () => {});
    record.operations.delete = operation();
    record.operations.reconcile = operation();
    wrapper = await render(model);
    await click("编辑");
    const dialog = document.querySelector('[role="dialog"]')!;
    const buttons = () =>
      Array.from(dialog.querySelectorAll<HTMLButtonElement>("button"));
    expect(
      buttons().some((button) => button.textContent?.trim() === "保存"),
    ).toBe(true);
    expect(
      buttons().some((button) => button.textContent?.trim() === "删除"),
    ).toBe(false);
    buttons()
      .find((button) => button.getAttribute("aria-label") === "更多操作")!
      .click();
    await flushPromises();
    await click("核对结果");
    expect(record.operations.reconcile.run).toHaveBeenCalledTimes(1);
  } finally {
    if (previousWidth)
      Object.defineProperty(window, "innerWidth", previousWidth);
    window.dispatchEvent(new Event("resize"));
  }
}, 30_000);

it.each([
  ["runs available voucher undo from a read-only record", "undo", "撤销"],
  ["sends a read-only voucher", "send", "发送"],
  ["withdraws a read-only voucher", "withdraw", "撤回"],
  ["completes a read-only voucher", "complete", "完成"],
  ["completes a mobile voucher", "complete", "完成", 390],
  ["reopens a mobile voucher", "uncomplete", "取消完成", 390],
  ["reopens a read-only voucher", "uncomplete", "取消完成"],
  [
    "runs available voucher approval from a read-only record",
    "approve",
    "审批",
  ],
  [
    "runs available voucher approval reversal from a read-only record",
    "unapprove",
    "取消审批",
  ],
])(
  "%s",
  async (_title, action, label, width = 0) => {
    if (width) viewport(width);
    const { model, record, rows, name } = fixture();
    let finish!: () => void;
    const command = operation(
      vi.fn(async () => {
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
        name.value = "操作后的记录";
        command.disabled = true;
      }),
    );
    const voucher: ObjectNode = new VOU({
      ...record,

      type: "AA",
      businessType: "voucher.AA",
      number: "AA",
      members: [
        new ObjectNode({
          key: "header",
          label: "表头",
          voucherRole: "header",
          identity: null,
          readOnly: false,
          printable: false,
          members: [],
          operations: {},
        }),
        ...record.members,
      ],
      operations: { [action]: command },
    });
    rows.items = [voucher];
    wrapper = await render(model);
    const inMenu = action === "complete" || action === "uncomplete";
    if (inMenu)
      expect(document.querySelector(`[aria-label="${label}"]`)).toBeNull();
    await click("查看");
    const window = document.querySelector('[role="dialog"]')!;
    if (inMenu) {
      expect(window.textContent).not.toContain(label);
      await click(width ? "更多单据操作" : "更多操作");
    }
    const button = inMenu
      ? document.querySelector<HTMLElement>(".v-overlay--active .v-list-item")!
      : [...window.querySelectorAll("button")].find(
          (element) => element.textContent?.trim() === label,
        )!;
    expect(button.textContent?.trim()).toBe(label);
    if (!width) expect(input("名称").attributes("readonly")).toBeDefined();
    button.click();
    button.click();
    await flushPromises();
    expect(command.run).toHaveBeenCalledOnce();
    expect(width ? name.value : input("名称").element.value).toBe("initial");
    finish();
    await flushPromises();
    expect(width ? name.value : input("名称").element.value).toBe(
      "操作后的记录",
    );
    if (inMenu) expect(window.querySelector('[aria-label^="更多"]')).toBeNull();
    expect(
      [...window.querySelectorAll("button")].some(
        (element) => element.textContent?.trim() === label,
      ),
    ).toBe(false);
  },
  30_000,
);

it("localizes the calendar without changing compact dates", async () => {
  const { model, record } = fixture();
  const date = new DateField({
    key: "date",
    label: "日期",
    value: "2026-11-29",
    readOnly: false,
    required: false,
  });
  record.members.push(date);
  const language = vi
    .spyOn(navigator, "language", "get")
    .mockReturnValue("zh-CN");
  try {
    wrapper = await render(model);
    await click("编辑");
    await input("日期").trigger("click");
    await flushPromises();
    const calendar = () =>
      document.querySelector(".v-date-picker")?.textContent;
    expect(calendar()).toContain("11月");
    language.mockReturnValue("en-US");
    window.dispatchEvent(new Event("languagechange"));
    await flushPromises();
    expect(calendar()).toContain("Nov");
    expect(input("日期").element.value).toBe("20261129");
    expect(date.value).toBe("2026-11-29");
  } finally {
    language.mockRestore();
  }
});

it("keeps both dates independently editable on a single period line", async () => {
  const { model, rows } = fixture();
  const fields = ["开始日期", "结束日期"].map(
    (label, i) =>
      new DateField({
        key: i ? "end" : "start",
        label,
        value: i ? "2026-12-22" : "2026-12-01",
        readOnly: false,
        required: false,
      }),
  );
  fields[0]!.periodEndKey = "end";
  fields[0]!.periodLabel = "接单期间";
  rows.conditions.members.push(...fields);
  wrapper = await render(model);
  const period = wrapper.get(".zerp-period");
  expect(period.get("legend").text()).toBe("接单期间");
  const dates = period.findAll("input");
  expect(dates.map((d) => d.element.value)).toEqual(["20261201", "20261222"]);
  await dates[0]!.setValue("20261205");
  expect(fields.map((f) => f.value)).toEqual(["2026-12-05", "2026-12-22"]);
  await period.get('[aria-label="清空期间"]').trigger("click");
  expect(fields.map((f) => f.value)).toEqual(["", ""]);
});

it.each([390, 1280])(
  "creates independent objects from the editor at %i",
  async (width) => {
    viewport(width);
    const { model, rows, record, name } = fixture();
    function draft(value: string) {
      const node = object("r1", "记录", [field("name", "名称", value)]);
      node.identity = null;
      node.operations.update = operation();
      rows.draft = node;
    }
    const copy = vi.fn((source: ObjectNode) => {
      expect(source).toBe(record);
      draft(name.value);
    });
    rows.operations.create = { disabled: true, run: () => draft("默认"), copy };
    wrapper = await render(model);
    await click("编辑");
    const actions = () =>
      document.querySelector(".zerp-record-dialog__actions")!;
    expect(actions().querySelector('[aria-label="新增"]')).toBeNull();
    rows.operations.create.disabled = false;
    await flushPromises();
    await input("名称").setValue("来源");
    expect(
      actions().querySelector('[aria-label="复制新增"] .mdi-content-copy'),
    ).not.toBeNull();
    await click("复制新增");
    await click("取消");
    expect(copy).not.toHaveBeenCalled();
    await click("复制新增");
    await click("继续切换");
    expect(rows.selected).toBe(rows.draft);
    expect(input("名称").element.value).toBe("来源");
    await input("名称").setValue("副本");
    expect(name.value).toBe("来源");
    await click("关闭");
    await click("关闭窗口");
    await click("编辑");
    expect(
      actions().querySelector('[aria-label="新增"] .mdi-plus'),
    ).not.toBeNull();
    actions().querySelector<HTMLButtonElement>('[aria-label="新增"]')!.click();
    await flushPromises();
    expect(input("名称").element.value).toBe("默认");
  },
);
