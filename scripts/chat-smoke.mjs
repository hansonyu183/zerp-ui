import { expect } from "@playwright/test";

export async function chatSmoke(page) {
  const button = page.getByRole("button", { name: "聊天", exact: true });
  const frame = page.locator('iframe[title="聊天"]');
  const calls = () => page.evaluate(() => window.chatExample.calls);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(new URL("/app/?chat", page.url()).href);
  await expect(frame).toHaveCount(0);
  await page.evaluate(() => window.chatExample.login("first"));
  await expect.poll(calls).toEqual(["attach 1"]);
  for (const name of ["切换导航", "窗口"])
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  await expect(button.locator(".v-badge__badge")).toBeHidden();
  await page.evaluate(() => window.chatExample.update("1", "ready", 3));
  await expect(button.getByText("3")).toBeVisible();
  await button.click();
  const draft = frame.contentFrame().locator("textarea");
  await draft.fill("草稿");
  await draft.evaluate((el) => el.ownerDocument.defaultView.scrollTo(0, 120));
  const panel = page.getByRole("region", { name: "聊天" });
  async function bounds(width) {
    await page.setViewportSize({ width, height: 900 });
    const footer = page.locator(".zerp-status-bar");
    const [nav, windows, chat] = await footer
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.map((el) => el.getBoundingClientRect().toJSON()),
      );
    expect(windows.x).toBeCloseTo(nav.right, 0);
    expect(width - chat.right).toBeLessThan(24);
    expect((await button.boundingBox()).x).toBe(chat.x);
    await expect(panel).toHaveCSS(
      "border-inline-start-width",
      width === 390 ? "0px" : "1px",
    );
    await expect(frame).toHaveCSS("border-width", "0px");
    const topBar = page.locator(".v-app-bar");
    await expect(topBar).toHaveCSS(
      "box-shadow",
      (
        await footer.evaluate((el) => getComputedStyle(el).boxShadow)
      ).replaceAll(" -", " "),
    );
    await expect
      .poll(async () => {
        const box = await panel.boundingBox();
        const top = await page.locator(".v-app-bar").boundingBox();
        const bottom = await page.locator(".zerp-status-bar").boundingBox();
        return (
          box.y === top.y + top.height &&
          box.y + box.height === bottom.y &&
          box.x + box.width === width &&
          (width === 390 ? box.x === 0 : box.x > 0)
        );
      })
      .toBe(true);
  }
  await bounds(1440);
  await button.click();
  await expect(frame).toBeHidden();
  expect(await frame.evaluate((el) => el.clientHeight)).toBeGreaterThan(0);
  await page.evaluate(() => window.chatExample.update("1", "ready", 7));
  await expect(button.getByText("7")).toBeVisible();
  await page.getByRole("link", { name: "管理常用报表" }).click();
  await expect(page).toHaveURL(/\/app\/reports$/);
  await button.click();
  await bounds(390);
  await expect(draft).toHaveValue("草稿");
  expect(
    await draft.evaluate((el) => el.ownerDocument.defaultView.scrollY),
  ).toBe(120);
  expect(await calls()).toEqual(["attach 1"]);
  await page.evaluate(() => window.chatExample.update("1", "unavailable", 0));
  await expect(frame).toBeHidden();
  await button.click();
  await page.locator(".zerp-shell-brand").click();
  await expect(page.locator(".zerp-workbench")).toBeVisible();
  await button.click();
  await panel.getByRole("button", { name: "重试" }).click();
  await expect
    .poll(calls)
    .toEqual(["attach 1", "retry 1", "detach 1", "attach 2"]);
  await expect(frame).toBeHidden();
  await page.evaluate(() => window.chatExample.update("2", "ready", 8));
  await expect(draft).toHaveValue("");
  await page.evaluate(() => window.chatExample.login("second"));
  await expect.poll(calls).toContain("attach 3");
  await page.evaluate(() => window.chatExample.update("2", "ready", 99));
  await expect(button.locator(".v-badge__badge")).toBeHidden();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await page.evaluate(() => window.chatExample.logout());
  await expect(frame).toHaveCount(0);
  await page.evaluate(() => window.chatExample.login("third"));
  await expect.poll(calls).toContain("attach 4");
  await page.evaluate(() => window.chatExample.unmount());
  await expect(frame).toHaveCount(0);
  const lifecycle = await calls();
  expect(lifecycle).toEqual([
    "attach 1",
    "retry 1",
    "detach 1",
    "attach 2",
    "detach 2",
    "attach 3",
    "detach 3",
    "attach 4",
    "detach 4",
  ]);
  return lifecycle;
}
