// AXO interface. Uses mock replies until the backend exists.
// Swap `mockModel` for a fetch to the backend's streaming endpoint later.

const $ = (sel) => document.querySelector(sel);
const messagesEl = $("#messages");
const convoListEl = $("#convoList");
const statusEl = $("#status");
const chatTitleEl = $("#chatTitle");
const approvalListEl = $("#approvalList");
const noApprovalsEl = $("#noApprovals");

const HOLD_MS = 1500; // how long to hold a destructive action before it confirms

const state = { convos: [], activeId: null };

function newConvo() {
  const convo = { id: crypto.randomUUID(), title: "New chat", messages: [] };
  state.convos.unshift(convo);
  setActive(convo.id);
  renderConvos();
}

function setActive(id) {
  state.activeId = id;
  const convo = active();
  chatTitleEl.textContent = convo.title;
  messagesEl.innerHTML = "";
  convo.messages.forEach((m) => appendMessage(m.role, m.text, false));
  renderConvos();
}

function active() {
  return state.convos.find((c) => c.id === state.activeId);
}

function renderConvos() {
  convoListEl.innerHTML = "";
  state.convos.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = c.title;
    if (c.id === state.activeId) li.classList.add("active");
    li.addEventListener("click", () => setActive(c.id));
    convoListEl.appendChild(li);
  });
}

function appendMessage(role, text, animate = true) {
  const el = document.createElement("div");
  el.className = `msg ${role}`;
  el.textContent = text;
  if (!animate) el.style.animation = "none";
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return el;
}

function showSkeleton() {
  const el = document.createElement("div");
  el.className = "skeleton";
  el.innerHTML = "<span></span><span></span><span></span>";
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return el;
}

// Skeleton handoff: fade the placeholder out, then type the real reply in its place.
async function handOff(skeleton, text) {
  skeleton.classList.add("leaving");
  await wait(350);
  skeleton.remove();
  const el = appendMessage("assistant", "");
  for (const ch of text) {
    el.textContent += ch;
    await wait(12);
  }
}

// Placeholder reply until the real model is connected
function mockModel(prompt) {
  if (/delete|block|send|shell/i.test(prompt)) {
    return {
      text: "That's a risky action, so I've queued it for approval on the right.",
      approval: `Run: ${prompt}`,
    };
  }
  return { text: `You said: "${prompt}". The real model will answer here once the backend is connected.`, approval: null };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function send(prompt) {
  if (!state.activeId) newConvo();
  const convo = active();
  if (convo.title === "New chat") {
    convo.title = prompt.slice(0, 32);
    chatTitleEl.textContent = convo.title;
  }
  convo.messages.push({ role: "user", text: prompt });
  appendMessage("user", prompt);

  statusEl.textContent = "Thinking…";
  statusEl.classList.add("busy");
  const skeleton = showSkeleton();

  await wait(900); // stands in for network + model time
  const reply = mockModel(prompt);
  await handOff(skeleton, reply.text);
  convo.messages.push({ role: "assistant", text: reply.text });

  if (reply.approval) addApproval(reply.approval);

  statusEl.textContent = "Idle";
  statusEl.classList.remove("busy");
}

// Hold-to-confirm: a deliberate press for risky actions, so one stray click can't run them
function addApproval(description) {
  noApprovalsEl.style.display = "none";
  const card = document.createElement("div");
  card.className = "approval";
  card.innerHTML = `
    <div class="tier">Destructive · needs approval</div>
    <p></p>
    <button class="hold"><span class="fill"></span><span class="label">Hold to confirm</span></button>
    <button class="deny">Deny</button>`;
  card.querySelector("p").textContent = description;

  const hold = card.querySelector(".hold");
  const fill = hold.querySelector(".fill");
  const label = hold.querySelector(".label");
  let start = 0;
  let raf = 0;

  const tick = () => {
    const pct = Math.min((performance.now() - start) / HOLD_MS, 1);
    fill.style.width = `${pct * 100}%`;
    if (pct >= 1) {
      confirmed();
      return;
    }
    raf = requestAnimationFrame(tick);
  };

  const press = () => {
    if (hold.classList.contains("done")) return;
    start = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const release = () => {
    if (hold.classList.contains("done")) return;
    cancelAnimationFrame(raf);
    fill.style.transition = "width 0.25s ease-out";
    fill.style.width = "0%";
    setTimeout(() => (fill.style.transition = ""), 260);
  };

  function confirmed() {
    hold.classList.add("done");
    label.textContent = "Confirmed";
    fill.style.width = "100%";
    setTimeout(() => dismiss(card), 900);
  }

  hold.addEventListener("pointerdown", press);
  hold.addEventListener("pointerup", release);
  hold.addEventListener("pointerleave", release);
  hold.addEventListener("pointercancel", release);
  card.querySelector(".deny").addEventListener("click", () => dismiss(card));

  approvalListEl.prepend(card);
}

function dismiss(card) {
  card.classList.add("leaving");
  setTimeout(() => {
    card.remove();
    if (!approvalListEl.children.length) noApprovalsEl.style.display = "";
  }, 300);
}

$("#composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  send(text);
});

$("#newChat").addEventListener("click", newConvo);

newConvo();
