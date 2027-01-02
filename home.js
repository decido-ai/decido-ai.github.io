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

  const demo = document.getElementById("demo");
  const tabs = demo.querySelector(".sample-tabs");
  const sampleButtons = tabs.querySelectorAll("[data-sample]");
  const more = tabs.querySelector(".more-samples");
  const titles = { support: "Example ticket", sales: "Sales email", audio: "Call audio", image: "Product photo",
    extract: "Order details", summarize: "Agent notes", "double-charge": "Double charge" };
  let sample = "support";
  const level = document.getElementById("level");
  const results = document.getElementById("results");
  const primary = document.querySelector(".pitch .primary-link");
  const secondary = document.querySelector(".pitch .secondary-link");
  const playgroundLink = document.querySelector(".start-link");
  const playground = playgroundLink.getAttribute("href");
  // Recorded Decido-Vision v2 predictions on the original photos. Only the display copies are resized.
  const photoLink = document.getElementById("show-photo");
  const photo = document.getElementById("listing-photo");
  const listings = [
    { image: "earrings", alt: photo.alt, title: document.getElementById("listing-title").textContent, yes: 0.01759798481570093 },
    { image: "chair", alt: "Marine blue upholstered armchair with wood arms", title: 'Amazon Brand – Rivet Huxley Mid-Century Modern Accent Chair, 28.3"W, Marine Blue', yes: 0.9844200807652214 }
  ];
  let listingIndex = 0;
  document.getElementById("next-photo").addEventListener("click", () => {
    listingIndex = (listingIndex + 1) % listings.length;
    const item = listings[listingIndex];
    photo.alt = item.alt;
    photo.src = "/media/listing-" + item.image + ".webp";
    document.getElementById("listing-title").textContent = item.title;
    document.getElementById("listing-answer").textContent = item.yes >= 0.5 ? "Match" : "No match";
    const confidence = (100 * Math.max(item.yes, 1 - item.yes)).toFixed(1) + "%";
    document.getElementById("vision-confidence").textContent = confidence;
    demo.querySelector("#cap-image .meter i").style.width = confidence;
  });

  const audioLink = document.querySelector('a[href="#demo-audio"]');
  const choices = document.querySelector(".choices");
  const examples = choices.querySelectorAll("[data-example]");
  const snippets = document.querySelectorAll("[data-python]");
  const modes = Array.from(document.querySelectorAll('#sample-code input[type="radio"]'));

  function showCode(task) {
    examples.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.example === task)));
    snippets.forEach(snippet => { snippet.hidden = snippet.dataset.python !== task; });
    modes[0].checked = true;
    modes.slice(1).forEach(mode => {
      mode.disabled = task !== "decide";
      mode.labels[0].hidden = mode.disabled;
    });
    document.querySelector(".setup .api-key").hidden = task !== "decide";
  }

  const local = window.DecidoDecision?.local;
  const measurement = document.querySelector("#measurement");
  const medians = {"support": 167, "sales": 116, "double-charge": 113};
  function updateProof(mode, duration) {
    measurement.hidden = mode === "edit" || !medians[sample];
    if (measurement.hidden) return;
    const live = mode === "live";
    const ms = live ? duration : medians[sample];
    const parent = live ? demo.querySelector(".demo-submit") : demo.querySelector(".demo-meta");
    parent.prepend(measurement);
    measurement.title = live ? "Time for this run" : "Saved example · median of 20 runs on M4 Pro CPU";
    document.getElementById("proof-label").textContent = ms + " ms";
    const source = live ? (local ? "this local run" : "this hosted run") : "median of 20 runs on M4 Pro CPU";
    measurement.setAttribute("aria-label", "Decido-1-Fast, " + ms + " milliseconds, " + source + ". Show timing details.");
  }
  for (const [id, panel] of [["compare-jev","jev-note"],["rank","rank-note"],["measurement","timing-note"]]) {
    const note=document.getElementById(panel);
    document.getElementById(id).onclick=()=>note.showModal();
    note.querySelector(".close-note").onclick=()=>note.close();
    note.querySelector("a").onclick=()=>note.close();
  }

  const editor = document.getElementById("demo-editor");
  const input = document.getElementById("demo-text-input");
  const edit = document.getElementById("edit-example");
  const reset = document.getElementById("demo-reset");
  const decide = document.getElementById("demo-decide");
  const status = document.getElementById("demo-status");
  const problem = document.getElementById("demo-error");
  const guide = document.getElementById("demo-guide");
  const summary = document.getElementById("demo-summary");
  const meta = demo.querySelector(".demo-meta");
  if (local) document.getElementById("demo-privacy").textContent = "This preview runs on your Mac. Your text stays here.";
  let presets, client, limits, running = false, revision = 0;
  let custom = null;

  // Use the exact same question definitions as Playground. No text is sent on edit.
  function preset(id) {
    presets ??= fetch("/playground-examples.json").then(r => r.json()).catch(err => {
      presets = null;
      throw err;
    });
    return presets.then(list => list.find(ex => ex.id === id).request);
  }

  function showAnswers(visible) {
    if (!visible) updateProof("edit");
    guide.hidden = visible;
    for (const el of [results, demo.querySelector(".result-head"), demo.querySelector(".rule")]) {
      el.hidden = !visible;
    }
  }

  function clearDecision() {
    revision++;
    client?.cancel?.();
    custom?.remove();
    custom = null;
    problem.textContent = status.textContent = "";
  }

  function prepareInput() {
    clearDecision();
    results.querySelector('[data-for="' + sample + '"]').hidden = false;
    showAnswers(false);
  }

  function openEditor() {
    if (editor.hidden) {
      const quote = demo.querySelector("blockquote:not([hidden])");
      input.value = (sample === "support" ? "Customer: " : "") + quote.textContent.slice(1, -1);
      quote.hidden = edit.hidden = meta.hidden = true;
      document.getElementById("example-title").textContent = "Your message";
      editor.hidden = reset.hidden = false;
      showAnswers(false);
      guide.querySelector("ul").replaceChildren();
      const id = sample;
      preset(id).then(({ questions }) => {
        if (editor.hidden || sample !== id) return;
        const items = Object.values(questions).map(q => {
          const li = document.createElement("li");
          li.textContent = q.instructions;
          return li;
        });
        guide.querySelector("ul").replaceChildren(...items);
      }).catch(() => {
        if (!editor.hidden && sample === id) problem.textContent = "Couldn’t load the questions. Press Decide to retry.";
      });
    }
    input.focus({ preventScroll: true });
    input.select();
    demo.scrollIntoView?.({ block: "nearest" });
  }

  function bestAnswer(answer, question) {
    const invalid = new Error("Decido returned an incomplete result. Try again.");
    if (answer?.type !== question.type) throw invalid;
    const binary = question.type === "noul";
    const scores = binary ? { yes: answer.noul, no: 1 - answer.noul } : answer.probabilities;
    const keys = binary ? ["yes", "no"] : Object.keys(question.criteria);
    if (!scores || keys.some(k => !Number.isFinite(scores[k]) || scores[k] < 0 || scores[k] > 1)) throw invalid;
    const key = keys.reduce((a, b) => scores[b] > scores[a] ? b : a);
    const label = question.type === "score" ? question.criteria[key] : key;
    return { label, probability: scores[key] };
  }

  // Build a separate set of rows. Reset always restores the audited saved probabilities.
  function renderLive(answers, questions) {
    const saved = results.querySelector("[data-for]:not([hidden])");
    const next = saved.cloneNode(true);
    next.removeAttribute("data-for");
    for (const row of next.querySelectorAll(".decision")) {
      const id = row.dataset.question;
      const { label, probability } = bestAnswer(answers?.[id], questions[id]);
      const name = label[0].toUpperCase() + label.slice(1);
      const score = row.querySelector("data");
      score.value = String(probability);
      row.querySelector(".suggestion").textContent = {
        team: "Route to " + name, urgency: "Set " + label + " priority",
        refund: label === "yes" ? "Tag refund request" : "Skip refund tag",
        approval: label === "yes" ? "Flag for legal review" : "Skip legal review",
        signed: label === "yes" ? "Mark as signed" : "Mark as unsigned"
      }[id];
    }
    saved.hidden = true;
    custom = next;
    results.append(next);
    showAnswers(true);
    applyRule();
    guide.parentElement.scrollIntoView?.({ block: "nearest" });
  }

  function verifyLength(request) {
    const enc = new TextEncoder();
    let bytes = enc.encode(request.state).length;
    for (const q of Object.values(request.questions)) {
      bytes += enc.encode(q.instructions).length;
      if (q.type === "choice") bytes += enc.encode(Object.entries(q.criteria).flat().join("")).length;
      if (q.type === "score") bytes += enc.encode(q.criteria.join("")).length;
    }
    if (bytes > (limits?.text || 3000) || request.state.length > limits?.state) {
      throw new Error("This message is too long for the demo. Shorten it and try again.");
    }
  }

  async function runDecision() {
    if (running) { client?.leave(); return; }
    prepareInput();
    const state = input.value.trim();
    if (!state) { problem.textContent = "Enter a message first."; input.focus(); return; }
    const version = revision;
    const id = sample;
    running = true;
    decide.disabled = true;
    problem.textContent = "";
    status.textContent = "Preparing…";
    try {
      const { questions } = await preset(id);
      if (!client) {
        const config = await fetch("/api/config", { cache: "no-store" }).then(r => r.json());
        if (!config.enabled) throw new Error(config.reason === "daily_cap"
          ? "Today’s free requests are used up. You can still try the saved examples."
          : "Live decisions are unavailable. Try a saved example or run locally.");
        limits = config.limits;
        client = window.DecidoDecision.create({
          config,
          status: text => { status.textContent = text; },
          error: text => { problem.textContent = text; },
          queue: on => {
            decide.textContent = on ? "Leave the line" : "Decide";
            decide.disabled = !on;
          },
          reveal: () => document.getElementById("ts").scrollIntoView?.({ block: "center" })
        });
      }
      if (version !== revision) return;
      const request = { state, questions };
      verifyLength(request);
      client.loadTurnstile();
      const res = await client.call(request, version);
      if (version !== revision) return;
      if (res.left) { status.textContent = "You left the line."; return; }
      if (res.blocked) throw new Error(res.message);
      if (res.r.status !== 200) throw new Error(typeof res.body.detail === "string" ? res.body.detail : "Couldn’t run this example. Try again.");
      renderLive(res.body.answers, questions);
      if (Number.isFinite(res.body.ms)) updateProof("live",res.body.ms);
      status.textContent = Number.isFinite(res.body.ms) ? "" : "Done";
    } catch (err) {
      if (version === revision) {
        status.textContent = "";
        problem.textContent = err instanceof TypeError ? "Couldn’t reach the demo. Try again or run locally." : err.message;
      }
    } finally {
      running = false;
      decide.disabled = false;
      if (version !== revision) status.textContent = "";
    }
  }

  input.addEventListener("input", prepareInput);
  decide.addEventListener("click", runDecision);
  reset.addEventListener("click", () => { showSample(sample); edit.focus(); });
  edit.addEventListener("click", openEditor);
  primary.addEventListener("click", event => {
    if (demo.dataset.task !== "decide" || !window.DecidoDecision || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openEditor();
  });

  // The threshold classifies the answers in the browser, without rerunning Decido.
  function applyRule() {
    const cutoff = Number(level.value) / 100;
    const rows = results.querySelectorAll(":scope > :not([hidden]) .decision");
    let automatic = 0;
    rows.forEach(row => {
      const score = row.querySelector("data");
      const p = Number(score.value);
      const act = p >= cutoff;
      // Use the actual probability for the rule. Keep the displayed score on its side of the cutoff.
      let label = Math.round(100 * p) + "%";
      if (!act && Math.round(p * 100) >= Number(level.value)) {
        label = Math.round(p * 1000) / 10 < Number(level.value)
          ? (p * 100).toFixed(1) + "%" : "<" + level.value + "%";
      } else if (p < 1 && label === "100%") label = ">99%";
      score.textContent = label;
      score.title = (p * 100).toFixed(2) + "%";
      row.querySelector(".meter i").style.width = p * 100 + "%";
      if (act) automatic++;
      row.classList.toggle("review", !act);
      row.querySelector(".next use").setAttribute("href", act ? "#i-check" : "#i-person");
      row.querySelector(".next span").textContent = act ? "Auto" : "Review";
    });
    const review = rows.length - automatic;
    summary.firstElementChild.textContent = automatic + " automated";
    summary.lastElementChild.textContent = review + (review === 1 ? " needs review" : " need review");
    const url = playground + "?example=" + sample + "&threshold=" + level.value;
    primary.href = window.DecidoDecision ? "#demo" : url + "#doc";
    guide.querySelector("a").href = url + "#qs";
    playgroundLink.href = sample === "support" && level.value === "90" ? playground : url;
    document.getElementById("code-level").textContent = cutoff.toFixed(2);
  }

  function showSample(value) {
    clearDecision();
    sample = value;
    updateProof("saved");
    input.value = "";
    editor.hidden = reset.hidden = true;
    meta.hidden = false;
    showAnswers(true);
    sampleButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.sample === value)));
    more.open = false;
    document.getElementById("example-title").textContent = titles[value];
    const task = ["extract", "summarize", "audio", "image"].includes(value) ? value : "decide";
    const isAudio = task === "audio";
    demo.dataset.task = task;
    demo.querySelectorAll("[data-for]").forEach(node => {
      node.hidden = !node.dataset.for.split(" ").includes(value);
    });
    demo.querySelectorAll(".output").forEach(panel => {
      panel.hidden = panel.id !== (isAudio ? "audio-output" : "cap-" + task);
    });
    document.getElementById("audio-input").hidden = !isAudio;
    if (isAudio) audio.preload = "metadata";
    else if (!audio.paused) audio.pause();
    edit.hidden = task !== "decide" || !window.DecidoDecision;
    primary.querySelector("span").textContent = {
      decide: "Try your own text", extract: "See extraction code",
      summarize: "See summary code", audio: "Request audio access", image: "Run a vision model"
    }[task];
    secondary.hidden = isAudio || task === "image";
    secondary.href = task === "decide" ? "/quickstart" : "/quickstart#extract";
    if (task === "decide") applyRule();
    else {
      playgroundLink.href = playground;
      primary.href = isAudio ? document.querySelector("#audio-output a").href
        : task === "image" ? "/quickstart#images" : "#code-" + task;
    }
    if (!isAudio && task !== "image") showCode(task);
  }

  examples.forEach(button => button.addEventListener("click", () => {
    showCode(button.dataset.example);
    history.replaceState(null, "", "#code-" + button.dataset.example);
  }));
  choices.hidden = false;
  // Retain Quickstart fallbacks without JavaScript and make each code example shareable.
  document.querySelectorAll("[data-code], .extra-output .view-code").forEach(link => {
    link.href = "#code-" + (link.dataset.code || link.closest(".output").id.slice(4));
  });
  document.querySelectorAll("[data-code], .extra-output .view-code, .pitch .primary-link").forEach(link => {
    link.addEventListener("click", () => {
      if (link.hash.startsWith("#code-")) openCode(link.hash);
    });
  });
  function openCode(hash) {
    const task = hash.slice("#code-".length);
    if (!Array.from(examples).some(button => button.dataset.example === task)) return;
    showCode(task);
    document.querySelector('[data-python="' + task + '"]').focus({ preventScroll: true });
    document.getElementById("sample-code").scrollIntoView?.({ block: "start" });
  }

  const hashes = {
    "#demo": "support", "#demo-text": "support", "#cap-decide": "support",
    "#demo-sales": "sales", "#demo-double-charge": "double-charge",
    "#cap-extract": "extract", "#cap-summarize": "summarize", "#demo-audio": "audio", "#demo-image": "image"
  };
  function followHash() {
    if (location.hash.startsWith("#code-")) return openCode(location.hash);
    const value = hashes[location.hash];
    if (value) {
      showSample(value);
      demo.scrollIntoView?.({ block: "center" });
    }
    if (["#fig-acc", "#fig-speed"].includes(location.hash)) {
      document.querySelector(".breakdown").open = true;
      document.querySelector(location.hash).scrollIntoView?.();
    }
  }
  sampleButtons.forEach(button => button.addEventListener("click", () => {
    const value = button.dataset.sample;
    if (more.contains(button)) more.querySelector("summary").focus();
    if (sample !== value) showSample(value);
    more.open = false;
    const hash = Object.keys(hashes).find(key => hashes[key] === value);
    history.replaceState(null, "", hash);
  }));
  document.addEventListener("click", event => {
    if (!more.contains(event.target)) more.open = false;
  });
  more.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      more.open = false;
      more.querySelector("summary").focus();
    }
  });
  more.addEventListener("focusout", event => {
    if (event.relatedTarget && !more.contains(event.relatedTarget)) more.open = false;
  });
  level.addEventListener("change", applyRule);
  photoLink.hidden = false;
  photoLink.addEventListener("click", () => {
    showSample("image");
    tabs.querySelector('[data-sample="image"]').focus({ preventScroll: true });
    demo.scrollIntoView?.({ block: "center" });
  });
  audioLink.hidden = false;
  audioLink.addEventListener("click", () => {
    showSample("audio");
    tabs.querySelector('[data-sample="audio"]').focus({ preventScroll: true });
    demo.scrollIntoView?.({ block: "center" });
  });
  tabs.hidden = false;
  document.getElementById("fixed-level").hidden = true;
  level.parentElement.hidden = false;
  showSample(sample);
  followHash();
  window.addEventListener("hashchange", followHash);
  // A reload may restore a scroll offset from a taller example above the snippet.
  if (location.hash.startsWith("#code-")) {
    window.addEventListener("pageshow", () => requestAnimationFrame(followHash), { once: true });
  }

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
