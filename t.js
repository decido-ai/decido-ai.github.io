// getdecido.ai page counter (see /privacy): sends events to /api/e, which keeps daily totals only.
// No cookies, no storage, no ids: a page view, where a visit came from (referring site or ?utm_source=), and link/button/copy clicks.
(() => {
  const SITE = /^(www\.)?getdecido\.ai$/;
  if (!SITE.test(location.hostname) && location.hostname !== "127.0.0.1") return;
  const send = (ev) => { try { navigator.sendBeacon("/api/e", JSON.stringify({ ev })); } catch (e) { /* best effort */ } };
  const clean = (s) => String(s).toLowerCase().replace(/[^a-z0-9._\/-]/g, "").slice(0, 48);
  const pathOf = (p) => clean(p.replace(/\.html$/, "").replace(/\/+$/, "")) || "/";
  const page = pathOf(location.pathname);
  const ev = [`view:${page}`];
  let ref = "";
  try { ref = new URL(document.referrer).hostname.replace(/^www\./, ""); } catch (e) { /* no referrer */ }
  if (!SITE.test(ref) && ref !== location.hostname) {          // a visit entering the site
    const KNOWN = [[/(^|\.)linkedin\.com$|^lnkd\.in$/, "linkedin"], [/(^|\.)google\.[a-z.]+$/, "google"], [/^t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, "x"],
                   [/(^|\.)huggingface\.co$|^hf\.co$/, "huggingface"], [/(^|\.)github\.com$|\.github\.io$/, "github"], [/^news\.ycombinator\.com$/, "hackernews"],
                   [/(^|\.)reddit\.com$/, "reddit"], [/(^|\.)pypi\.org$/, "pypi"], [/(^|\.)bing\.com$/, "bing"], [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
                   [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, "chatgpt"], [/(^|\.)perplexity\.ai$/, "perplexity"], [/(^|\.)claude\.ai$/, "claude"],
                   [/(^|\.)facebook\.com$/, "facebook"], [/(^|\.)ycombinator\.com$/, "ycombinator"]];
    const utm = new URLSearchParams(location.search).get("utm_source");
    const src = utm ? "utm." + clean(utm) : ref ? ((KNOWN.find(([re]) => re.test(ref)) || [])[1] || clean(ref)) : "direct";
    ev.push(`entry:${src.slice(0, 48) || "other"}`, `land:${page}`);
  }
  send(ev);
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("a[href], button");
    if (!el) return;
    if (el.tagName === "BUTTON") {
      if (/^copy/i.test(el.textContent.trim())) send(["copy:button"]);
      else if (el.id) send([`btn:${clean(el.id)}`]);
      return;
    }
    let u;
    try { u = new URL(el.getAttribute("href"), location.href); } catch (err) { return; }
    if (u.protocol === "mailto:") return send(["out:email"]);
    if (SITE.test(u.hostname) || u.hostname === location.hostname) {
      if (pathOf(u.pathname) !== page) send([`nav:${pathOf(u.pathname)}`]);
      return;
    }
    const h = u.hostname.replace(/^www\./, ""), seg = u.pathname.split("/");
    if (/(^|\.)huggingface\.co$/.test(h)) send([seg[1] === "decido-ai" && seg[2] ? `out:hf.${clean(seg[2]).slice(0, 40)}` : "out:hf"]);
    else send([`out:${{ "pypi.org": "pypi", "github.com": "github", "arxiv.org": "arxiv" }[h] || "other"}`]);
  }, true);
  document.addEventListener("copy", () => send([/pip install/.test(String(getSelection())) ? "copy:pip" : "copy:text"]));
})();
