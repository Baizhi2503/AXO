// UI components. Each class owns one piece of the DOM and exposes a small API.
import { createEl, wait } from "../utils.js";

export class MessageView {
  constructor(container) {
    this.container = container;
  }

  append(role, text = "", animate = true) {
    const el = createEl("div", `msg ${role}`, text);
    if (!animate) el.style.animation = "none";
    this.container.appendChild(el);
    this.#scroll();
    return el;
  }

  replaceAll(messages) {
    this.container.innerHTML = "";
    messages.forEach((m) => this.append(m.role, m.text, false));
  }

  #scroll() {
    this.container.scrollTop = this.container.scrollHeight;
  }
}

// Skeleton placeholder with a graceful handoff to the real reply.
export class Skeleton {
  constructor(container) {
    this.container = container;
    this.el = createEl("div", "skeleton");
    this.el.innerHTML = "<span></span><span></span><span></span>";
  }

  show() {
    this.container.appendChild(this.el);
    this.container.scrollTop = this.container.scrollHeight;
    return this;
  }

  async handOff(messageView, text) {
    this.el.classList.add("leaving");
    await wait(350);
    this.el.remove();
    const target = messageView.append("assistant", "");
    for (const ch of text) {
      target.textContent += ch;
      await wait(12);
    }
  }
}

// Press-and-hold button: the fill grows while held; releasing early resets it.
export class HoldButton {
  static HOLD_MS = 1500;

  constructor(onConfirm) {
    this.onConfirm = onConfirm;
    this.el = createEl("button", "hold");
    this.fill = createEl("span", "fill");
    this.label = createEl("span", "label", "Hold to confirm");
    this.el.append(this.fill, this.label);
    this.start = 0;
    this.raf = 0;
    this.confirmed = false;
    this.#bind();
  }

  #bind() {
    this.el.addEventListener("pointerdown", () => this.#press());
    ["pointerup", "pointerleave", "pointercancel"].forEach((evt) =>
      this.el.addEventListener(evt, () => this.#release())
    );
  }

  #press() {
    if (this.confirmed) return;
    this.start = performance.now();
    this.raf = requestAnimationFrame(() => this.#tick());
  }

  #tick() {
    const pct = Math.min((performance.now() - this.start) / HoldButton.HOLD_MS, 1);
    this.fill.style.width = `${pct * 100}%`;
    if (pct >= 1) return this.#complete();
    this.raf = requestAnimationFrame(() => this.#tick());
  }

  #release() {
    if (this.confirmed) return;
    cancelAnimationFrame(this.raf);
    this.fill.style.transition = "width 0.25s ease-out";
    this.fill.style.width = "0%";
    setTimeout(() => (this.fill.style.transition = ""), 260);
  }

  #complete() {
    this.confirmed = true;
    this.el.classList.add("done");
    this.label.textContent = "Confirmed";
    this.fill.style.width = "100%";
    this.onConfirm();
  }
}

export class ApprovalCard {
  constructor(description, { onConfirm, onDismiss }) {
    this.el = createEl("div", "approval");
    this.el.append(
      createEl("div", "tier", "Destructive · needs approval"),
      createEl("p", "", description)
    );

    const hold = new HoldButton(() => setTimeout(() => onDismiss(this), 900));
    const deny = createEl("button", "deny", "Deny");
    deny.addEventListener("click", () => onDismiss(this));

    this.el.append(hold.el, deny);
  }

  async remove() {
    this.el.classList.add("leaving");
    await wait(300);
    this.el.remove();
  }
}

export class ApprovalQueue {
  constructor(listEl, emptyEl) {
    this.listEl = listEl;
    this.emptyEl = emptyEl;
  }

  add(description) {
    this.emptyEl.style.display = "none";
    const card = new ApprovalCard(description, {
      onDismiss: (c) => this.#dismiss(c),
    });
    this.listEl.prepend(card.el);
  }

  async #dismiss(card) {
    await card.remove();
    if (!this.listEl.children.length) this.emptyEl.style.display = "";
  }
}

export class ConversationList {
  constructor(listEl, store, onSelect) {
    this.listEl = listEl;
    this.store = store;
    this.onSelect = onSelect;
  }

  render() {
    this.listEl.innerHTML = "";
    const activeId = this.store.active?.id;
    this.store.conversations.forEach((c) => {
      const li = createEl("li", c.id === activeId ? "active" : "", c.title);
      li.addEventListener("click", () => this.onSelect(c.id));
      this.listEl.appendChild(li);
    });
  }
}
