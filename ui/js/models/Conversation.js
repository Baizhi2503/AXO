// Domain models: plain data plus the rules for changing it.

export class Message {
  constructor(role, text) {
    this.role = role; // "user" | "assistant"
    this.text = text;
  }
}

export class Conversation {
  static DEFAULT_TITLE = "New chat";

  constructor() {
    this.id = crypto.randomUUID();
    this.title = Conversation.DEFAULT_TITLE;
    this.messages = [];
  }

  get isUntitled() {
    return this.title === Conversation.DEFAULT_TITLE;
  }

  addMessage(role, text) {
    const message = new Message(role, text);
    this.messages.push(message);
    // The first user message names the chat
    if (role === "user" && this.isUntitled) this.title = text.slice(0, 32);
    return message;
  }
}

export class ConversationStore {
  #conversations = [];
  #activeId = null;
  #listeners = new Set();

  get conversations() {
    return [...this.#conversations];
  }

  get active() {
    return this.#conversations.find((c) => c.id === this.#activeId) ?? null;
  }

  onChange(listener) {
    this.#listeners.add(listener);
  }

  #emit() {
    this.#listeners.forEach((listener) => listener(this));
  }

  create() {
    const conversation = new Conversation();
    this.#conversations.unshift(conversation);
    this.#activeId = conversation.id;
    this.#emit();
    return conversation;
  }

  activate(id) {
    this.#activeId = id;
    this.#emit();
  }

  ensureActive() {
    return this.active ?? this.create();
  }
}
