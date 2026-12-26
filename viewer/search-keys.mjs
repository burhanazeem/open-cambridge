// Keyboard movement through search suggestions, matching Walk.
// ArrowDown from the field focuses the first suggestion. ArrowDown and ArrowUp
// move through the list, and ArrowUp from the first suggestion returns to the
// field. Escape closes the list and puts focus back in the field.

export function bindSearchKeys(input, list, { close, open } = {}) {
  const shown = () => (open ? open() : true);
  const buttons = () => [...list.querySelectorAll("button")];
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" && shown()) {
      const first = buttons()[0];
      if (first) {
        e.preventDefault();
        first.focus();
      }
    }
    if (e.key === "Escape") {
      close?.();
      input.focus();
    }
  });
  list.addEventListener("keydown", (e) => {
    const all = buttons();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const from = all.indexOf(e.target.closest?.("button") || e.target);
      const to = from + (e.key === "ArrowDown" ? 1 : -1);
      if (to < 0) input.focus();
      else all[Math.min(to, all.length - 1)]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      input.focus();
      close?.();
    }
  });
}
