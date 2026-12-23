(() => {
  const audio = document.getElementById("booking-call");
  const play = document.getElementById("play-call");
  const seek = document.getElementById("seek-call");
  const error = document.getElementById("call-error");
  const flag = document.getElementById("play-flag");
  // Times relative to the 29–39 s excerpt of T1-test-101-00035, open-max.
  const start = Number(flag.dataset.start);
  const end = Number(flag.dataset.end);
  const duration = Number(seek.max);
  const wave = seek.parentElement;
  wave.style.setProperty("--start", 100 * start / duration + "%");
  wave.style.setProperty("--end", 100 * end / duration + "%");
  let segmentOnly = false;
  let pendingTime = null;
  let frame;

  function seekTo(seconds) {
    if (audio.readyState) audio.currentTime = seconds;
    else pendingTime = seconds;
  }
  audio.addEventListener("loadedmetadata", () => {
    if (pendingTime !== null) audio.currentTime = pendingTime;
    pendingTime = null;
    showPosition();
  });
  function showPosition() {
    let position = pendingTime ?? audio.currentTime;
    if (segmentOnly && position >= end && !audio.paused) {
      audio.pause();
      position = end;
      seekTo(end);
    }
    seek.value = position;
    seek.setAttribute("aria-valuetext", position.toFixed(1) + " seconds");
    wave.style.setProperty("--played", 100 * position / duration + "%");
  }
  function tick() {
    showPosition();
    if (!audio.paused) frame = requestAnimationFrame(tick);
  }
  function updatePlayer() {
    const playing = !audio.paused && !audio.ended;
    play.classList.toggle("playing", playing);
    const action = playing ? "Pause" : audio.ended ? "Replay" : "Play";
    play.setAttribute("aria-label", action + " booking call");
    flag.querySelector("span").textContent = playing && segmentOnly ? "Pause segment" : "Play flagged 1.5 s";
    cancelAnimationFrame(frame);
    tick();
  }
  function playbackError() {
    error.hidden = false;
    updatePlayer();
  }
  async function listen(onlyFlag) {
    if (!audio.paused && (!onlyFlag || segmentOnly)) return audio.pause();
    error.hidden = true;
    if (audio.error) audio.load();
    if (onlyFlag) seekTo(start);
    else if (segmentOnly || audio.ended) seekTo(0);
    segmentOnly = onlyFlag;
    try {
      await audio.play();
      updatePlayer();
    } catch (err) {
      if (err.name !== "AbortError") playbackError();
    }
  }
  play.addEventListener("click", () => listen(false));
  flag.addEventListener("click", () => listen(true));
  seek.addEventListener("input", () => {
    segmentOnly = false;
    seekTo(Number(seek.value));
    updatePlayer();
  });
  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, updatePlayer);
  audio.addEventListener("timeupdate", showPosition);
  audio.addEventListener("error", playbackError);
  audio.controls = false;
  play.hidden = false;
  if (audio.error) playbackError();
  showPosition();

  const picker = document.querySelector(".input-picker");
  const inputs = picker.querySelectorAll("button");
  function showInput(id) {
    inputs.forEach(button => {
      const active = button.id === id;
      button.setAttribute("aria-pressed", String(active));
      for (const name of button.getAttribute("aria-controls").split(" ")) {
        document.getElementById(name).hidden = !active;
      }
    });
    if (id === "demo-audio") audio.preload = "metadata";
    else if (!audio.paused) audio.pause();
  }
  inputs.forEach(button => button.addEventListener("click", () => {
    showInput(button.id);
    history.replaceState(null, "", "#" + button.id);
  }));
  picker.hidden = false;
  const audioLink = document.querySelector('a[href="#demo-audio"]');
  audioLink.hidden = false;
  audioLink.addEventListener("click", () => showInput("demo-audio"));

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
    showInput("demo-text");
    const task = panels[index].id.slice(4);
    document.getElementById("demo").dataset.task = task;
    showCode(task);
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
    if (location.hash === "#demo-audio") return showInput("demo-audio");
    if (location.hash === "#demo-text" || location.hash === "#demo") return showInput("demo-text");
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
