// Language choice and config values for every page. No cookies, no analytics, no outside requests.
(function () {
  "use strict";
  var NAMES = window.MIRA_LANGS || { en: "English" }, LANGS = Object.keys(NAMES);
  var cfg = window.MIRA || {};

  function pickLang() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q && LANGS.indexOf(q) >= 0) return q;
    var nav = (navigator.languages || [navigator.language || "en"]);
    for (var i = 0; i < nav.length; i++) {
      var c = String(nav[i]).slice(0, 2).toLowerCase();
      if (LANGS.indexOf(c) >= 0) return c;
    }
    return "en";
  }

  function setLang(l) {
    document.documentElement.lang = l;
    document.querySelectorAll(".lang-switch a").forEach(function (a) {
      a.setAttribute("aria-current", a.dataset.l === l ? "true" : "false");
    });
    var now = document.getElementById("lang-now"); if (now) now.textContent = NAMES[l];
    var h = Array.prototype.filter.call(document.querySelectorAll("main h1, main h1 > span"), function (e) { return e.offsetWidth && !e.querySelector("[data-lang]"); })[0];
    if (h && !document.querySelector(".hero") && !document.getElementById("link")) document.title = "Mira · " + h.textContent;
    // Keep the language when moving between pages.
    document.querySelectorAll("a[data-keep-lang]").forEach(function (a) {
      var u = new URL(a.getAttribute("href"), location.href);
      u.searchParams.set("lang", l);
      a.setAttribute("href", u.pathname + u.search);
    });
    document.dispatchEvent(new CustomEvent("mira:lang", { detail: l }));
  }

  function fillConfig() {
    document.querySelectorAll("[data-cfg]").forEach(function (el) {
      var v = cfg[el.dataset.cfg];
      if (v) { el.textContent = v; el.classList.remove("missing"); }
      else { el.classList.add("missing"); }
    });
    document.querySelectorAll("a[data-cfg-mail]").forEach(function (a) {
      if (cfg.contactEmail) {
        var subj = a.dataset.cfgMail ? "?subject=" + encodeURIComponent(a.dataset.cfgMail) : "";
        a.href = "mailto:" + cfg.contactEmail + subj;
      } else { a.removeAttribute("href"); a.classList.add("missing"); }
    });
    document.querySelectorAll("a[data-cfg-href]").forEach(function (a) {
      var v = cfg[a.dataset.cfgHref];
      if (v) a.href = v;
    });
    document.querySelectorAll("[data-show-if]").forEach(function (el) {
      el.hidden = !cfg[el.dataset.showIf];
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    fillConfig();
    document.querySelectorAll(".lang-switch a").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var u = new URL(location.href);
        u.searchParams.set("lang", a.dataset.l);
        history.replaceState(null, "", u.pathname + u.search + u.hash);
        setLang(a.dataset.l);
        var d = a.closest("details"); d.open = false; d.querySelector("summary").focus({ preventScroll: true });
      });
    });
    setLang(pickLang());
    var y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  });

  window.MIRA_LANG = function () { return document.documentElement.lang || "en"; };
})();
// On a phone the menu is wider than the screen: bring the open page into view, also after the language changes.
(function () {
  function show() { var n = document.querySelector("nav.links"), a = n && n.querySelector('[aria-current="page"]'); if (a) n.scrollLeft = a.offsetLeft - n.offsetLeft - 40; }
  show(); new MutationObserver(show).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
// Pictures of the app: arrows, dots and dragging with the mouse in place of the system scroll bar.
(function () {
  var WORD = { en: ["Previous pictures", "Next pictures", "Picture"], de: ["Vorherige Bilder", "Nächste Bilder", "Bild"], pt: ["Imagens anteriores", "Imagens seguintes", "Imagem"], ru: ["Предыдущие картинки", "Следующие картинки", "Картинка"] };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll(".shots").forEach(function (row) {
    var pics = Array.prototype.slice.call(row.querySelectorAll("img")); if (pics.length < 2) return;
    var lang = (row.closest("[data-lang]") || document.documentElement).getAttribute(row.closest("[data-lang]") ? "data-lang" : "lang"), w = WORD[lang] || ((window.MIRA_WORDS || {})[lang] || {}).shots || WORD.en;
    var box = document.createElement("div"); box.className = "shots-box"; row.parentNode.insertBefore(box, row); box.appendChild(row); row.tabIndex = 0;
    function step() { return pics[1].offsetLeft - pics[0].offsetLeft; }
    function end() { return row.scrollWidth - row.clientWidth; }
    function go(x) { row.scrollTo({ left: Math.max(0, Math.min(end(), x)), behavior: calm.matches ? "auto" : "smooth" }); }
    function button(cls, label, act) { var b = document.createElement("button"); b.type = "button"; if (cls) b.className = cls; b.setAttribute("aria-label", label); b.addEventListener("click", act); return b; }
    function arrow(cls, label, d, dir) {
      var b = button("shots-arrow " + cls, label, function () { go((Math.round(row.scrollLeft / step()) + dir * Math.max(1, Math.floor(row.clientWidth / step()))) * step()); });
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.appendChild(p); b.appendChild(s); box.appendChild(b); return b;
    }
    var prev = arrow("prev", w[0], "M15 5l-7 7 7 7", -1), next = arrow("next", w[1], "M9 5l7 7-7 7", 1), dots = document.createElement("div"); dots.className = "shots-dots"; box.appendChild(dots);
    function draw() {
      if (!row.clientWidth) return;                                       // the row of another language is hidden
      var n = Math.max(1, Math.ceil(end() / step() - 0.05) + 1);          // as many dots as there are places to stop
      if (dots.children.length !== n) { dots.textContent = ""; for (var i = 0; i < n; i++) (function (k) { dots.appendChild(button("", w[2] + " " + (k + 1), function () { go(k * step()); })); })(i); }
      dots.hidden = n < 2;
      var at = row.scrollLeft >= end() - 2 ? n - 1 : Math.min(n - 1, Math.round(row.scrollLeft / step()));
      Array.prototype.forEach.call(dots.children, function (b, i) { b.setAttribute("aria-current", i === at ? "true" : "false"); });
      prev.disabled = row.scrollLeft < 2; next.disabled = row.scrollLeft >= end() - 2;
    }
    var from = null, left = 0;
    row.addEventListener("dragstart", function (e) { e.preventDefault(); });
    row.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button === 0) { from = e.clientX; left = row.scrollLeft; } });
    window.addEventListener("pointermove", function (e) { if (from === null) return; if (Math.abs(e.clientX - from) > 4) row.classList.add("drag"); row.scrollLeft = left - (e.clientX - from); });
    ["pointerup", "pointercancel", "blur"].forEach(function (t) { window.addEventListener(t, function () { if (from === null) return; from = null; var x = Math.round(row.scrollLeft / step()) * step(); row.classList.remove("drag"); go(x); }); });
    row.addEventListener("scroll", draw, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(draw).observe(row); else window.addEventListener("resize", draw);
    pics.forEach(function (i) { i.addEventListener("load", draw); }); draw();
  });
})();
// The list of languages closes with a tap beside it or with Escape. On the contact page the address can be copied.
(function () {
  var d = document.querySelector("details.lang-switch");
  if (d) {
    document.addEventListener("click", function (e) { if (d.open && !d.contains(e.target)) d.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && d.open) { d.open = false; d.querySelector("summary").focus(); } });
  }
  var b = document.getElementById("copy"); if (!b) return;
  var word = document.getElementById("copy-word"), done = document.getElementById("copied"), box = document.getElementById("address"), timer = 0;
  function ok() { word.hidden = true; done.hidden = false; document.getElementById("copy-status").textContent = done.innerText; clearTimeout(timer); timer = setTimeout(function () { word.hidden = false; done.hidden = true; }, 2500); }
  function select() { var r = document.createRange(), s = getSelection(); r.selectNodeContents(box); s.removeAllRanges(); s.addRange(r); return document.execCommand("copy"); }
  b.addEventListener("click", function () {
    var text = box.textContent.trim();
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () { if (select()) ok(); }); else if (select()) ok();
  });
})();
