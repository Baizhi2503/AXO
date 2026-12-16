// Shared helpers (DRY): one place for DOM creation and timing.

export const $ = (selector, root = document) => root.querySelector(selector);

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createEl(tag, className = "", text = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}
