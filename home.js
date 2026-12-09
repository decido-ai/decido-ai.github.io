document.documentElement.classList.add("js");
(function(){var e=document.querySelector(".al-scroll");if(e&&e.scrollWidth>e.clientWidth)e.scrollLeft=e.querySelector("svg").clientWidth*0.6;})();
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ---- live demo
  var EX = [
    { inp: "I was charged twice. Please refund one.",
      ask: "refund? · which team?",
      out: ["refund   <b>yes · 98%</b>", "team     <b>billing · 89%</b>"] },
    { inp: "Invoice 4471 from Acme Tools. Total due $61.00.",
      ask: "{vendor, total}",
      out: ['{ "vendor": <b>"Acme Tools"</b>,', '  "total":  <b>61.0</b> }'] },
    { inp: "We'll move all 40 seats to the annual plan if the quote arrives by Friday.",
      ask: "{summary, next_step}",
      out: ['{ "summary":   <b>"Upgrade 40 seats to annual"</b>,', '  "next_step": <b>"Send the quote by Friday"</b> }'] }
  ];
  var tabs = document.querySelectorAll("#demo [role=tab]"), elIn = document.getElementById("demo-in"),
      elAsk = document.getElementById("demo-ask"), elOut = document.getElementById("demo-out");
  if (!tabs.length || !elIn) return;
  var cur = 0, timers = [], auto = true, paused = false;
  // reserve the height of the tallest example so the page never jumps while the demo plays (phones stack in/out)
  var body = document.querySelector("#demo .demo-body");
  function reserve() {
    if (!body) return;
    body.style.minHeight = "";
    var max = 0, keep = [elIn.innerHTML, elAsk.innerHTML, elOut.innerHTML];
    EX.forEach(function (ex) {
      elIn.textContent = ex.inp; elAsk.textContent = ex.ask; elOut.innerHTML = ex.out.join("\n");
      max = Math.max(max, body.offsetHeight);
    });
    elIn.innerHTML = keep[0]; elAsk.innerHTML = keep[1]; elOut.innerHTML = keep[2];
    if (max) body.style.minHeight = max + "px";
  }
  reserve();
  var rt = null;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(reserve, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve);
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function show(i) {
    clear(); cur = i;
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); });
    var ex = EX[i];
    if (reduce) { elIn.textContent = ex.inp; elAsk.textContent = ex.ask; elOut.innerHTML = ex.out.join("\n"); return next(6000); }
    elIn.textContent = ""; elAsk.textContent = ""; elOut.innerHTML = "";
    var n = 0, step = Math.max(1, Math.ceil(ex.inp.length / 60));
    (function type() {
      n = Math.min(ex.inp.length, n + step);
      elIn.innerHTML = ""; elIn.appendChild(document.createTextNode(ex.inp.slice(0, n)));
      if (n < ex.inp.length) { var c = document.createElement("span"); c.className = "caret"; elIn.appendChild(c); later(type, 22); }
      else later(function () {
        elAsk.textContent = ex.ask;
        elOut.innerHTML = '<span class="think"><i></i><i></i><i></i></span>';
        later(function () {
          elOut.innerHTML = "";
          ex.out.forEach(function (l, k) { later(function () { var s = document.createElement("span"); s.className = "ln"; s.innerHTML = l; elOut.appendChild(s); }, k * 260); });
          next(ex.out.length * 260 + 3200);
        }, 650);
      }, 250);
    })();
  }
  function next(ms) { later(function () { if (auto && !paused) show((cur + 1) % EX.length); else next(1000); }, ms); }
  tabs.forEach(function (t) { t.addEventListener("click", function () { auto = false; show(+t.dataset.i); }); });
  var box = document.getElementById("demo");
  box.addEventListener("mouseenter", function () { paused = true; });
  box.addEventListener("mouseleave", function () { paused = false; });
  later(function () { show(0); }, 600);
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







/* ---- race (speed) + sliding dots (accuracy), started when visible */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var race = document.getElementById("race"), again = document.getElementById("race-again"), dots = document.querySelector(".dotplot");
  function fmt(ms) { return ms < 1000 ? Math.round(ms) + " ms" : (ms / 1000).toFixed(1) + " s"; }
  function run() {
    if (!race) return;
    var lanes = [].slice.call(race.querySelectorAll(".lane"));
    if (reduce) { lanes.forEach(function (l) { l.classList.add("done"); }); return; }
    var t0 = performance.now();
    lanes.forEach(function (l) { l.classList.remove("done"); l.querySelector(".fill").style.width = "0%"; l.querySelector(".ln-time").textContent = "0 ms"; });
    (function frame(now) {
      var el = now - t0, live = false;
      lanes.forEach(function (l) {
        var ms = +l.dataset.ms, p = Math.min(1, el / ms);
        l.querySelector(".fill").style.width = (p * 100).toFixed(1) + "%";
        l.querySelector(".ln-time").textContent = fmt(Math.min(el, ms));
        if (p >= 1) l.classList.add("done"); else live = true;
      });
      if (live) requestAnimationFrame(frame);
    })(t0);
  }
  if (again) again.addEventListener("click", run);
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (e.target === race) run(); else e.target.classList.add("go");
      io.unobserve(e.target); }); }, { threshold: 0.4 });
    if (race) io.observe(race); if (dots) io.observe(dots);
  } else { run(); if (dots) dots.classList.add("go"); }
})();
