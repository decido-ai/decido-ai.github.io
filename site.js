// On small screens the links stay visible until the disclosure is ready.
(() => {
  const toggle = document.querySelector(".menu-toggle");
  const links = document.getElementById("main-links");
  const header = toggle.closest("header");
  const setOpen = open => toggle.setAttribute("aria-expanded", String(open));
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!header.contains(event.target) || links.contains(event.target)) setOpen(false);
  });
  header.addEventListener("focusout", event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  toggle.hidden = false;

  // Read the exact plotted values so smaller screens need no separate score data.
  document.querySelectorAll(".report .plot").forEach(plot => {
    const list = document.createElement("dl");
    list.className = "score-list";
    for (const group of plot.querySelectorAll(".fig g")) {
      const name = group.querySelector(".name");
      const value = group.querySelector(".val");
      if (!name || !value) continue;
      const row = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = name.textContent;
      dd.textContent = value.textContent;
      if (group.classList.contains("ours")) row.className = "highlight";
      row.append(dt, dd);
      list.append(row);
    }
    if (list.childElementCount) plot.append(list);
  });

  // Keep links to the former standalone sections usable after grouping the text.
  function openLinkedSection() {
    const target = document.getElementById(location.hash.slice(1));
    const section = target?.closest("details.fold");
    if (!section) return;
    section.open = true;
    target.scrollIntoView?.({ block: "start" });
  }
  openLinkedSection();
  window.addEventListener("hashchange", openLinkedSection);
  let collapsed = [];
  window.addEventListener("beforeprint", () => {
    collapsed = Array.from(document.querySelectorAll("details.fold:not([open])"));
    collapsed.forEach(section => { section.open = true; });
  });
  window.addEventListener("afterprint", () => {
    collapsed.forEach(section => { section.open = false; });
  });

  function addCopyButton(container, getSource, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/></svg>';
    const state = document.createElement("span");
    state.setAttribute("role", "status");
    const reset = () => {
      state.className = "copy-label";
      state.textContent = container.classList.contains("code") ? "Copy" : "";
    };
    reset();
    button.append(state);
    let timer;
    button.addEventListener("click", async () => {
      const source = getSource();
      try {
        await navigator.clipboard.writeText(source.textContent);
        state.textContent = "Copied";
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(source);
        state.textContent = "Selected";
      }
      state.className = "copy-result";
      clearTimeout(timer);
      timer = setTimeout(reset, 1800);
    });
    container.append(button);
  }
  const install = document.querySelector(".install");
  if (install) addCopyButton(install, () => install.querySelector("code"), "Copy install command");
  const code = document.getElementById("sample-code");
  if (code) {
    addCopyButton(code, () => {
      const index = code.querySelector("input:checked").id.slice(1);
      return code.querySelector(".p" + index + ":not([hidden])");
    }, "Copy code");
  }
  // Only enhance static examples. Account keys and user output have separate controls.
  document.querySelectorAll("main.doc pre[data-lang], main.doc pre[data-copy]").forEach(pre => {
    const box = document.createElement("div");
    box.className = "doc-sample";
    pre.replaceWith(box);
    box.append(pre);
    addCopyButton(box, () => pre, "Copy " + (pre.dataset.lang || "code") + " example");
  });
})();
