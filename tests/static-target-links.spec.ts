import {
  ObjectNode,
  RecordLinkField,
  RecordsNode,
  TextField,
  VOU,
  Workbench,
} from "../src/model";
import { afterEach, expect, it, vi } from "vitest";
import { watch } from "vue";
import { flushPromises } from "@vue/test-utils";

import { domainOf, field, fixture, object } from "./fixtures/static-model";
import { click, input, render, route } from "./fixtures/static-host";

let wrapper: Awaited<ReturnType<typeof render>> | undefined;
afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = "";
});

function setup() {
  const f = fixture();
  const offPage = object("off-page", "外页记录", [
    field("name", "名称", "外页"),
  ]);
  const shortcut = object("shortcut", "快捷入口", [
    field("title", "名称", "最近记录"),
  ]);
  const records = (key: string, items: ObjectNode[] = []): RecordsNode =>
    new RecordsNode({
      key,
      label: key,
      items,
      readOnly: true,
      selected: null,
      operations: {},
    });
  f.model.work.workbench = new Workbench({
    key: "home",
    label: "工作台",
    information: records("信息"),
    vouchers: records("单据", [shortcut]),
    reports: records("报表"),
    masters: records("资料"),
    targets: new Map([[shortcut, { collection: f.rows, record: offPage }]]),
    manageReports: { collection: f.rows },
  });
  return { ...f, offPage, shortcut, workbench: f.model.work.workbench };
}

it("keeps an unreadable configured workbench at home without reading a collection", async () => {
  const f = setup();
  const loadWorkbench = vi.fn(async () => {});
  const loadCollection = vi.fn(async () => {});
  f.workbench.readable = false;
  f.workbench.load = loadWorkbench;
  f.rows.load = loadCollection;
  wrapper = await render(f.model);
  expect(window.location.pathname).toBe("/app/");
  expect(wrapper.text()).toContain("暂无可用内容。");
  expect(loadWorkbench).not.toHaveBeenCalled();

  f.workbench.readable = true;
  await flushPromises();
  expect(window.location.pathname).toBe("/app/");
  expect(loadWorkbench).toHaveBeenCalledTimes(1);
  expect(loadCollection).not.toHaveBeenCalled();
});

it("builds the workbench caption in readable member order", async () => {
  const f = setup();
  f.shortcut.members = [
    field("z-name", "名称", "最近记录"),
    field("a-count", "数量", "0"),
    new TextField({
      ...field("restricted", "权限字段", "无权摘要"),
      readable: false,
    }),
  ];
  wrapper = await render(f.model);
  expect(wrapper.get('.zerp-workbench [aria-label="单据"] button').text()).toBe(
    "最近记录 · 0",
  );
});

it("opens an off-page workbench record without navigating or reading its list", async () => {
  const f = setup();
  const read = vi.fn(async () => {});
  const list = vi.fn(async () => {});
  f.offPage.load = read;
  f.rows.load = list;
  wrapper = await render(f.model);
  expect(f.rows.selected).toBeNull();
  const manage = wrapper.findAll("a").find((a) => a.text() === "管理常用报表");
  expect(manage?.attributes("href")).toBe("/app/rows");
  await click("最近记录");
  expect(window.location.pathname).toBe("/app/");
  expect(f.rows.items).not.toContain(f.offPage);
  expect(read).toHaveBeenCalledExactlyOnceWith("off-page");
  expect(list).not.toHaveBeenCalled();
  expect(
    document.querySelector('[role="dialog"][aria-label="外页记录"]'),
  ).not.toBeNull();
});

it("keeps an off-page field reference visible while denying its revoked target", async () => {
  const f = fixture();
  const target = object("off-page", "关联记录");
  const read = vi.fn(async () => {});
  target.load = read;
  f.rows.conditions.members.push(
    new RecordLinkField({
      key: "link",
      label: "关联",
      readOnly: true,
      value: { id: "off-page", name: "业务名称" },
      target: { collection: f.rows, record: target },
    }),
  );
  wrapper = await render(f.model);
  const button = wrapper.get('section[aria-label="关联"] button');
  expect(button.classes()).toContain("zerp-record-link");
  expect(button.find(".mdi-dock-window[aria-hidden=true]").exists()).toBe(true);
  target.readable = false;
  await button.trigger("click");
  expect(read).not.toHaveBeenCalled();
  expect(wrapper.get('section[aria-label="关联"]').text()).toBe("业务名称");
  expect(wrapper.find('section[aria-label="关联"] button').exists()).toBe(
    false,
  );
});

it("drops an off-page window when selection synchronously changes the session", async () => {
  const f = setup();
  const stop = watch(
    () => f.rows.selected,
    (record) => {
      if (record === f.offPage)
        f.model.session = { state: "anonymous", owner: null };
    },
    { flush: "sync" },
  );
  const read = vi.fn(async () => {});
  f.offPage.load = read;
  try {
    wrapper = await render(f.model);
    await click("最近记录");
    expect(read).not.toHaveBeenCalled();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(window.location.pathname).toBe("/app/");
  } finally {
    stop();
  }
});

it.each(["revoked", "removed", "replaced", "renamed"] as const)(
  "rechecks the rendered workbench target when it is %s",
  async (change) => {
    const f = setup();
    wrapper = await render(f.model);
    const oldButton = wrapper.get('.zerp-workbench [aria-label="单据"] button');
    if (change === "revoked") f.offPage.readable = false;
    if (change === "removed") f.workbench.targets = new Map();
    if (change === "replaced")
      f.workbench.targets = new Map([
        [f.shortcut, { collection: f.rows, record: f.record }],
      ]);
    if (change === "renamed") f.offPage.identity = "changed";
    await oldButton.trigger("click");
    expect(f.rows.selected).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(window.location.pathname).toBe("/app/");
  },
);

it("rejects a window target owned by a different root", async () => {
  const f = setup();
  const other = fixture().rows;
  other.key = "other";
  other.items = [f.offPage];
  f.model.work.members.push(domainOf(other));
  wrapper = await render(f.model);
  expect(wrapper.text()).not.toContain("最近记录");
  expect(f.rows.selected).toBeNull();
});

it.each(["opens", "disables", "removes", "replaces", "renames"] as const)(
  "guards the rendered report record action when it %s",
  async (change) => {
    const f = setup();
    const cell = {
      row: f.record,
      field: "name",
      kind: "record" as const,
      label: "打开凭证",
      target: { collection: f.rows, record: f.offPage },
      disabled: false,
    };
    f.rows.report = { cells: [cell] };
    route(f.rows);
    wrapper = await render(f.model);
    const action = wrapper.get('button[aria-label="打开凭证"]');
    if (change === "disables") f.rows.report.cells![0]!.disabled = true;
    if (change === "removes") f.rows.report.cells = [];
    if (change === "replaces")
      f.rows.report.cells = [
        { ...cell, target: { collection: f.rows, record: f.record } },
      ];
    if (change === "renames") f.offPage.identity = "changed";
    await action.trigger("click");
    await flushPromises();
    expect(window.location.pathname).toBe("/app/rows");
    expect(f.rows.selected).toBe(change === "opens" ? f.offPage : null);
  },
);

it("dispatches app URLs to page navigation or existing record windows", async () => {
  const f = setup();
  const voucher = fixture().rows;
  voucher.key = "AB";
  voucher.label = "AB 单据";
  voucher.items = [];
  f.model.work.members.push(voucher);
  const cell = field("name", "单据名称", "原值");
  const row: ObjectNode = new VOU({
    ...object("560009", "AB 记录", [cell]),

    type: "AB",
    number: "AB",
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
      cell,
    ],
    businessType: "voucher.AB",
  });
  row.operations.update = { disabled: false, run: vi.fn() };
  const other = new VOU({
    ...row,
    key: "560010",
    identity: "560010",
    label: "另一张 AB",
  });
  row.load = vi.fn(async () => {});
  other.load = vi.fn(async () => {});
  voucher.resolveRecord = vi.fn((id) =>
    id === "560009" ? row : id === "560010" ? other : undefined,
  );
  voucher.load = vi.fn(async () => {});
  f.rows.resolveRecord = vi.fn((id) =>
    id === "off-page" ? f.offPage : undefined,
  );

  wrapper = await render(f.model);
  const historyLength = window.history.length;
  expect(wrapper.vm.openUrl("/app/AB?id=560009")).toBe(true);
  await flushPromises();
  expect(window.location.pathname).toBe("/app/");
  expect(window.history.length).toBe(historyLength);
  expect(row.load).toHaveBeenCalledExactlyOnceWith("560009");
  expect(voucher.load).not.toHaveBeenCalled();
  expect(voucher.items).toHaveLength(0);
  expect(input("单据名称").element.readOnly).toBe(false);
  await input("单据名称").setValue("未保存");
  expect(wrapper.vm.openUrl("/app/AB?id=560010")).toBe(true);
  await flushPromises();
  expect(other.load).not.toHaveBeenCalled();
  await click("取消");
  expect(input("单据名称").element.value).toBe("未保存");
  expect(window.location.pathname).toBe("/app/");

  expect(wrapper.vm.openUrl("/app/AB?id=560010")).toBe(true);
  await flushPromises();
  other.identity = "560011";
  await click("继续切换");
  expect(other.load).not.toHaveBeenCalled();
  expect(input("单据名称").element.value).toBe("未保存");

  expect(wrapper.vm.openUrl("/app/rows?id=off-page")).toBe(true);
  await flushPromises();
  expect(f.rows.selected).toBe(f.offPage);
  expect(window.location.pathname).toBe("/app/");
  await click("关闭");
  await click("关闭窗口");

  expect(wrapper.vm.openUrl("/app/rows")).toBe(true);
  await flushPromises();
  expect(window.location.pathname).toBe("/app/rows");
  expect(wrapper.vm.openUrl("/app/AB?id=560009&id=560010")).toBe(false);
  expect(wrapper.vm.openUrl("/app/AB?id=560009&tab=other")).toBe(false);
  expect(wrapper.vm.openUrl("https://example.invalid/app/AB?id=560010")).toBe(
    false,
  );
  expect(wrapper.vm.openUrl("/app/missing?id=560010")).toBe(false);
  voucher.readable = false;
  expect(wrapper.vm.openUrl("/app/AB?id=560010")).toBe(false);
  expect(other.load).not.toHaveBeenCalled();
  expect(window.location.pathname).toBe("/app/rows");
});

it("reopens the requested identity when the previous record loses its collection", async () => {
  const { model, rows, record } = fixture();
  const next = object(record.key, "重新取得的记录");
  const read = vi.fn(async () => {});
  next.load = read;
  wrapper = await render(model);
  expect(wrapper.vm.openUrl("/app/rows?id=r1")).toBe(true);
  await flushPromises();
  rows.items = [next];
  rows.selected = null;
  await flushPromises();
  expect(wrapper.vm.openUrl("/app/rows?id=r1")).toBe(true);
  await flushPromises();
  expect(rows.selected).toBe(next);
  expect(read).toHaveBeenCalledExactlyOnceWith("r1");
});

it("groups columns and opens only the targeted line of a report cell", async () => {
  const f = setup();
  Object.assign(f.rows.columns[0]!, {
    group: "来源",
    lines: true,
    link: "record",
  });
  f.name.value = "单一\n单二";
  f.rows.report = {
    cells: [
      {
        row: f.record,
        field: "name",
        line: 1,
        kind: "record",
        label: "打开单二",
        target: { collection: f.rows, record: f.offPage },
        disabled: false,
      },
    ],
  };
  route(f.rows);
  wrapper = await render(f.model);
  expect(wrapper.get('[scope="colgroup"]').text()).toBe("来源");
  const action = wrapper.get('[aria-label="打开单二"]');
  expect(action.text()).toBe("单二");
  expect(
    wrapper.findAll(".zerp-cell-link").map((el) => el.text()),
  ).not.toContain("单一");
  await action.trigger("click");
  await flushPromises();
  expect(f.rows.selected).toBe(f.offPage);
});
