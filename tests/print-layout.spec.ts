import { ListCollection, ObjectNode, type PrintTemplate } from "../src/model";
import { afterEach, expect, it, vi } from "vitest";
import { layoutPrintTemplate } from "../src/components/printing/print-layout";
import { printTextStyle } from "../src/components/printing/printing";

it("uses the default print style and rejects arbitrary font families", () => {
  const style = printTextStyle({});
  for (const rule of [
    "font-family:sans-serif",
    "font-size:10pt",
    "line-height:1.2",
    "white-space:pre-wrap",
    "text-align:left",
    "font-weight:normal",
  ])
    expect(style.split(";")).toContain(rule);
  expect(() => printTextStyle(JSON.parse('{"font":"Arial"}'))).toThrow(
    "打印字体无效",
  );
});

const template: PrintTemplate = {
  label: "测试",
  page: { width: 80, height: 80, margin: 5 },
  header: { height: 0, items: [] },
  footer: { height: 0, items: [] },
  body: [
    {
      kind: "records",
      path: [],
      headerHeight: 5,
      rowHeight: 5,
      columns: [{ path: ["code"], label: "编号", width: 30, font: "cjk-sans" }],
    },
  ],
};
const source: ListCollection = new ListCollection({
  key: "rows",
  label: "测试",
  columns: [],
  conditions: new ObjectNode({
    key: "conditions",
    label: "编号",
    identity: null,
    printable: false,
    readOnly: false,
    members: [],
    operations: {},
  }),
  items: [],
  selected: null,
  draft: null,
  page: 1,
  pageSize: 20,
  total: 0,
  operations: {},
});
afterEach(() => {
  vi.restoreAllMocks();
});
it("rejects an already cancelled print before mounting the measurement frame", async () => {
  const append = vi.spyOn(document.body, "append");
  await expect(
    layoutPrintTemplate(template, source, () => true, AbortSignal.abort()),
  ).rejects.toMatchObject({ name: "AbortError" });
  expect(append).not.toHaveBeenCalled();
});
it("removes the isolated measurement frame when cancelled before its load", async () => {
  const controller = new AbortController();
  const result = layoutPrintTemplate(
    template,
    source,
    () => true,
    controller.signal,
  );
  expect(document.querySelector('iframe[title="打印排版测量"]')).not.toBeNull();
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  expect(document.querySelector("iframe")).toBeNull();
});
it("rejects unavailable controlled fonts and removes the frame", async () => {
  const result = layoutPrintTemplate(
    template,
    source,
    () => true,
    new AbortController().signal,
  );
  const frame = document.querySelector("iframe")!;
  Object.defineProperty(frame.contentDocument!, "fonts", {
    value: { load: async () => [], ready: Promise.resolve() },
  });
  frame.dispatchEvent(new Event("load"));
  await expect(result).rejects.toThrow("打印字体不可用");
  expect(document.querySelector("iframe")).toBeNull();
});
it("cancels a pending font load without waiting for its late completion", async () => {
  const controller = new AbortController();
  const result = layoutPrintTemplate(
    template,
    source,
    () => true,
    controller.signal,
  );
  let complete: (value: unknown[]) => void = () => {};
  const load = vi.fn(
    () =>
      new Promise<unknown[]>((resolve) => {
        complete = resolve;
      }),
  );
  const frame = document.querySelector("iframe")!;
  Object.defineProperty(frame.contentDocument!, "fonts", {
    value: { load, ready: Promise.resolve() },
  });
  frame.dispatchEvent(new Event("load"));
  await Promise.resolve();
  await Promise.resolve();
  expect(load).toHaveBeenCalled();
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  expect(document.querySelector("iframe")).toBeNull();
  complete([{}]);
  await Promise.resolve();
  expect(document.querySelector("iframe")).toBeNull();
});
