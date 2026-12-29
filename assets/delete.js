// Self-service account deletion: sign in to Supabase, then call the delete_me() database function,
// which removes the auth user and everything linked to it (the same call the app makes).
// The session token is kept only in memory and only on this page; nothing is stored in the browser.
(function () {
  "use strict";
  var cfg = window.MIRA || {};
  var URL_ = String(cfg.supabaseUrl || "").replace(/\/+$/, "");
  var KEY = String(cfg.supabaseAnonKey || "");
  var token = null;

  var T = {
    en: { busy: "Please wait…", badLogin: "Wrong e-mail or password.", unconfirmed: "Confirm your e-mail first (see the link we sent you).",
          net: "No connection to the server. Try again later or use the e-mail option below.", failed: "Deletion failed. Try again or use the e-mail option below.",
          oauth: "Google sign-in was cancelled or failed." },
    de: { busy: "Bitte warten…", badLogin: "E-Mail oder Passwort falsch.", unconfirmed: "Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse.",
          net: "Keine Verbindung zum Server. Später erneut versuchen oder den E-Mail-Weg unten nutzen.", failed: "Löschen fehlgeschlagen. Erneut versuchen oder den E-Mail-Weg unten nutzen.",
          oauth: "Die Google-Anmeldung wurde abgebrochen oder ist fehlgeschlagen." },
    pt: { busy: "Aguarde…", badLogin: "Email ou palavra-passe incorretos.", unconfirmed: "Confirme primeiro o seu email.",
          net: "Sem ligação ao servidor. Tente mais tarde ou use a opção por email abaixo.", failed: "Não foi possível apagar. Tente de novo ou use a opção por email abaixo.",
          oauth: "O início de sessão com Google foi cancelado ou falhou." },
    ru: { busy: "Подождите…", badLogin: "Неверный e-mail или пароль.", unconfirmed: "Сначала подтвердите e-mail по ссылке из письма.",
          net: "Нет связи с сервером. Попробуйте позже или воспользуйтесь способом по e-mail ниже.", failed: "Не удалось удалить. Попробуйте ещё раз или напишите по e-mail.",
          oauth: "Вход через Google отменён или не удался." },
  };
  function t(k) { var l = (window.MIRA_LANG && window.MIRA_LANG()) || "en"; var w = ((window.MIRA_WORDS || {})[l] || {}).del, i = ["busy", "badLogin", "unconfirmed", "net", "failed", "oauth"].indexOf(k); return w ? w[i] : (T[l] || T.en)[k]; }
  function $(id) { return document.getElementById(id); }
  function status(id, msg, kind) { var el = $(id); el.textContent = msg || ""; el.className = "status" + (kind ? " " + kind : ""); }

  function api(path, opts) {
    opts = opts || {};
    var h = { apikey: KEY, "Content-Type": "application/json" };
    if (opts.auth) h.Authorization = "Bearer " + opts.auth;
    return fetch(URL_ + path, { method: opts.method || "GET", headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined,
                                 credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" });
  }

  function showConfirm(email) {
    $("signin").hidden = true; $("confirm").hidden = false;
    $("who").textContent = email || "";
    $("sure").checked = false; $("delete-btn").disabled = true;
  }
  function reset() {
    token = null;
    $("signin").hidden = false; $("confirm").hidden = true;
    $("password").value = "";
    status("delete-status", "");
  }

  function loadUser() {
    return api("/auth/v1/user", { auth: token }).then(function (r) {
      if (!r.ok) throw new Error("user " + r.status);
      return r.json();
    }).then(function (u) { showConfirm(u.email || ""); });
  }

  function signIn(e) {
    e.preventDefault();
    var btn = $("signin-btn"); btn.disabled = true; status("signin-status", t("busy"));
    api("/auth/v1/token?grant_type=password", { method: "POST", body: { email: $("email").value.trim(), password: $("password").value } })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        $("password").value = "";
        if (!res.ok || !res.j.access_token) {
          var m = String(res.j.error_description || res.j.msg || res.j.error_code || "");
          status("signin-status", /confirm/i.test(m) ? t("unconfirmed") : t("badLogin"), "err");
          return;
        }
        token = res.j.access_token;
        status("signin-status", "");
        showConfirm(res.j.user && res.j.user.email);
      })
      .catch(function () { status("signin-status", t("net"), "err"); })
      .then(function () { btn.disabled = false; });
  }

  function google() {
    var back = location.origin + location.pathname + "?lang=" + ((window.MIRA_LANG && window.MIRA_LANG()) || "en");
    location.assign(URL_ + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(back));
  }

  // Photos and videos lie outside the database: they go first, a hundred at a time.
  function dropFiles(n) {
    var me = "";
    try { me = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch (e) { return Promise.reject(e); }
    return api("/storage/v1/object/list/community", { method: "POST", auth: token, body: { prefix: me, limit: 100 } }).then(function (r) { return r.ok ? r.json() : []; }).then(function (l) {
      if (!l.length || n > 40) return;
      return api("/storage/v1/object/community", { method: "DELETE", auth: token, body: { prefixes: l.map(function (f) { return me + "/" + f.name; }) } }).then(function (r) { if (!r.ok) throw new Error("files " + r.status); return dropFiles(n + 1); });
    });
  }

  function del() {
    var btn = $("delete-btn"); btn.disabled = true; status("delete-status", t("busy"));
    dropFiles(0).then(function () { return api("/rest/v1/rpc/delete_me", { method: "POST", auth: token, body: {} }); })
      .then(function (r) {
        if (!r.ok) throw new Error("delete " + r.status);
        token = null;
        $("confirm").hidden = true; $("done").hidden = false;
      })
      .catch(function () { status("delete-status", t("failed"), "err"); btn.disabled = !$("sure").checked; });
  }

  // Returning from Google: Supabase puts the session in the URL fragment. Read it once and remove it from the address bar.
  function fromRedirect() {
    if (!location.hash || location.hash.length < 2) return false;
    var p = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, "", location.pathname + location.search);
    if (p.get("error")) { status("signin-status", t("oauth"), "err"); return false; }
    var at = p.get("access_token");
    if (!at) return false;
    token = at;
    loadUser().catch(function () { token = null; status("signin-status", t("oauth"), "err"); });
    return true;
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!URL_ || !KEY || !/^https:\/\//.test(URL_)) return;   // not configured: the page shows only the e-mail option
    $("signin").addEventListener("submit", signIn);
    $("google").addEventListener("click", google);
    $("sure").addEventListener("change", function () { $("delete-btn").disabled = !this.checked; });
    $("delete-btn").addEventListener("click", del);
    $("cancel-btn").addEventListener("click", reset);
    fromRedirect();
  });
})();
