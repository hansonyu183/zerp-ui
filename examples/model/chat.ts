import { Chat } from "@zerp/ui/model";
import { reactive } from "vue";
import { model } from "./consumer";

// Opt-in synthetic consumer for the installed-package browser checks.
export function chatExample(unmount: () => void) {
  const calls: string[] = [];
  let generation = 0;
  function start() {
    chat.status = "connecting";
    chat.unread = 0;
    chat.instanceId = String(++generation);
  }
  const chat = reactive(
    new Chat({
      src: "about:blank",
      instanceId: null,
      unread: 0,
      status: "connecting",
      attach(id, frame) {
        calls.push("attach " + id);
        frame.document.body.innerHTML =
          '<textarea></textarea><div style="height:2000px"></div>';
      },
      detach(id) {
        calls.push("detach " + id);
        if (chat.instanceId === id) chat.instanceId = null;
      },
      retry(id) {
        calls.push("retry " + id);
        start();
      },
    }),
  );
  model.work.chat = chat;
  return {
    calls,
    unmount,
    login(operator: string) {
      start();
      model.session = {
        state: "ready",
        owner: { ledger: "demo", operator, generation: String(generation) },
      };
    },
    logout() {
      model.session = { state: "anonymous", owner: null };
    },
    update(id: string, status: Chat["status"], unread: number) {
      if (id !== chat.instanceId) return;
      chat.status = status;
      chat.unread = unread;
    },
  };
}
