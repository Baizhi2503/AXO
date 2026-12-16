// Composition root: wires the store, model client and components together.
import { $ } from "./utils.js";
import { ConversationStore } from "./models/Conversation.js";
import { MockModelClient } from "./services/ModelClient.js";
import { MessageView, Skeleton, ApprovalQueue, ConversationList } from "./ui/Components.js";

class ChatApp {
  constructor({ model }) {
    this.model = model;
    this.store = new ConversationStore();

    this.messages = new MessageView($("#messages"));
    this.approvals = new ApprovalQueue($("#approvalList"), $("#noApprovals"));
    this.list = new ConversationList($("#convoList"), this.store, (id) => this.store.activate(id));
    this.status = $("#status");
    this.title = $("#chatTitle");

    this.hero = $("#hero");

    this.store.onChange(() => this.render());
    $("#newChat").addEventListener("click", () => this.store.create());
    $("#composer").addEventListener("submit", (e) => this.#onSubmit(e));
    document.querySelectorAll(".chip").forEach((chip) =>
      chip.addEventListener("click", () => this.send(chip.dataset.prompt))
    );
  }

  start() {
    this.store.create();
  }

  render() {
    const convo = this.store.active;
    this.title.textContent = convo.title;
    this.messages.replaceAll(convo.messages);
    this.hero.classList.toggle("hidden", convo.messages.length > 0);
    this.list.render();
  }

  #onSubmit(event) {
    event.preventDefault();
    const input = $("#input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    this.send(text);
  }

  async send(prompt) {
    const convo = this.store.ensureActive();
    convo.addMessage("user", prompt);
    this.hero.classList.add("hidden");
    this.messages.append("user", prompt);
    this.list.render();
    this.title.textContent = convo.title;

    this.#setStatus("Thinking…", true);
    const skeleton = new Skeleton(this.messages.container).show();
    const reply = await this.model.respond(prompt);

    await skeleton.handOff(this.messages, reply.text);
    convo.addMessage("assistant", reply.text);
    if (reply.approval) this.approvals.add(reply.approval);

    this.#setStatus("Idle", false);
  }

  #setStatus(text, busy) {
    this.status.textContent = text;
    this.status.classList.toggle("busy", busy);
  }
}

new ChatApp({ model: new MockModelClient() }).start();
