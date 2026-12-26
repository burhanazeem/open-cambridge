// The Walk sunlight picker: a button that opens a listbox of looks,
// in the same warm paper style as the Views and Display menus.
export function createSkyMenu(root, { onOpen, onChange } = {}) {
  const button = root.querySelector("[aria-haspopup]");
  const list = root.querySelector("[role=listbox]");
  const label = root.querySelector("[data-sky-label]");
  const options = [...list.querySelectorAll("[role=option]")];
  const name = (option) => option.textContent.trim();
  const selected = () => options.find((o) => o.getAttribute("aria-selected") === "true") ?? options[0];

  function show(value) {
    const current = options.find((o) => o.dataset.value === value);
    if (!current) return;
    for (const option of options) option.setAttribute("aria-selected", String(option === current));
    root.dataset.value = value;
    label.textContent = name(current);
    button.setAttribute("aria-label", "Illustrative sunlight: " + name(current));
  }
  // Focusing the same option again does not scroll it after a rotation or manual scroll.
  function revealFocus() {
    const active = root.ownerDocument.activeElement;
    if (!list.hidden && options.includes(active)) active.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  root.ownerDocument.defaultView.addEventListener("resize", revealFocus);
  function open(target = selected()) {
    if (list.hidden) {
      list.hidden = false;
      button.setAttribute("aria-expanded", "true");
      onOpen?.();
    }
    target.focus({ preventScroll: true });
    revealFocus();
  }
  function close(refocus = false) {
    if (list.hidden) return;
    // Move focus before hiding, so it never drops to the page.
    if (refocus) button.focus();
    list.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }
  function choose(option) {
    const { value } = option.dataset;
    const changed = value !== root.dataset.value;
    show(value);
    close(true);
    if (changed) onChange?.(value);
  }

  button.addEventListener("click", () => (list.hidden ? open() : close()));
  list.addEventListener("click", (e) => {
    const option = e.target.closest("[role=option]");
    if (option) choose(option);
  });
  root.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" || e.key === "Tab") {
      if (list.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
      }
      close(true);
      return;
    }
    // -1 while focus is on the button.
    const at = options.indexOf(e.target);
    const last = options.length - 1;
    let target;
    if (e.key === "ArrowDown") target = at < 0 ? selected() : options[Math.min(at + 1, last)];
    else if (e.key === "ArrowUp") target = at < 0 ? selected() : options[Math.max(at - 1, 0)];
    else if (e.key === "Home") target = options[0];
    else if (e.key === "End") target = options[last];
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      if (at >= 0) choose(options[at]);
      else if (list.hidden) open();
      else close();
      return;
    } else if (!list.hidden && e.key.length === 1) {
      // Type a first letter to jump to the next look, as the native list did.
      const from = at < 0 ? options.indexOf(selected()) : at;
      const letter = e.key.toLowerCase();
      target = options
        .map((_, i) => options[(from + 1 + i) % options.length])
        .find((o) => name(o).toLowerCase().startsWith(letter));
    }
    if (!target) return;
    e.preventDefault();
    open(target);
  });
  // Some browsers click a focused button when Space is released.
  root.addEventListener("keyup", (e) => {
    if (e.key === " ") e.preventDefault();
  });
  root.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget)) close();
  });
  root.ownerDocument.addEventListener("pointerdown", (e) => {
    if (!root.contains(e.target)) close();
  });

  return {
    show,
    close,
    get isOpen() {
      return !list.hidden;
    },
  };
}
