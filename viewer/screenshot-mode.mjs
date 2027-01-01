// Leave the scene running. CSS hides the controls without changing the
// dimensions that the cameras use to frame trips, buildings and the Dome.
export function screenshotMode($) {
  const canvas = $("scene"), exit = $("screenshotExit"), doc = canvas.ownerDocument;
  function show(on) {
    if (on) $("placeSettings").open = false;
    doc.body.classList.toggle("screenshot", on);
    exit.hidden = !on;
    if (on && doc.pointerLockElement) doc.exitPointerLock();
    canvas.focus({ preventScroll: true });
  }
  $("screenshotEnter").onclick = () => show(true);
  exit.onclick = () => show(false);

  // Consume the whole Escape press, including repeats. The next press can
  // still get out of a ride or dismiss a panel as usual.
  let exiting = false;
  doc.defaultView.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (!e.repeat) exiting = !exit.hidden;
      if (!exiting) return;
    } else {
      if (e.key.toLowerCase() !== "h" || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      // While driving, H belongs to the horn. Display and Escape still
      // enter and leave screenshot mode without interrupting the drive.
      if (doc.body.dataset.driving !== undefined) return;
      if (e.target !== canvas && e.target !== doc.body || doc.body.classList.contains("embed")) return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) show(exit.hidden);
  }, true);

  return { get active() { return !exit.hidden; } };
}
