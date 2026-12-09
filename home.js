document.documentElement.classList.add("js");
(function(){var e=document.querySelector(".al-scroll");if(e&&e.scrollWidth>e.clientWidth)e.scrollLeft=e.querySelector("svg").clientWidth*0.6;})();
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ---- live demo: type the input, think, reveal the answer (bars for decisions, JSON for extract / summarize)
  var EX = [
    { inp: "I was charged twice. Please refund one.", ask: "refund? · which team?", badge: "⚡ 69 ms", kind: "decide",
      rows: [["refund", "yes", 98], ["team", "billing", 89]] },
    { inp: "Invoice 4471 from Acme Tools. Total due $61.00.", ask: "{vendor, total}", badge: "", kind: "json",
      lines: [['{ "vendor": ', '"Acme Tools"', ','], ['  "total":  ', '61.0', ' }']] },
    { inp: "We'll move all 40 seats to the annual plan if the quote arrives by Friday.", ask: "{summary, next_step}", badge: "", kind: "json",
      lines: [['{ "summary":   ', '"Upgrade 40 seats to annual"', ','], ['  "next_step": ', '"Send the quote by Friday"', ' }']] }
  ];
  var tabs = document.querySelectorAll("#demo [role=tab]"), elIn = document.getElementById("demo-in"),
      elAsk = document.getElementById("demo-ask"), elOut = document.getElementById("demo-out"), box = document.getElementById("demo");
  if (!tabs.length || !elIn) return;
  var lbl = document.querySelector("#demo .demo-out .lbl"), body = document.querySelector("#demo .demo-body");
  var badge = document.createElement("span"); badge.className = "lat"; if (lbl) lbl.appendChild(badge);
  var HOLD = 3600, cur = 0, timers = [], auto = true, paused = false;
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function outDom(ex, animate) {
    var frag = document.createDocumentFragment();
    if (ex.kind === "decide") ex.rows.forEach(function (r, k) {
      var row = document.createElement("div"); row.className = "drow" + (animate ? " pre" : "");
      row.innerHTML = '<span class="dk"></span><span class="dv"></span><span class="dbar"><i></i></span><span class="dp"></span>';
      row.children[0].textContent = r[0]; row.children[1].textContent = r[1];
      row.querySelector("i").style.width = animate ? "0%" : r[2] + "%"; row.children[3].textContent = animate ? "0%" : r[2] + "%";
      row.dataset.p = r[2]; row.style.transitionDelay = (k * 120) + "ms"; frag.appendChild(row);
    });
    else ex.lines.forEach(function (l, k) {
      var ln = document.createElement("div"); ln.className = "jl" + (animate ? " pre" : "");
      ln.innerHTML = '<span class="jk"></span><b class="jv"></b><span class="jk"></span>';
      ln.children[0].textContent = l[0]; ln.children[1].textContent = l[1]; ln.children[2].textContent = l[2];
      ln.style.transitionDelay = (k * 160) + "ms"; frag.appendChild(ln);
    });
    return frag;
  }
  function reserve() {                 // the tallest example's height, so the page never jumps (phones stack in/out)
    if (!body) return;
    body.style.minHeight = ""; var max = 0, keepIn = elIn.textContent, keepAsk = elAsk.textContent, keepOut = [].slice.call(elOut.childNodes);
    EX.forEach(function (ex) { elIn.textContent = ex.inp; elAsk.textContent = ex.ask; elOut.textContent = ""; elOut.appendChild(outDom(ex, false)); max = Math.max(max, body.offsetHeight); });
    elIn.textContent = keepIn; elAsk.textContent = keepAsk; elOut.textContent = ""; keepOut.forEach(function (n) { elOut.appendChild(n); });
    if (max) body.style.minHeight = max + "px";
  }
  function setTab(i) {
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.classList.remove("prog"); });
    if (auto && !reduce) { void tabs[i].offsetWidth; tabs[i].style.setProperty("--dur", HOLD + "ms"); }
  }
  function show(i) {
    clear(); cur = i; setTab(i); var ex = EX[i];
    if (reduce) { elIn.textContent = ex.inp; elAsk.textContent = ex.ask; elOut.textContent = ""; elOut.appendChild(outDom(ex, false)); badge.textContent = ex.badge; badge.className = ex.badge ? "lat on" : "lat"; return next(6000); }
    box.classList.add("fading");
    later(function () {
      box.classList.remove("fading", "thinking"); badge.className = "lat"; elAsk.textContent = ""; elOut.textContent = "";
      var txt = document.createTextNode(""), caret = document.createElement("span"); caret.className = "caret";
      elIn.textContent = ""; elIn.appendChild(txt); elIn.appendChild(caret);
      var n = 0, per = Math.max(14, Math.min(28, 900 / ex.inp.length));
      (function type() {
        n++; txt.data = ex.inp.slice(0, n);
        if (n < ex.inp.length) return later(type, per);
        later(function () {
          caret.remove(); elAsk.textContent = ex.ask; box.classList.add("thinking");
          later(function () {
            box.classList.remove("thinking");
            elOut.appendChild(outDom(ex, true));
            requestAnimationFrame(function () { requestAnimationFrame(function () {
              [].forEach.call(elOut.children, function (c) { c.classList.remove("pre");
                if (c.classList.contains("drow")) { var p = +c.dataset.p, t0 = performance.now() + (parseInt(c.style.transitionDelay) || 0);
                  c.querySelector("i").style.width = p + "%";
                  (function cnt(now) { var q = Math.max(0, Math.min(1, (now - t0) / 700)); c.querySelector(".dp").textContent = Math.round(p * (1 - Math.pow(1 - q, 3))) + "%"; if (q < 1) requestAnimationFrame(cnt); })(performance.now()); } });
              badge.textContent = ex.badge; badge.className = ex.badge ? "lat on" : "lat";
              if (auto) tabs[cur].classList.add("prog");
            }); });
            next(HOLD);
          }, 520);
        }, 160);
      })();
    }, 220);
  }
  function next(ms) { later(function () { if (auto && !paused) show((cur + 1) % EX.length); else next(800); }, ms); }
  tabs.forEach(function (t) { t.addEventListener("click", function () { auto = false; tabs.forEach(function (x) { x.classList.remove("prog"); }); show(+t.dataset.i); }); });
  box.addEventListener("mouseenter", function () { paused = true; box.classList.add("paused"); });
  box.addEventListener("mouseleave", function () { paused = false; box.classList.remove("paused"); });
  reserve();
  var rt = null; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(reserve, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve);
  later(function () { show(0); }, 500);
  // ---- copy buttons on code samples
  document.querySelectorAll(".panes pre, .snip pre").forEach(function (pre) {
    var b = document.createElement("button"); b.type = "button"; b.className = "copybtn"; b.textContent = "Copy";
    b.addEventListener("click", function () {
      var t = pre.cloneNode(true); t.querySelectorAll(".copybtn").forEach(function (x) { x.remove(); });
      (navigator.clipboard ? navigator.clipboard.writeText(t.textContent) : Promise.reject()).then(function () {
        b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500); }, function () { b.textContent = "Select + Cmd-C"; });
    });
    pre.appendChild(b);
  });
  // ---- count-up numbers + section reveal
  function countUp(el) {
    var to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || "", t0 = null;
    if (reduce || !to) return;
    function f(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 900), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec) + suf; if (p < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return;
      e.target.classList.add("in"); e.target.querySelectorAll(".count").forEach(countUp); io.unobserve(e.target); }); }, { threshold: 0.12 });
    document.querySelectorAll(".reveal, .hstrip").forEach(function (el) { io.observe(el); });
  } else document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
})();







/* ---- race track + leaderboard climb: loop while visible */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var race = document.getElementById("race"), board = document.getElementById("board");
  function fmt(ms) { return ms < 1000 ? Math.round(ms) + " ms" : (ms / 1000).toFixed(1) + " s"; }
  var raceOn = false, boardOn = false, raceGen = 0, boardGen = 0;
  function runRace(gen) {
    if (!race || !raceOn || gen !== raceGen) return;
    var lanes = [].slice.call(race.querySelectorAll(".lane2")), t0 = performance.now();
    lanes.forEach(function (l) { l.classList.remove("done", "burst"); l.style.setProperty("--p", 0); l.querySelector(".l2-time").textContent = "0 ms"; });
    (function frame(now) {
      var el = now - t0, live = false;
      lanes.forEach(function (l) {
        var ms = +l.dataset.ms, p = Math.min(1, el / ms), e = 1 - Math.pow(1 - p, 2);
        l.style.setProperty("--p", e.toFixed(4));
        l.querySelector(".l2-time").textContent = fmt(Math.min(el, ms));
        if (p >= 1 && !l.classList.contains("done")) { l.classList.add("done"); if (l.classList.contains("us")) l.classList.add("burst"); }
        if (p < 1) live = true;
      });
      if (gen !== raceGen) return;
      if (live) requestAnimationFrame(frame); else setTimeout(function () { runRace(gen); }, 2200);
    })(t0);
  }
  function runBoard(gen) {
    if (!board || !boardOn || gen !== boardGen) return;
    var rows = [].slice.call(board.querySelectorAll("li")), start = [83.9, 80.0, 80.0], t0 = performance.now(), D = 1600;
    rows.forEach(function (r, k) { r.dataset.cur = start[k]; });
    (function frame(now) {
      var p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
      rows.forEach(function (r, k) { var to = +r.dataset.score, v = k === 0 ? to : start[k] + (to - start[k]) * e; r.dataset.cur = v; r.querySelector(".bs").textContent = v.toFixed(1); });
      var order = rows.slice().sort(function (a, b) { return b.dataset.cur - a.dataset.cur; });
      order.forEach(function (r, k) { r.style.setProperty("--r", k); r.querySelector(".rk").textContent = k + 1; r.classList.toggle("top", k === 0); });
      if (gen !== boardGen) return;
      if (p < 1) requestAnimationFrame(frame); else setTimeout(function () { runBoard(gen); }, 2600);
    })(t0);
  }
  function finalStates() {
    if (race) race.querySelectorAll(".lane2").forEach(function (l) { l.classList.add("done"); l.style.setProperty("--p", 1); });
    if (board) { var rows = [].slice.call(board.querySelectorAll("li")); rows.sort(function (a, b) { return b.dataset.score - a.dataset.score; })
      .forEach(function (r, k) { r.style.setProperty("--r", k); r.querySelector(".rk").textContent = k + 1; r.classList.toggle("top", k === 0); }); }
  }
  if (reduce || !("IntersectionObserver" in window)) { finalStates(); return; }
  if (board) [].slice.call(board.querySelectorAll("li")).forEach(function (r, k) { r.style.setProperty("--r", k); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) {
    if (e.target === race) { var was = raceOn; raceOn = e.isIntersecting; if (raceOn && !was) runRace(++raceGen); }
    if (e.target === board) { var wb = boardOn; boardOn = e.isIntersecting; if (boardOn && !wb) runBoard(++boardGen); }
  }); }, { threshold: 0.35 });
  if (race) io.observe(race); if (board) io.observe(board);
})();
