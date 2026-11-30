/* ===== Generated-app runtime: core (shell, storage, router, UI helpers) ===== */
(function () {
  "use strict";
  var cfg = window.__APP__;
  var A = window.A = { cfg: cfg, acts: {}, forms: {}, changes: {}, inputs: {}, screens: {}, cat: null, ui: {} };
  var PREFIX = "app:" + cfg.id + ":";

  /* ---------- utilities ---------- */
  A.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  A.icon = function (n, s) { return window.abIcon(n, s || 20); };
  A.uid = function () { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); };
  A.money = function (n) { return (n < 0 ? "-" : "") + "$" + Math.abs(n).toFixed(2); };
  A.today = function (d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  A.addDays = function (iso, n) { var d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return A.today(d); };
  A.niceDate = function (iso) { if (!iso) return ""; var d = new Date(iso.length <= 10 ? iso + "T12:00:00" : iso); return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }); };
  A.ago = function (ts) { var s = Math.round((Date.now() - ts) / 1000); if (s < 60) return "just now"; if (s < 3600) return Math.round(s / 60) + "m ago"; if (s < 86400) return Math.round(s / 3600) + "h ago"; return Math.round(s / 86400) + "d ago"; };
  A.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  A.has = function (f) { return cfg.features.indexOf(f) >= 0; };
  A.sample = cfg.sampleData !== "Start empty";

  /* ---------- storage ---------- */
  var mem = {};
  A.store = {
    get: function (k, d) { try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set: function (k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { mem[k] = v; if (!A._warned) { A._warned = 1; setTimeout(function () { A.toast("Storage is full, recent changes may not persist"); }, 50); } } },
    clearAll: function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k); }); } catch (e) {} mem = {}; }
  };
  A.save = function () { A.store.set("db", A.db); };
  A.state = A.store.get("state", { theme: "auto", user: null, premium: false, notes: [], unread: 0, coins: 0 });
  A.saveState = function () { A.store.set("state", A.state); };

  /* ---------- activity tracking (for analytics) ---------- */
  A.track = function (ev) {
    var t = A.store.get("activity", {}); var d = A.today();
    t[d] = t[d] || {}; t[d][ev] = (t[d][ev] || 0) + 1; A.store.set("activity", t);
  };

  /* ---------- notifications (in-app + Web Notifications) ---------- */
  A.notify = function (title, body, silent) {
    A.state.notes.unshift({ id: A.uid(), title: title, body: body || "", ts: Date.now(), read: false });
    A.state.notes = A.state.notes.slice(0, 50); A.saveState();
    if (A.has("notifications") && !silent && "Notification" in window && Notification.permission === "granted") {
      try { new Notification(cfg.name + ": " + title, { body: body || "" }); } catch (e) {}
    }
    A.renderChrome();
  };

  /* ---------- toast / sheet ---------- */
  A.toast = function (msg) {
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.getElementById("toasts").appendChild(t);
    setTimeout(function () { t.classList.add("out"); }, 2200); setTimeout(function () { t.remove(); }, 2600);
  };
  A.sheet = function (title, html, onMount) {
    A.closeSheet();
    var w = document.createElement("div"); w.className = "sheet-wrap"; w.id = "sheet";
    w.innerHTML = '<div class="sheet-backdrop" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="' + A.esc(title) + '"><div class="sheet-head"><h3>' + A.esc(title) + '</h3><button class="icon-btn" data-act="closeSheet" aria-label="Close">' + A.icon("x") + '</button></div><div class="sheet-body">' + html + '</div></div>';
    document.body.appendChild(w); requestAnimationFrame(function () { w.classList.add("in"); });
    var f = w.querySelector("input,textarea,select,button.btn"); if (f) setTimeout(function () { f.focus(); }, 60);
    if (onMount) onMount(w.querySelector(".sheet-body"));
  };
  A.closeSheet = function () { var s = document.getElementById("sheet"); if (s) s.remove(); };
  A.acts.closeSheet = function () { A.closeSheet(); };
  A.confirm = function (msg, yes) {
    A.sheet("Are you sure?", '<p class="muted">' + A.esc(msg) + '</p><div class="row gap end"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn danger" id="cfm-yes">Confirm</button></div>', function (b) {
      b.querySelector("#cfm-yes").onclick = function () { A.closeSheet(); yes(); };
    });
  };
  A.download = function (name, text, type) {
    var blob = new Blob([text], { type: type || "application/json" }); var u = URL.createObjectURL(blob);
    var a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  };

  /* ---------- small chart helper (SVG bars) ---------- */
  A.bars = function (data, opts) {
    opts = opts || {}; var h = opts.h || 120, max = Math.max.apply(null, data.map(function (d) { return d.v; }).concat([1]));
    var w = 100 / data.length;
    return '<svg class="chart" viewBox="0 0 100 ' + (h + 18) + '" preserveAspectRatio="none" role="img" aria-label="' + A.esc(opts.label || "Chart") + '">' + data.map(function (d, i) {
      var bh = Math.max(1.5, d.v / max * h); return '<rect x="' + (i * w + w * 0.18) + '" y="' + (h - bh) + '" width="' + (w * 0.64) + '" height="' + bh + '" rx="1.5" fill="var(--brand)" opacity="' + (d.hi ? 1 : 0.75) + '"><title>' + A.esc(d.l + ": " + d.v) + '</title></rect><text x="' + (i * w + w / 2) + '" y="' + (h + 13) + '" font-size="5.5" text-anchor="middle" fill="currentColor" opacity=".6">' + A.esc(d.l) + '</text>';
    }).join("") + '</svg>';
  };
  A.empty = function (icon, title, sub) { return '<div class="empty">' + A.icon(icon, 34) + '<h4>' + A.esc(title) + '</h4><p class="muted">' + A.esc(sub || "") + '</p></div>'; };

  /* ---------- navigation ---------- */
  A.tabs = [];
  A.current = null;
  A.go = function (id, push) {
    if (!A.screens[id]) id = A.tabs[0].id;
    if (A._cleanup && id !== A.current) { try { A._cleanup(); } catch (e) {} A._cleanup = null; }
    A.current = id; A.closeSheet(); A.track("view");
    if (push !== false) { try { history.replaceState(null, "", "#" + id); } catch (e) {} }
    A.render();
  };
  A.acts.go = function (el) { A.go(el.getAttribute("data-to")); };
  A.refresh = function () { A.render(); };

  A.render = function () {
    var v = document.getElementById("view"); var s = A.screens[A.current];
    A.renderChrome();
    if (cfg.needsAuth && !A.state.user) { v.innerHTML = A.authScreen(); return; }
    v.innerHTML = '<div class="screen-title"><h2>' + A.esc(s.label) + '</h2>' + (s.sub ? '<p class="muted">' + A.esc(s.sub) + '</p>' : "") + '</div><div class="screen" id="screen"></div>';
    var el = document.getElementById("screen");
    if (cfg.monetization === "Ads" && cfg.category !== "kids" && !A.state.premium && A.current === A.tabs[0].id) v.querySelector(".screen-title").insertAdjacentHTML("afterend", '<div class="adslot" role="note"><span class="tiny">AD · demo placement</span><b>Your sponsor here</b><span class="tiny muted">Banner ads appear here once an ad network is connected.</span></div>');
    try { s.render(el); } catch (e) { console.error(e); el.innerHTML = A.empty("info", "Something went wrong", String(e.message || e)); }
    v.scrollTop = 0;
  };

  A.renderChrome = function () {
    var unread = A.state.notes.filter(function (n) { return !n.read; }).length;
    var primary = A.tabs.filter(function (t) { return t.primary; }).slice(0, 4);
    var nav = document.getElementById("nav"); var side = document.getElementById("side");
    var cur = A.current;
    var moreActive = primary.every(function (t) { return t.id !== cur; });
    nav.innerHTML = primary.map(function (t) { return '<button class="tab' + (t.id === cur ? " on" : "") + '" data-act="go" data-to="' + t.id + '" aria-current="' + (t.id === cur ? "page" : "false") + '">' + A.icon(t.icon, 22) + '<span>' + A.esc(t.short || t.label) + '</span></button>'; }).join("") +
      '<button class="tab' + (moreActive ? " on" : "") + '" data-act="more">' + A.icon("layout-grid", 22) + '<span>More</span></button>';
    side.innerHTML = '<div class="side-group">' + A.tabs.map(function (t, i) {
      var sep = (i > 0 && A.tabs[i - 1].group !== t.group) ? '</div><div class="side-label">' + A.esc(t.group) + '</div><div class="side-group">' : "";
      return sep + '<button class="side-item' + (t.id === cur ? " on" : "") + '" data-act="go" data-to="' + t.id + '">' + A.icon(t.icon, 18) + '<span>' + A.esc(t.label) + '</span>' + (t.id === "notifications" && unread ? '<b class="badge">' + unread + '</b>' : "") + '</button>';
    }).join("") + '</div>';
    var hb = document.getElementById("head-actions");
    hb.innerHTML = (A.has("search") ? '<button class="icon-btn" data-act="go" data-to="search" aria-label="Search">' + A.icon("search") + '</button>' : "") +
      (A.has("notifications") ? '<button class="icon-btn rel" data-act="go" data-to="notifications" aria-label="Notifications">' + A.icon("bell") + (unread ? '<b class="dot">' + unread + '</b>' : "") + '</button>' : "") +
      (A.has("profiles") ? '<button class="avatar sm" data-act="go" data-to="profile" aria-label="Profile">' + A.avatar() + '</button>' : '<button class="icon-btn" data-act="go" data-to="settings" aria-label="Settings">' + A.icon("settings") + '</button>');
  };
  A.avatar = function () { var p = A.store.get("profile", null); if (p && p.photo) return '<img src="' + p.photo + '" alt="">'; return A.esc((p && p.emoji) || (A.state.user && A.state.user.name || "You").charAt(0).toUpperCase()); };
  A.acts.more = function () {
    A.sheet("All screens", '<div class="grid-tiles">' + A.tabs.map(function (t) { return '<button class="tile" data-act="go" data-to="' + t.id + '">' + A.icon(t.icon, 22) + '<span>' + A.esc(t.label) + '</span></button>'; }).join("") + '</div>');
  };

  /* ---------- auth (demo only: no credentials collected) ---------- */
  A.authScreen = function () {
    var methods = (cfg.auth && cfg.auth.length ? cfg.auth : ["Email and password"]);
    return '<div class="auth"><div class="auth-logo">' + A.logo() + '</div><h2>Welcome to ' + A.esc(cfg.name) + '</h2><p class="muted">' + A.esc(cfg.tagline || cfg.purpose) + '</p>' +
      '<form data-form="signin" class="stack"><label class="field"><span>Your display name</span><input name="name" required maxlength="40" placeholder="e.g. Alex" autocomplete="nickname"></label>' +
      methods.map(function (m, i) { return '<button class="btn ' + (i ? "ghost" : "primary") + ' block" type="submit" name="m" value="' + A.esc(m) + '">Continue with ' + A.esc(m.replace(/ sign-in| code| email/i, "")) + '</button>'; }).join("") +
      '</form><p class="tiny muted center">Demo sign-in: no passwords, codes or personal details are collected or sent anywhere.</p></div>';
  };
  A.forms.signin = function (fd, form, ev) {
    var m = (ev.submitter && ev.submitter.value) || "Demo";
    A.state.user = { name: fd.name.trim() || "Demo user", method: m, since: Date.now() }; A.saveState();
    A.notify("Welcome, " + A.state.user.name + "!", "You're signed in to the demo with " + m + ".", true);
    A.go(A.tabs[0].id);
  };
  A.logo = function () { return cfg.emoji ? '<span class="logo-emoji">' + A.esc(cfg.emoji) + '</span>' : '<span class="logo-letter">' + A.esc((cfg.name || "A").charAt(0).toUpperCase()) + '</span>'; };

  /* ---------- event delegation ---------- */
  function formData(form) { var o = {}; Array.prototype.forEach.call(form.elements, function (e) { if (!e.name) return; if (e.type === "checkbox") o[e.name] = e.checked; else if (e.type === "radio") { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.value; }); return o; }
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-act]"); if (!el) return;
    var fn = A.acts[el.getAttribute("data-act")]; if (fn) { ev.preventDefault(); fn(el, ev); }
  });
  document.addEventListener("submit", function (ev) {
    var f = ev.target.closest("[data-form]"); if (!f) return; ev.preventDefault();
    var fn = A.forms[f.getAttribute("data-form")]; if (fn) fn(formData(f), f, ev);
  });
  document.addEventListener("change", function (ev) { var el = ev.target.closest("[data-change]"); if (el && A.changes[el.getAttribute("data-change")]) A.changes[el.getAttribute("data-change")](el, ev); });
  document.addEventListener("input", function (ev) { var el = ev.target.closest("[data-input]"); if (el && A.inputs[el.getAttribute("data-input")]) A.inputs[el.getAttribute("data-input")](el, ev); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") A.closeSheet(); });

  /* ---------- theme ---------- */
  A.applyTheme = function () {
    var t = A.state.theme, dark = t === "dark" || (t === "auto" && (cfg.style === "Dark and sleek" || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches)));
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  };

  /* ---------- boot ---------- */
  A.boot = function () {
    var cat = A.CATS[cfg.category] || A.CATS.utilities; A.cat = cat;
    A.db = A.store.get("db", null);
    var ver = cfg.category + ":" + cat.version;
    if (!A.db || A.db._v !== ver) { A.db = cat.seed(A.sample); A.db._v = ver; A.save(); }
    cat.tabs.forEach(function (t, i) { t.group = cfg.name; t.primary = i < 3; A.tabs.push(t); A.screens[t.id] = t; });
    A.FEATURE_SCREENS.forEach(function (f) { if (A.has(f.feature)) { f.group = "Features"; A.tabs.push(f); A.screens[f.id] = f; } });
    A.EXTRA_SCREENS().forEach(function (f) { f.group = "App"; A.tabs.push(f); A.screens[f.id] = f; });
    var prim = A.tabs.filter(function (t) { return t.primary; }).length;
    for (var i = 0; prim < 4 && i < A.tabs.length; i++) { if (!A.tabs[i].primary && A.tabs[i].id !== "settings") { A.tabs[i].primary = true; prim++; } }
    A.applyTheme();
    if (window.matchMedia) try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", A.applyTheme); } catch (e) {}
    if (!A.store.get("welcomed", false)) { A.store.set("welcomed", true); A.notify("Welcome to " + cfg.name, cfg.tagline || "Your demo app is ready to explore.", true); }
    var h = (location.hash || "").slice(1);
    A.go(A.screens[h] ? h : A.tabs[0].id, false);
    if (cfg.mode === "export" && "serviceWorker" in navigator && /^https?:$/.test(location.protocol)) { navigator.serviceWorker.register("sw.js").catch(function () {}); }
    window.addEventListener("online", function () { A.toast("Back online"); A.renderChrome(); });
    window.addEventListener("offline", function () { A.toast("You're offline: everything still works"); });
  };
})();
