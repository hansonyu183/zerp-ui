import { flushPromises } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { fixture, operation, object, field } from "./fixtures/static-model";
import { render, click } from "./fixtures/static-host";
let wrapper: Awaited<ReturnType<typeof render>> | undefined;
afterEach(() => {
  wrapper?.unmount();
  document.body.innerHTML = "";
});
it("keeps the account menu reachable during a pending page read", async () => {
  const { model, rows } = fixture();
  let resolve!: () => void;
  rows.operations.query = operation(
    vi.fn(
      () =>
        new Promise<void>((yes) => {
          resolve = yes;
        }),
    ),
  );
  wrapper = await render(model);
  await click("查询");
  await click("账户：Tester");
  expect(document.body.textContent).toContain("退出登录");
  resolve();
  await flushPromises();
});
it("keeps an open account menu usable across unrelated business updates", async () => {
  const { model } = fixture();
  const signOut = vi.fn(async () => {});
  model.work.account.operations.signOut = operation(signOut);
  wrapper = await render(model);
  await click("账户：Tester");
  const activeMenu = () =>
    document.querySelector('.v-overlay--active [role="menu"]');
  expect(activeMenu()).not.toBeNull();
  model.label = "业务状态已更新";
  model.messages.push({
    id: "update",
    level: "info",
    text: "读取完成",
    target: null,
  });
  await flushPromises();
  expect(activeMenu()).not.toBeNull();
  const exit = [
    ...activeMenu()!.querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ].find((item) => item.textContent?.includes("退出登录"))!;
  exit.click();
  await flushPromises();
  expect(signOut).toHaveBeenCalledTimes(1);
});
it("closes the account menu when the owner session ends", async () => {
  const { model } = fixture();
  wrapper = await render(model);
  await click("账户：Tester");
  expect(
    document.querySelector('.v-overlay--active [role="menu"]'),
  ).not.toBeNull();
  model.session = { state: "anonymous", owner: null };
  await flushPromises();
  expect(document.querySelector('.v-overlay--active [role="menu"]')).toBeNull();
});
it("defaults to MD3 light and independently changes preset and mode", async () => {
  const { model } = fixture();
  wrapper = await render(model);
  expect(document.querySelector(".v-theme--zerp-md3-light")).not.toBeNull();
  await click("切换明暗模式");
  await click("主题预设");
  const radio = Array.from(
    document.querySelectorAll<HTMLElement>('[role="menuitemradio"]'),
  ).find((item) => item.textContent?.includes("Material Design 2"));
  expect(radio).toBeDefined();
  radio!.click();
  await flushPromises();
  expect(document.querySelector(".v-theme--zerp-md2-dark")).not.toBeNull();
});

it("reuses unchanged static structure when current business values change", async () => {
  const { model, name, record } = fixture();
  let structuralReads = 0;
  const members = [field("offscreen", "未访问字段")];
  const unseen = object("unseen", "未访问条件", members);
  Object.defineProperty(unseen, "members", {
    get() {
      structuralReads++;
      return members;
    },
  });
  const other = fixture().rows;
  other.key = "offscreen";
  other.conditions = unseen;
  model.work.members.push(other);
  wrapper = await render(model);
  structuralReads = 0;
  name.value = "当前业务新值";
  record.operations.update!.disabled = true;
  await flushPromises();
  expect(document.body.textContent).toContain("当前业务新值");
  expect(structuralReads).toBe(0);
});

it("updates ownership when current records are added and removed", async () => {
  const { model, rows } = fixture();
  wrapper = await render(model);
  const added = object("added", "新增记录", [
    field("name", "名称", "新结构值"),
  ]);
  rows.items.push(added);
  await flushPromises();
  expect(document.body.textContent).toContain("新结构值");
  rows.items.splice(rows.items.indexOf(added), 1);
  await flushPromises();
  expect(document.body.textContent).not.toContain("新结构值");
});

it("restores Material primary, ordinary and destructive action hierarchy", async () => {
  const f = fixture();
  f.record.operations.delete = operation();
  wrapper = await render(f.model);
  const query = wrapper
    .findAll("button")
    .find((button) => button.text() === "查询")!;
  expect(query.classes()).toContain("v-btn--variant-tonal");
  expect(query.classes()).toContain("text-primary");
  await click("编辑");
  const buttons = () =>
    Array.from(
      document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'),
    );
  const save = buttons().find(
    (button) => button.textContent?.trim() === "保存",
  )!;
  expect(save.classList.contains("v-btn--variant-flat")).toBe(true);
  expect(save.classList.contains("bg-primary")).toBe(true);
  const remove = buttons().find(
    (button) => button.textContent?.trim() === "删除",
  )!;
  expect(remove.classList.contains("v-btn--variant-tonal")).toBe(true);
  expect(remove.classList.contains("text-error")).toBe(true);
  const close = buttons().find(
    (button) => button.getAttribute("aria-label") === "关闭",
  )!;
  expect(close.classList.contains("v-btn--variant-text")).toBe(true);
});
