import { DomainGroup, InteractionNode, ListCollection } from "../src/model";
import { afterEach, expect, it } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { reactive } from "vue";

import { fixture, object } from "./fixtures/static-model";
import { click, input, render } from "./fixtures/static-host";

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
  wrapper = undefined;
  viewport(originalWidth);
  document.body.innerHTML = "";
});

// CI jsdom takes longer to render this long mobile value.
it("presents a mobile read-only text value in a wrapping labeled field", async () => {
  viewport(390);
  const { model, record, name } = fixture();
  record.readOnly = true;
  record.operations.update!.disabled = true;
  name.value = "需要完整阅读的单据内容".repeat(30);
  wrapper = await render(model);
  await click("查看");

  const value = input("名称").element;
  expect(value.readOnly).toBe(true);
  expect(value.value).toBe(name.value);
  expect(value).toBeInstanceOf(HTMLTextAreaElement);
}, 30_000);

it("presents a business prompt grid as labeled table rows on a phone", async () => {
  viewport(390);
  const { model, record } = fixture();
  record.members.push(
    new InteractionNode({
      key: "result",
      label: "核对结果",
      readOnly: true,
      value: {},
      items: [
        {
          id: "result",
          kind: "grid",
          label: "可用库存",
          columns: [
            { key: "warehouse", label: "仓库" },
            { key: "quantity", label: "数量" },
          ],
          rows: [{ key: "one", values: { warehouse: "成品仓", quantity: 0 } }],
        },
      ],
    }),
  );
  wrapper = await render(model);
  await click("编辑");

  const caption = document.querySelector('[role="dialog"] table caption');
  expect(caption?.textContent?.trim()).toBe("可用库存");
  expect(
    Array.from(caption!.parentElement!.querySelectorAll("tbody td"), (cell) =>
      cell.textContent?.trim().replace(/\s+/g, ""),
    ),
  ).toEqual(["仓库成品仓", "数量0"]);
});

it("shows the target collection title after following a related link inside a domain", async () => {
  const { model, record, rows } = fixture();
  const invoices: ListCollection = reactive(
    new ListCollection({
      ...rows,
      key: "invoices",
      label: "发票",
      conditions: object("invoice-conditions", "查询条件"),
      items: [],
      operations: {},
    }),
  );
  model.work.members = [
    new DomainGroup({
      key: "ledger",
      label: "账务",
      members: [rows, invoices],
    }),
  ];
  const links: InteractionNode = new InteractionNode({
    key: "related",
    label: "关联",
    readOnly: true,
    value: {},
    items: [
      {
        id: "invoices",
        kind: "related",
        label: "查看关联发票",
        target: { collection: invoices },
      },
    ],
  });
  record.members.push(links);
  wrapper = await render(model);
  await click("编辑");
  const dialog = document.querySelector('[role="dialog"]')!;
  const link = dialog.querySelector<HTMLAnchorElement>(
    'a[href="/app/invoices"]',
  )!;
  expect(link.textContent?.trim()).toBe("查看关联发票");
  link.click();
  await flushPromises();

  expect(window.location.pathname).toBe("/app/" + invoices.key);
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  expect(wrapper.get("h1").text()).toBe("账务");
  expect(wrapper.get('[role="tabpanel"] h2').text()).toBe("发票");
});
