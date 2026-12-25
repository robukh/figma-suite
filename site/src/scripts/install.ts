/** The clipboard API can be blocked, so fall back to copying a selection. */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.className = "fixed top-0 opacity-0";
    document.body.append(field);
    field.select();
    const done = document.execCommand("copy");
    field.remove();
    if (!done) throw new Error("copy blocked");
  }
}

for (const root of document.querySelectorAll<HTMLElement>("[data-tabs]")) {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const select = (tab: HTMLButtonElement) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")!)!.hidden = !on;
    }
    tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (step) select(tabs[(i + step + tabs.length) % tabs.length]);
    });
  });

  const status = root.querySelector<HTMLElement>("[data-copy-status]")!;
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
    let timer = 0;
    button.addEventListener("click", async () => {
      try {
        await copy(button.dataset.copy!);
        button.dataset.copied = "";
        delete status.dataset.failed;
        status.textContent = "Copied";
      } catch {
        status.dataset.failed = "";
        status.textContent = "Could not copy. Select the command and copy it yourself.";
      }
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        delete button.dataset.copied;
        if (!("failed" in status.dataset)) status.textContent = "";
      }, 2000);
      button.focus();
    });
  }
}

export {};
