import { expect } from "@playwright/test";
import { settleLayout } from "./direct-presentation-smoke.mjs";

export async function recordWindowSmoke(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/app/customers", page.url()).href);
  await page
    .getByRole("textbox", { name: "登录名", exact: true })
    .fill("admin");
  await page
    .getByRole("textbox", { name: "登录密码", exact: true })
    .fill("synthetic-only");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  const button = (scope, name) =>
    scope.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog", { name: "客户", exact: true });
  const edit = button(
    page.getByRole("row").filter({ hasText: "合成客户甲" }),
    "编辑",
  );
  const draft = page.getByRole("dialog", { name: "新增", exact: true });
  for (const [action, expected] of [
    ["复制新增", "合成客户甲"],
    ["新增", ""],
  ]) {
    await edit.click();
    await expect(
      button(dialog.locator(".zerp-record-footer"), action),
    ).toHaveCount(0);
    const actions = dialog.locator(".zerp-record-dialog__actions");
    await expect(button(actions, "新增")).toBeInViewport({ ratio: 1 });
    await expect(button(actions, "复制新增")).toBeInViewport({ ratio: 1 });
    await button(actions, action).click();
    await expect(
      draft.getByRole("textbox", { name: "客户名称", exact: true }),
    ).toHaveValue(expected);
    await button(draft, "关闭").click();
  }
  await edit.click();
  await expect(dialog.getByRole("tab")).toHaveText([
    "基本信息",
    "结算",
    "联系人",
  ]);
  const tab = (name) => dialog.getByRole("tab", { name, exact: true });
  await expect(tab("基本信息")).toHaveAttribute("aria-selected", "true");
  const card = dialog.locator(".zerp-workspace-dialog");
  const header = dialog.locator(".zerp-record-dialog__header");
  const body = dialog.locator(".zerp-record-panel");
  const footer = dialog.locator(".zerp-record-footer");
  const name = dialog.getByRole("textbox", { name: "客户名称", exact: true });
  await name.fill("草稿客户");
  await page.setViewportSize({ width: 390, height: 325 });
  await settleLayout(page);
  const workArea = await page.locator(".zerp-workspace-area").boundingBox();
  const upperBar = await page.locator(".v-app-bar").boundingBox();
  const lowerBar = await page.locator(".zerp-status-bar").boundingBox();
  expect(workArea.y).toBeCloseTo(upperBar.y + upperBar.height, 0);
  expect(workArea.y + workArea.height).toBeCloseTo(lowerBar.y, 0);
  const fitted = await card.boundingBox();
  expect(fitted.y).toBeGreaterThanOrEqual(workArea.y);
  expect(fitted.y + fitted.height).toBeLessThanOrEqual(lowerBar.y);
  await expect(button(page, "窗口")).toBeInViewport();
  const before = [
    await header.boundingBox(),
    await tab("基本信息").boundingBox(),
    await footer.boundingBox(),
  ];
  await body.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  expect(await body.evaluate((element) => element.scrollTop)).toBeGreaterThan(
    0,
  );
  expect([
    await header.boundingBox(),
    await tab("基本信息").boundingBox(),
    await footer.boundingBox(),
  ]).toEqual(before);
  await expect(button(footer, "保存")).toBeInViewport();

  await page.setViewportSize({ width: 390, height: 844 });
  const title = dialog.locator(".zerp-record-dialog__title");
  await title.hover({ position: { x: 8, y: 8 } });
  const grip = await title.boundingBox();
  const initialBox = await card.boundingBox();
  await page.mouse.down();
  await page.mouse.move(grip.x + 8, grip.y + 38);
  await page.mouse.up();
  await expect
    .poll(async () => (await card.boundingBox()).y)
    .toBeGreaterThan(initialBox.y + 10);

  await tab("联系人").click();
  const row = button(dialog, /^联系人 联系人姓名 合成联系人/);
  await row.click();
  const contact = dialog.getByRole("textbox", {
    name: "联系人姓名",
    exact: true,
  });
  await contact.fill("更新联系人");
  const beforeMinimize = await card.boundingBox();
  await button(dialog, "最小化窗口").click();
  await expect(dialog).toBeHidden();
  const status = button(page, "窗口");
  const collected = page.getByRole("dialog", { name: "收起的窗口" });
  await expect(status).toContainText("1");
  await status.click();
  await expect(collected).toBeVisible();
  await button(collected, "客户").click();
  await expect(collected).toBeHidden();
  await expect(status).toHaveText("");
  await expect(contact).toHaveValue("更新联系人");
  const restored = await card.boundingBox();
  expect(restored.x).toBeCloseTo(beforeMinimize.x, 0);
  expect(restored.y).toBeCloseTo(beforeMinimize.y, 0);
  await button(dialog, "返回").click();
  const updatedRow = button(dialog, /^联系人 联系人姓名 更新联系人/);
  await expect(updatedRow).toBeFocused();
  await button(body, "新增").click();
  await expect(
    dialog.getByRole("button", { name: "删除 联系人", exact: true }),
  ).toHaveCount(2);
  await dialog
    .getByRole("button", { name: "删除 联系人", exact: true })
    .last()
    .click();
  await expect(
    dialog.getByRole("button", { name: "删除 联系人", exact: true }),
  ).toHaveCount(1);
  await page.setViewportSize({ width: 1440, height: 430 });
  const directory = dialog.getByRole("navigation", { name: "记录区块" });
  await expect(dialog.getByRole("tab")).toHaveCount(0);
  await expect(directory.getByRole("link")).toHaveText([
    "基本信息",
    "结算",
    "联系人",
  ]);
  await expect(dialog.getByRole("heading", { level: 3 })).toHaveText([
    "基本信息",
    "结算",
    "联系人",
  ]);
  await expect(
    dialog.getByRole("textbox", { name: "结算账户", exact: true }),
  ).toBeVisible();
  await expect(dialog.getByRole("table").getByRole("columnheader")).toHaveText([
    "选择",
    "联系人姓名",
    "明细引用",
  ]);
  await expect(contact).toHaveValue("更新联系人");
  await settleLayout(page);
  const desktopEdges = [await header.boundingBox(), await footer.boundingBox()];
  const url = page.url();
  await directory
    .getByRole("link", { name: "联系人", exact: true })
    .press("Enter");
  await expect(dialog.locator(".zerp-record-section").last()).toBeFocused();
  expect(page.url()).toBe(url);
  const desktopScroll = await body.evaluate((element) => element.scrollTop);
  expect(desktopScroll).toBeGreaterThan(0);
  expect([await header.boundingBox(), await footer.boundingBox()]).toEqual(
    desktopEdges,
  );
  await button(dialog, "最小化窗口").click();
  await status.click();
  await button(collected, "客户").click();
  await expect
    .poll(() => body.evaluate((element) => element.scrollTop))
    .toBe(desktopScroll);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tab("联系人")).toHaveAttribute("aria-selected", "true");
  await page.setViewportSize({ width: 1440, height: 430 });
  await expect(directory).toBeVisible();
  await directory.getByRole("link", { name: "基本信息", exact: true }).click();
  await expect(name).toHaveValue("草稿客户");
  await button(footer, "保存").click();
  await expect(
    page.getByText("已保存：草稿客户", { exact: true }),
  ).toBeVisible();
  await name.fill("关闭后保留的模型值");
  await button(dialog, "最小化窗口").click();
  await status.click();
  await button(collected, "关闭窗口：客户").click();
  const confirm = page.getByRole("dialog", { name: "关闭窗口？" });
  await expect(confirm).toBeVisible();
  await button(confirm, "取消").click();
  await status.click();
  await button(collected, "客户").click();
  await expect(name).toHaveValue("关闭后保留的模型值");
  await button(dialog, "关闭").click();
  await button(confirm, "关闭窗口").click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("table").getByText("关闭后保留的模型值", { exact: true }),
  ).toBeVisible();
  await status.click();
  await expect(collected).toContainText("暂无收起的窗口");
  await page.keyboard.press("Escape");
  await expect(collected).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("tab", { name: "联系人", exact: true }).click();
  const simple = page.getByRole("dialog", { name: "联系人", exact: true });
  const trigger = button(
    page.getByRole("row").filter({ hasText: "合成联系人" }),
    "查看",
  );
  await trigger.click();
  await expect(simple.getByRole("tab")).toHaveCount(0);
  await expect(
    simple.getByRole("textbox", { name: "姓名", exact: true }),
  ).toHaveValue("合成联系人");
  await button(simple, "最小化窗口").click();
  await status.click();
  await button(collected, "联系人").click();
  await button(simple, "关闭").click();
  await expect(trigger).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page
    .getByRole("link", { name: "合成业务示例：首页", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "工作台", exact: true }),
  ).toBeVisible();
  const bottomBar = page.locator(".zerp-status-bar");
  const toggle = button(bottomBar, "切换导航");
  const topBar = page.locator(".v-app-bar");
  await expect(button(topBar, "切换导航")).toHaveCount(0);
  await expect(toggle).toBeInViewport();
  await expect(toggle.locator(".mdi-menu")).toHaveClass(/text-primary/);
  await expect(status).toBeInViewport();
  await expect(status.locator(".mdi-dock-window")).toHaveClass(/text-primary/);
  const toggleBox = await toggle.boundingBox();
  const statusBox = await status.boundingBox();
  const bottomBox = await bottomBar.boundingBox();
  expect(toggleBox.x - bottomBox.x).toBeLessThan(24);
  expect(statusBox.x).toBeCloseTo(toggleBox.x + toggleBox.width, 0);
  expect(bottomBox.height).toBeCloseTo((await topBar.boundingBox()).height, 0);
  await expect
    .poll(() =>
      page
        .locator(".zerp-status-bar")
        .evaluate((bar) =>
          Math.round(window.innerHeight - bar.getBoundingClientRect().bottom),
        ),
    )
    .toBe(0);
  await status.click();
  await expect(collected).toContainText("暂无收起的窗口");
  await page.keyboard.press("Escape");
  return [
    {
      clauses: [
        "UI-SHELL-01",
        "UI-SHELL-02",
        "UI-MOBILE-01",
        "UI-FORM-02",
        "UI-FORM-03",
        "UI-FORM-04",
        "UI-FORM-05",
        "UI-FORM-06",
        "UI-FORM-10",
      ],
      check: "shared-object-record-window-and-status-popup",
      result: "passed",
    },
  ];
}
