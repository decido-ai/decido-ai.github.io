(() => {
  const tablist = document.querySelector("#demo [role=tablist]");
  const tabs = Array.from(tablist.querySelectorAll("[role=tab]"));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));

  const choices = document.querySelector(".choices");
  const examples = Array.from(choices.querySelectorAll("[data-example]"));
  const snippets = document.querySelectorAll("[data-python]");
  const code = document.getElementById("sample-code");
  const modes = Array.from(code.querySelectorAll('input[type="radio"]'));

  function showCode(task) {
    examples.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.example === task)));
    snippets.forEach(snippet => { snippet.hidden = snippet.dataset.python !== task; });
    // Only the decision model supports the HTTP examples.
    modes[0].checked = true;
    modes.slice(1).forEach(mode => {
      mode.disabled = task !== "decide";
      mode.labels[0].hidden = mode.disabled;
    });
  }
  examples.forEach((button, index) => button.addEventListener("click", () => select(index)));
  choices.hidden = false;
  panels.forEach(panel => {
    panel.querySelector(".view-code").addEventListener("click", () => showCode(panel.id.slice(4)));
  });

  function select(index) {
    showCode(panels[index].id.slice(4));
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      // Keep all panels in the grid so changing tasks never shifts the layout.
      panels[i].hidden = false;
      panels[i].setAttribute("aria-hidden", String(!active));
      panels[i].inert = !active;
    });
  }
  // Keep the Quickstart links as fallbacks if scripts are unavailable.
  document.querySelectorAll("[data-code]").forEach(link => {
    const index = panels.findIndex(panel => panel.id === "cap-" + link.dataset.code);
    if (index < 0) return;
    link.href = "#what";
    link.addEventListener("click", () => select(index));
  });

  function followHash() {
    const index = panels.findIndex(panel => "#" + panel.id === location.hash);
    if (index >= 0) select(index);
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i));
    tab.addEventListener("keydown", event => {
      const next = { ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length,
        Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });
  tablist.hidden = false;
  select(0);
  followHash();
  window.addEventListener("hashchange", followHash);

  function chart(id, update) {
    const figure = document.getElementById(id);
    const select = figure.querySelector("select");
    const refresh = () => update(figure, select.selectedIndex);
    select.addEventListener("change", refresh);
    figure.querySelector(".filter").hidden = false;
    refresh();
  }

  function setMeasure(row, position, label) {
    row.querySelector(".measure").style.setProperty("--position", position + "%");
    row.querySelector("dd span:last-child").textContent = label;
  }

  chart("fig-speed", (figure, index) => {
    const short = index === 0;
    const local = figure.querySelector("#local-times");
    local.hidden = short;
    figure.querySelector("#short-times").hidden = !short;
    figure.querySelectorAll(".method").forEach((note, i) => { note.hidden = i !== Number(!short); });

    // The time bars start at zero. Use an axis in seconds and display subsecond results in ms.
    const seconds = [4, 5, 1.2][index];
    figure.querySelectorAll(".axis span").forEach((tick, i) => {
      tick.textContent = i === 0 ? "0" : seconds * i / 2 + " s";
    });
    let fast = "69";
    if (!short) {
      local.querySelectorAll("[data-scores]").forEach(row => {
        const ms = Number(row.dataset.scores.split(" ")[index - 1]);
        if (row.classList.contains("primary")) fast = String(ms);
        setMeasure(row, ms / (seconds * 1000) * 100, ms >= 1000 ? ms / 1000 + " s" : ms + " ms");
      });
    }
    figure.querySelector(".metric-value").textContent = fast;
    figure.querySelector(".context").textContent = ["Decido-1-Fast on a Mac", "Decido-1-Fast on M4 Pro CPU", "Decido-1-Fast on M4 Pro GPU"][index];
  });

  chart("fig-acc", (figure, index) => {
    // Keep the same 70–100% dot plot scale across benchmarks, including scores below Max's mean.
    figure.querySelectorAll("[data-scores]").forEach(row => {
      const score = row.dataset.scores.split(" ")[index];
      setMeasure(row, (Number(score) - 70) / 30 * 100, score + "%");
      if (row.classList.contains("primary")) figure.querySelector(".metric-value").textContent = score;
    });
  });
})();
