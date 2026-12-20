import { createApp } from "vue";
import "@zerp/ui/style.css";
import App from "./App.vue";
import { chatExample } from "./chat";
const app = createApp(App);
if (location.search === "?chat")
  Object.assign(window, { chatExample: chatExample(() => app.unmount()) });
app.mount("#app");
