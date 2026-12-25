// The page behind a link of the app. The code follows the "#", so it is not sent to the server of this site; the browser
// asks the app's own server for the plan. Everything received is put in as text, never as markup.
(function () {
  "use strict";
  var cfg = window.MIRA || {}, URL_ = String(cfg.supabaseUrl || "").replace(/\/+$/, ""), KEY = String(cfg.supabaseAnonKey || "");
  var LOCALE = { en: "en-GB", de: "de-DE", pt: "pt-PT", ru: "ru-RU" };
  function $(id) { return document.getElementById(id); }
  function lang() { return (window.MIRA_LANG && window.MIRA_LANG()) || "en"; }
  function day(s) { var p = String(s).split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).toLocaleDateString(LOCALE[lang()] || "en-GB", { weekday: "short", day: "numeric", month: "long" }); }
  var got = null, kind = "plan", code = "";

  function show() {
    if (!got) return;
    if (kind === "plan") {
      $("by").textContent = got.by || ""; $("title").textContent = got.title; $("when").textContent = day(got.day);
      var l = $("stops"); l.textContent = "";
      (got.stops || []).slice(0, 24).forEach(function (s) { var li = document.createElement("li"), t = document.createElement("time"), n = document.createElement("span"); t.textContent = s.t; n.textContent = s.n; li.appendChild(t); li.appendChild(n); l.appendChild(li); });
    } else { $("by").textContent = (got.by ? got.by + " · " : "") + got.people + " / " + got.max; $("when").textContent = day(got.from) + " – " + day(got.to); }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var root = $("link"); if (!root) return;
    kind = root.dataset.kind; var published = root.dataset.published === "1", android = /Android/i.test(navigator.userAgent);
    code = decodeURIComponent(location.hash.slice(1)).toLowerCase();
    if (!/^[0-9a-hjkmnp-tv-z]{10}$/.test(code)) { $("gone").hidden = false; return; }
    var store = String(cfg.playUrl || "") + "&referrer=" + encodeURIComponent(kind + "=" + code);       // the app reads this after the installation and opens the link by itself
    var stay = location.origin + location.pathname + "?stay=1#" + code;
    var intent = "intent://" + kind + "/" + code + "#Intent;scheme=madeiraweather;package=com.vlad.madeiraweather;S.browser_fallback_url=" + encodeURIComponent(published ? store : stay) + ";end";
    $("open").href = intent; $("go").hidden = !android; $("other").hidden = android; $("soon").hidden = published || !android;
    if (published) { $("install").href = store; $("install").hidden = !android; }
    document.addEventListener("mira:lang", show);
    fetch(URL_ + "/rest/v1/rpc/" + (kind === "plan" ? "shared_plan" : "trip_peek"), { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_code: code }), credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (j) { if (!j) { $("gone").hidden = false; $("go").hidden = true; return; } got = j; show(); })
      .catch(function () { /* no connection: the app can still open the link */ });
    // Straight into the app where the browser allows it; without the app it goes to the installation.
    if (android && !/[?&]stay=1/.test(location.search)) { history.replaceState(null, "", stay); location.href = intent; }
  });
})();
