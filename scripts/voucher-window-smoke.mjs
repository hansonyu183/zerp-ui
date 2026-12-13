import { expect } from "@playwright/test";
import { settleLayout } from "./direct-presentation-smoke.mjs";

export async function voucherWindowSmoke(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/app/vouchers", page.url()).href);
  await page
    .getByRole("textbox", { name: "登录名", exact: true })
    .fill("admin");
  await page
    .getByRole("textbox", { name: "登录密码", exact: true })
    .fill("synthetic-only");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await page
    .getByRole("row")
    .filter({ hasText: "V001" })
    .getByRole("button", { name: "编辑", exact: true })
    .click();
  const parent = page.getByRole("dialog", { name: "单据", exact: true });
  const button = (scope, name) =>
    scope.getByRole("button", { name, exact: true });
  const tab = (scope, name) => scope.getByRole("tab", { name, exact: true });
  const note = parent.getByRole("textbox", { name: "表头说明", exact: true });
  const foreignAmount = parent.getByRole("textbox", { name: "外币金额" });
  await expect(
    parent.getByRole("textbox", { name: "本币金额", exact: true }),
  ).toHaveValue("12345678901234567890.25");
  await expect(foreignAmount).toHaveValue("12.25");
  await foreignAmount.fill("-12.345");
  await expect(parent.getByRole("tab")).toHaveText([
    "表头",
    "单据明细",
    "到货批次",
    "单据附注",
  ]);
  await page.setViewportSize({ width: 390, height: 620 });
  await settleLayout(page);
  const geometry = await parent
    .locator(".zerp-workspace-dialog")
    .evaluate((window) => {
      const bounds = (selector) =>
        window.querySelector(selector).getBoundingClientRect();
      const title = bounds(".v-card-title");
      const name = bounds(".zerp-record-dialog__name");
      const status = bounds(".zerp-voucher-heading-status");
      const number = bounds(".zerp-voucher-heading-number");
      const tabs = bounds(".v-tabs .v-slide-group__container");
      const footer = bounds(".zerp-record-footer");
      return {
        tabsVisible: [...window.querySelectorAll('[role="tab"]')].every(
          (tab) => tab.getBoundingClientRect().bottom <= tabs.bottom + 1,
        ),
        titleHasTwoLines:
          status.top < name.bottom &&
          status.bottom > name.top &&
          number.top >= title.bottom - 1,
        footerGap: window.getBoundingClientRect().bottom - footer.bottom,
      };
    });
  expect(geometry.tabsVisible).toBe(true);
  expect(geometry.titleHasTwoLines).toBe(true);
  expect(Math.abs(geometry.footerGap)).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(parent.locator(".zerp-voucher-totals")).toContainText("2 件");
  await expect(parent.locator(".zerp-voucher-totals")).toContainText(
    "12,345,678,901,234,567,890.25",
  );
  await tab(parent, "单据附注").click();
  await expect(tab(parent, "单据附注")).toHaveAttribute(
    "aria-selected",
    "true",
  );
  const author = parent.getByRole("region", { name: "制单人", exact: true });
  await expect(author).toContainText("合成制单人");
  await expect(
    author.locator("input, select, textarea, button, a, [tabindex]"),
  ).toHaveCount(0);
  await settleLayout(page);
  const grip = await parent.locator(".zerp-record-dialog__title").boundingBox();
  if (!grip) throw Error("单据标题区不可见");
  const before = await parent.locator(".zerp-workspace-dialog").boundingBox();
  await page.mouse.move(grip.x + 8, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + 8, grip.y + grip.height / 2 + 40, {
    steps: 4,
  });
  await page.mouse.up();
  await expect
    .poll(
      async () =>
        (await parent.locator(".zerp-workspace-dialog").boundingBox())?.y,
    )
    .toBeGreaterThan(before.y + 4);
  await tab(parent, "表头").click();
  await note.fill("草稿保留");
  await tab(parent, "单据明细").click();
  const details = parent.getByRole("table", { name: "单据明细" });
  const detailRow = details.getByRole("row");
  const detailOpen = detailRow.getByRole("button", { name: /^明细 / });
  const detailNumber = detailOpen.getByText("数量 2");
  const detailDate = detailOpen.getByText("交货日期 20261112");
  const detailRemove = button(detailRow, "删除 明细");
  await expect(detailNumber).toBeVisible();
  await expect(detailOpen).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(detailRow).toHaveCSS("border-bottom-style", "solid");
  expect((await detailNumber.boundingBox()).x).toBeGreaterThan(
    (await detailDate.boundingBox()).x,
  );
  const removeBounds = await detailRemove.boundingBox();
  expect(removeBounds.width).toBeGreaterThanOrEqual(48);
  expect(removeBounds.height).toBeGreaterThanOrEqual(48);
  await detailOpen.click();
  const date = parent.getByRole("textbox", { name: "交货日期", exact: true });
  const quantity = parent.getByRole("textbox", { name: "数量", exact: true });
  await expect(date).toHaveValue("20261112");
  const height = (input) =>
    input.evaluate(
      (element) => element.closest(".v-field").getBoundingClientRect().height,
    );
  expect(await height(date)).toBe(await height(quantity));
  await button(parent, "返回").click();
  await expect(detailOpen).toBeFocused();
  await tab(parent, "到货批次").click();
  const batches = parent.getByRole("table", { name: "到货批次" });
  const batchOpen = batches.getByRole("button", { name: /^批次 A / });
  await expect(batchOpen).toContainText("A001");
  const batchNumber = batchOpen.getByText("批次数量 2");
  const batchLot = batchOpen.getByText("批次号 A001");
  expect((await batchNumber.boundingBox()).x).toBeGreaterThan(
    (await batchLot.boundingBox()).x,
  );
  await expect(batchOpen).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await batchOpen.click();
  await expect(
    parent.getByRole("textbox", { name: "批次号", exact: true }),
  ).toHaveValue("A001");
  await button(parent, "返回").click();
  await expect(batchOpen).toBeFocused();
  await button(
    parent.getByRole("tabpanel", { name: "到货批次" }),
    "新增",
  ).click();
  await expect(batches.getByRole("row")).toHaveCount(2);
  await button(batches, "删除 新批次").click();
  await expect(batches.getByRole("row")).toHaveCount(1);
  await tab(parent, "单据明细").click();
  await button(parent, "最小化窗口").click();
  const status = button(page, "窗口");
  const collected = page.getByRole("dialog", { name: "收起的窗口" });
  await status.click();
  await button(collected, "单据 V001").click();
  await expect(tab(parent, "单据明细")).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await tab(parent, "表头").click();
  await expect(note).toHaveValue("草稿保留");
  await expect(foreignAmount).toHaveValue("-12.345");
  await button(parent, "创建下级").click();
  await page
    .locator(".v-list-item")
    .filter({ hasText: /^采购入库单$/ })
    .click();
  const child = page.getByRole("dialog", { name: "采购入库单", exact: true });
  await expect(
    child.getByRole("textbox", { name: "来源单据", exact: true }),
  ).toHaveValue("V001");
  await expect(parent).toBeHidden();
  await status.click();
  await button(collected, "单据 V001").click();
  await expect(collected).toBeHidden();
  await expect(child).toBeHidden();
  await expect(note).toHaveValue("草稿保留");
  await status.click();
  await collected.getByRole("button", { name: /^采购入库单 AB/ }).click();
  await expect(child).toBeVisible();
  await expect(collected).toBeHidden();

  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(status).toHaveText("");
  const parentSurface = page.locator('.zerp-record-surface[aria-label="单据"]');
  const childCard = child.locator(".zerp-workspace-dialog");
  const behind = parentSurface.locator(".zerp-record-activate");
  await expect(behind).toBeVisible();
  await settleLayout(page);
  const parentBox = await behind.boundingBox();
  const childBox = await childCard.boundingBox();
  expect(parentBox.x).toBeLessThan(childBox.x);
  await page.mouse.click(parentBox.x + 8, parentBox.y + parentBox.height / 2);
  await expect(parent).toBeVisible();
  await expect(child).toBeHidden();
  await tab(parent, "单据明细").click();
  const desktopRow = parent.locator(".zerp-owned-table tbody > tr").first();
  await expect(
    desktopRow.getByRole("textbox", { name: "数量", exact: true }),
  ).toHaveValue("2");
  await expect(button(parent, "上一单")).toBeInViewport();
  await expect(button(parent, "下一单")).toBeInViewport();
  await expect(
    desktopRow.getByRole("button", { name: /^打开到货批次/ }),
  ).toHaveCount(0);
  const noteInRow = desktopRow.getByRole("textbox", { name: "明细备注" });
  const fullNote = "首行交付要求\n第二行保留完整备注";
  await expect(noteInRow).toHaveValue(fullNote);
  const description = desktopRow.getByRole("cell", {
    name: "品项描述",
    exact: true,
  });
  await expect(description).toHaveAttribute("title", /第二行原文$/);
  const rowHeight = async () => (await desktopRow.boundingBox()).height;
  await expect.poll(rowHeight).toBeLessThanOrEqual(36);
  const compactHeight = await rowHeight();
  await noteInRow.fill(fullNote + "\n第三行仍可编辑");
  await expect(noteInRow).toHaveValue(fullNote + "\n第三行仍可编辑");
  expect(await rowHeight()).toBe(compactHeight);
  await noteInRow.fill(fullNote);
  await tab(parent, "到货批次").click();
  const desktopBatches = parent.getByRole("tabpanel", { name: "到货批次" });
  await expect(desktopBatches.getByRole("table")).toBeVisible();
  await expect(
    desktopBatches.getByRole("textbox", { name: "批次号", exact: true }),
  ).toHaveValue("A001");
  await tab(parent, "表头").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await status.click();
  await collected.getByRole("button", { name: /^采购入库单 AB/ }).click();
  await button(child, "保存").click();
  await button(child, "打印").click();
  const preview = page.getByRole("dialog", {
    name: "采购入库打印",
    exact: true,
  });
  await expect(preview).toBeVisible();
  await button(preview, "关闭").click();
  await button(child, "关闭单据窗口").click();
  await expect(note).toHaveValue("草稿保留");
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const actions = parent.locator(".zerp-record-dialog__actions button");
    await expect
      .poll(
        async () =>
          new Set(
            await actions.evaluateAll((items) =>
              items.map((item) => item.getBoundingClientRect().y),
            ),
          ).size,
      )
      .toBe(1);
    const box = await parent.locator(".zerp-workspace-dialog").boundingBox();
    expect(box.height).toBeLessThanOrEqual(844);
  }
  await tab(parent, "单据明细").click();
  await detailRemove.click();
  await expect(details).toHaveCount(0);
  await expect(tab(parent, "到货批次")).toHaveCount(0);
  await button(parent, "关闭单据窗口").click();
  await button(
    page.getByRole("dialog", { name: "关闭窗口？" }),
    "关闭窗口",
  ).click();
  return [
    {
      clauses: [
        "UI-DESKTOP-03",
        "UI-MOBILE-04",
        "UI-ACTION-05",
        "UI-FORM-10",
        "UI-FORM-11",
        "UI-FORM-13",
        "UI-FORM-14",
      ],
      check: "shared-voucher-window",
      result: "passed",
    },
  ];
}
