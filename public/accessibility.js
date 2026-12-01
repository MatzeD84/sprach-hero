export function setupAccessibility() {
  let serial = 0;
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (!(node instanceof Element)) continue;
      const dialogs = [...node.querySelectorAll("dialog")];
      if (node.matches("dialog")) dialogs.push(node);
      for (const dialog of dialogs) {
        const title = dialog.querySelector("h1,h2,h3");
        if (title && !dialog.hasAttribute("aria-label") && !dialog.hasAttribute("aria-labelledby")) {
          title.id ||= `dialog-title-${++serial}`;
          dialog.setAttribute("aria-labelledby", title.id);
        }
      }
    }
  }).observe(document.body, { childList:true, subtree:true });
  document.addEventListener("keydown", e => {
    if (e.key !== "Tab" || document.querySelector("dialog[open]")) return;
    const panel = document.querySelector(".study-panel");
    if (!panel) return;
    const buttons = [...panel.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]')]
      .filter(el => el.getClientRects().length);
    if (!buttons.length) return;
    const first = buttons[0], last = buttons.at(-1);
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || document.activeElement === panel)) {
      e.preventDefault(); first.focus();
    }
  });
}
