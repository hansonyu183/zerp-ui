import { flushPromises } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { Chat } from "../src/model";
import { fixture } from "./fixtures/static-model";
import { render, click } from "./fixtures/static-host";

let wrapper: Awaited<ReturnType<typeof render>> | undefined;
afterEach(() => {
  wrapper?.unmount();
  document.body.innerHTML = "";
});

it("only mounts a chat for a ready owner and detaches loaded instances once", async () => {
  const { model } = fixture();
  const ready = model.session;
  const attach = vi.fn(),
    detach = vi.fn((id: string) => {
      if (id === "first") expect(first.style.visibility).toBe("hidden");
    });
  model.work.chat = new Chat({
    src: "/chat",
    instanceId: null,
    status: "connecting",
    unread: 0,
    attach,
    detach,
    retry: vi.fn(),
  });
  const chat = model.work.chat;
  wrapper = await render(model);
  const frame = () => document.querySelector("iframe");
  expect(frame()).toBeNull();
  model.session = { state: "password-required", owner: ready.owner! };
  chat.instanceId = "first";
  await flushPromises();
  expect(frame()).toBeNull();
  model.session = ready;
  await flushPromises();
  const first = frame()!;
  first.dispatchEvent(new Event("load"));
  expect(attach).toHaveBeenCalledWith("first", first.contentWindow);
  await click("聊天");
  expect(first.style.display).toBe("none");
  chat.status = "ready";
  chat.unread = 3;
  await flushPromises();
  expect(first.style.display).not.toBe("none");
  expect(
    document
      .querySelector('button[aria-label="聊天"]')
      ?.getAttribute("aria-description"),
  ).toBe("3 条未读");
  first.dispatchEvent(new Event("load"));
  expect(attach).toHaveBeenCalledTimes(2);
  chat.instanceId = null;
  await flushPromises();
  expect(document.querySelector('button[aria-label="聊天"]')).toBeNull();
  expect(first.isConnected).toBe(false);
  first.dispatchEvent(new Event("load"));
  expect(attach).toHaveBeenCalledTimes(2);
  chat.instanceId = "pending";
  await flushPromises();
  model.session = { state: "anonymous", owner: null };
  await flushPromises();
  expect(frame()).toBeNull();
  chat.instanceId = "next";
  model.session = ready;
  await flushPromises();
  frame()!.dispatchEvent(new Event("load"));
  wrapper.unmount();
  wrapper = undefined;
  expect(detach.mock.calls).toEqual([["first"], ["next"]]);
});
