// Language choice and config values for every page. No cookies, no analytics, no outside requests.
(function () {
  "use strict";
  var LANGS = ["en", "de", "pt", "ru"];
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
