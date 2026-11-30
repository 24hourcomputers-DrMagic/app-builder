/* App Builder: main UI (dashboard, wizard, project view, templates) */
(function () {
  "use strict";
  var D = window.AB_DATA, S = window.AB_STORE, G = window.AB_GEN, P = D.PRICING;
  var root = document.getElementById("root");
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var icon = function (n, s) { return window.abIcon(n, s || 18); };
  var cat = function (id) { return D.CATEGORIES.filter(function (c) { return c.id === id; })[0]; };
  var ago = function (ts) { if (!ts) return "never"; var s = (Date.now() - ts) / 1000; if (s < 60) return "just now"; if (s < 3600) return Math.round(s / 60) + " min ago"; if (s < 86400) return Math.round(s / 3600) + " h ago"; if (s < 86400 * 30) return Math.round(s / 86400) + " d ago"; return new Date(ts).toLocaleDateString(); };

  /* ---------------- shared UI helpers ---------------- */
  function toast(msg) { var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.innerHTML = icon("check", 16) + "<span>" + esc(msg) + "</span>"; document.getElementById("toasts").appendChild(t); setTimeout(function () { t.classList.add("out"); }, 2400); setTimeout(function () { t.remove(); }, 2800); }
  function modal(title, body, onMount, wide) {
    closeModal(); var lastFocus = document.activeElement;
    var w = document.createElement("div"); w.className = "modal-wrap"; w.id = "modal";
    w.innerHTML = '<div class="modal-backdrop" data-close></div><div class="modal' + (wide ? " wide" : "") + '" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h3 id="modal-title">' + esc(title) + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon("x", 20) + '</button></div><div class="modal-body">' + body + '</div></div>';
    document.body.appendChild(w); requestAnimationFrame(function () { w.classList.add("in"); });
    w.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeModal(); });
    w._lastFocus = lastFocus;
    var f = w.querySelector(".modal-body input, .modal-body textarea, .modal-body button"); if (f) setTimeout(function () { f.focus(); }, 50);
    if (onMount) onMount(w.querySelector(".modal-body"));
    return w;
  }
  function closeModal() { var m = document.getElementById("modal"); if (m) { var lf = m._lastFocus; m.remove(); if (lf && lf.focus) try { lf.focus(); } catch (e) {} } }
  function confirmBox(msg, yesLabel, yes) { modal("Please confirm", '<p class="muted">' + esc(msg) + '</p><div class="row end gap"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="cf-yes">' + esc(yesLabel) + '</button></div>', function (b) { b.querySelector("#cf-yes").onclick = function () { closeModal(); yes(); }; }); }
  function download(name, data, type) { var blob = data instanceof Blob ? data : new Blob([data], { type: type || "text/plain" }); var u = URL.createObjectURL(blob); var a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  function copy(text, msg) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast(msg || "Copied"); }, function () { modal("Copy", '<textarea class="mono" rows="10" readonly>' + esc(text) + '</textarea>'); }); }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function appIcon(a, size) { var c = G.validHex(a.color), k = cat(a.category); return '<span class="app-icon" style="--c:' + c + ';--ci:' + G.ink(c) + ';width:' + (size || 44) + 'px;height:' + (size || 44) + 'px">' + (a.emoji ? '<span class="emo">' + esc(a.emoji) + '</span>' : k ? icon(k.icon, Math.round((size || 44) * 0.5)) : esc((a.appName || "A").charAt(0))) + '</span>'; }
  function priceBlock(compact) {
    return '<div class="price-card' + (compact ? " compact" : "") + '"><div class="price-main"><div class="price-big"><span class="amt">7 days free</span></div><div class="muted">' + esc(P.trialCovers) + '</div></div><div class="price-then"><div class="price-big"><span class="amt">$9.99</span><span class="per">CAD / month</span></div><div class="muted">' + esc(P.monthlyWhen) + '. Cancel anytime.</div></div>' +
      (compact ? "" : '<ul class="price-list"><li>' + icon("check", 16) + 'A working demo app, generated from your answers</li><li>' + icon("check", 16) + 'Live preview on phone, tablet and desktop</li><li>' + icon("check", 16) + 'Export as a standalone web app, PWA package and build spec</li></ul>') + '</div>';
  }

  /* ---------------- theme ---------------- */
  function applyTheme() { var t = S.settings().theme, dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.setAttribute("data-theme", dark ? "dark" : "light"); var b = document.getElementById("theme-btn"); if (b) { b.innerHTML = icon(t === "auto" ? "sun-moon" : t === "dark" ? "moon" : "sun", 18); b.setAttribute("aria-label", "Theme: " + t); b.title = "Theme: " + t; } }
  document.getElementById("theme-btn").addEventListener("click", function () { var order = ["auto", "light", "dark"], t = S.settings().theme; S.setSetting("theme", order[(order.indexOf(t) + 1) % 3]); applyTheme(); toast("Theme: " + S.settings().theme); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
  document.getElementById("badge").textContent = P.badge;

  /* ======================= DASHBOARD ======================= */
  var dash = { q: "", cat: "all" };
  function viewDashboard() {
    S.projects().forEach(function (p) { if (p.status !== "built" && !p.answers.category && !p.answers.appName) S.remove(p.id); });
    var all = S.projects(), tpls = S.templates(), sort = S.settings().sort || "updated";
    var list = all.filter(function (p) { var a = p.answers; return (dash.cat === "all" || a.category === dash.cat) && (!dash.q || ((a.appName || "") + " " + (a.tagline || "") + " " + (cat(a.category) || {}).name).toLowerCase().indexOf(dash.q.toLowerCase()) >= 0); });
    list.sort(function (x, y) { return sort === "name" ? (x.answers.appName || "").localeCompare(y.answers.appName || "") : sort === "created" ? y.createdAt - x.createdAt : y.updatedAt - x.updatedAt; });
    var built = all.filter(function (p) { return p.status === "built"; }).length, cats = all.map(function (p) { return p.answers.category; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }).length;
    root.innerHTML = '<section class="page">' +
      '<div class="hero"><div><p class="eyebrow">App Builder · Demo mode</p><h1>' + (all.length ? "My apps" : "Build your first app") + '</h1><p class="lead">' + (all.length ? "Every app you build is saved here. Reopen it, remix it, or start the next one from a template." : "Answer the following questions to have your application up and running in demo mode.") + '</p></div><div class="hero-actions"><a class="btn primary lg" href="#/new">' + icon("plus", 18) + ' New app</a><button class="btn ghost lg" id="import-btn">' + icon("upload", 18) + ' Import</button></div></div>' +
      (all.length ? '<div class="stat-row"><div class="stat"><b>' + all.length + '</b><span>Projects</span></div><div class="stat"><b>' + built + '</b><span>Apps built</span></div><div class="stat"><b>' + tpls.length + '</b><span>Templates</span></div><div class="stat"><b>' + cats + '/14</b><span>Categories used</span></div></div>' : "") +
      (all.length ? '<div class="section-head"><h2>Projects</h2><div class="toolbar"><label class="search">' + icon("search", 16) + '<input type="search" id="dq" placeholder="Search apps" value="' + esc(dash.q) + '" aria-label="Search apps"></label><select id="dcat" aria-label="Filter by category"><option value="all">All categories</option>' + D.CATEGORIES.map(function (c) { return '<option value="' + c.id + '"' + (dash.cat === c.id ? " selected" : "") + '>' + c.name + '</option>'; }).join("") + '</select><select id="dsort" aria-label="Sort"><option value="updated"' + (sort === "updated" ? " selected" : "") + '>Last edited</option><option value="created"' + (sort === "created" ? " selected" : "") + '>Newest</option><option value="name"' + (sort === "name" ? " selected" : "") + '>Name</option></select></div></div>' +
        '<div class="project-grid" id="pgrid">' + (list.length ? list.map(projectCard).join("") : '<p class="muted">No apps match that search.</p>') + '</div>' : "") +
      '<div class="section-head"><h2>' + (all.length ? "Start something new" : "What type of app do you want to build?") + '</h2><p class="muted">Pick a category to start the questions, or tap <b>Instant demo</b> to build a ready-made example in one click.</p></div>' +
      '<div class="cat-grid">' + D.CATEGORIES.map(function (c) { return '<div class="cat-tile" style="--c:' + c.color + '"><button class="cat-main" data-new="' + c.id + '"><span class="cat-ico">' + icon(c.icon, 22) + '</span><span><b>' + c.name + '</b><small>' + c.blurb + '</small></span></button><button class="cat-instant" data-instant="' + c.id + '" title="Build the example ' + c.name + ' app now">' + icon("zap", 14) + ' Instant demo</button></div>'; }).join("") + '</div>' +
      (tpls.length ? '<div class="section-head"><h2>Your templates</h2><a href="#/templates" class="link">Manage templates ' + icon("chevron-right", 14) + '</a></div><div class="tpl-row">' + tpls.slice(0, 6).map(function (t) { return '<button class="tpl-card" data-tpl="' + t.id + '">' + appIcon(t.answers, 36) + '<span><b>' + esc(t.name) + '</b><small>' + esc((cat(t.answers.category) || {}).name || "Any type") + ' · used ' + (t.uses || 0) + '×</small></span></button>'; }).join("") + '</div>' : "") +
      '<div class="card pricing-strip"><div><h3>Simple, transparent pricing</h3><p class="muted">' + esc(P.note) + '</p></div>' + priceBlock(true) + '</div>' +
      (all.length ? '<div class="backup"><span class="muted">' + icon("save", 16) + ' Projects are saved in this browser. Back them up to move to another device.</span><button class="btn ghost sm" id="backup-btn">' + icon("download", 16) + ' Export backup</button></div>' : "") +
      '</section>';
    bindDashboard();
  }
  function projectCard(p) {
    var a = p.answers, c = cat(a.category), left = S.trialLeft(p);
    return '<article class="project"><a class="project-main" href="#/' + (p.status === "built" ? "app" : "edit") + '/' + p.id + '">' + appIcon(a, 48) + '<div class="grow"><h3>' + esc(a.appName || "Untitled app") + '</h3><p class="muted">' + esc(a.tagline || (c ? c.blurb : "Draft")) + '</p><div class="meta"><span class="tag">' + esc(c ? c.name : "No type yet") + '</span>' + (p.status === "built" ? '<span class="tag ok">' + icon("check", 12) + ' v' + p.version + '</span><span class="tag">' + (left > 0 ? left + " trial days left" : "Trial ended") + '</span>' : '<span class="tag warn">Draft · step ' + ((p.step || 0) + 1) + '/9</span>') + '</div></div></a>' +
      '<div class="project-foot"><span class="tiny muted">Edited ' + ago(p.updatedAt) + '</span><div class="row gap-s">' + (p.status === "built" ? '<a class="icon-btn" href="run.html?id=' + p.id + '" target="_blank" rel="noopener" aria-label="Open ' + esc(a.appName) + ' full screen" title="Open full screen">' + icon("external-link", 16) + '</a>' : "") + '<a class="icon-btn" href="#/edit/' + p.id + '/1" aria-label="Edit answers" title="Edit answers">' + icon("pencil", 16) + '</a><button class="icon-btn" data-dup="' + p.id + '" aria-label="Duplicate" title="Duplicate">' + icon("copy", 16) + '</button><button class="icon-btn" data-del="' + p.id + '" aria-label="Delete" title="Delete">' + icon("trash-2", 16) + '</button></div></div></article>';
  }
  function bindDashboard() {
    var q = document.getElementById("dq"); if (q) q.addEventListener("input", function () { dash.q = q.value; var pos = q.selectionStart; viewDashboard(); var n = document.getElementById("dq"); n.focus(); n.setSelectionRange(pos, pos); });
    var dc = document.getElementById("dcat"); if (dc) dc.addEventListener("change", function () { dash.cat = dc.value; viewDashboard(); });
    var ds = document.getElementById("dsort"); if (ds) ds.addEventListener("change", function () { S.setSetting("sort", ds.value); viewDashboard(); });
    root.querySelectorAll("[data-new]").forEach(function (b) { b.onclick = function () { var p = S.create({ category: b.getAttribute("data-new"), color: cat(b.getAttribute("data-new")).color }, { step: 1 }); go("#/edit/" + p.id + "/1"); }; });
    root.querySelectorAll("[data-instant]").forEach(function (b) { b.onclick = function () { instant(b.getAttribute("data-instant")); }; });
    root.querySelectorAll("[data-tpl]").forEach(function (b) { b.onclick = function () { var a = S.useTemplate(b.getAttribute("data-tpl")); var p = S.create(a, { step: 1 }); toast("Started from template"); go("#/edit/" + p.id + "/1"); }; });
    root.querySelectorAll("[data-dup]").forEach(function (b) { b.onclick = function () { var p = S.duplicate(b.getAttribute("data-dup")); toast("Duplicated. Rename it and make it your own"); go("#/edit/" + p.id + "/1"); }; });
    root.querySelectorAll("[data-del]").forEach(function (b) { b.onclick = function () { var p = S.get(b.getAttribute("data-del")); confirmBox("Delete \u201c" + (p.answers.appName || "Untitled") + "\u201d and its demo data? This can't be undone. Export it first if you might need it.", "Delete app", function () { S.remove(p.id); toast("App deleted"); viewDashboard(); }); }; });
    var ib = document.getElementById("import-btn"); if (ib) ib.onclick = importFlow;
    var bb = document.getElementById("backup-btn"); if (bb) bb.onclick = function () { download("app-builder-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(S.exportAll(), null, 2), "application/json"); toast("Backup downloaded"); };
  }
  function instant(cid) {
    var c = cat(cid), ex = D.EXAMPLES[cid];
    var a = S.clone(ex); a.category = cid; a.logo = ex.emoji ? "Emoji icon" : "Generate a placeholder";
    a.languages = a.languages || "English"; a.region = a.region || "Canada";
    var p = S.create(a, { step: 8 }); S.build(p); toast(c.name + " demo built"); go("#/app/" + p.id + "?launched=1");
  }
  function importFlow() {
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/json,.json";
    inp.onchange = function () { var f = inp.files[0]; if (!f) return; f.text().then(function (t) { try { var r = S.importData(JSON.parse(t)); toast("Imported " + r.projects + " project" + (r.projects === 1 ? "" : "s") + (r.templates ? " and " + r.templates + " template" + (r.templates === 1 ? "" : "s") : "")); route(); } catch (e) { modal("Import failed", '<p class="muted">' + esc(e.message || "That file couldn't be read.") + '</p>'); } }); };
    inp.click();
  }

  /* ======================= WIZARD ======================= */
  var wz = { p: null, step: 0, previewTimer: null };
  function validity(a) {
    return [!!a.category, !!(a.appName.trim() && a.purpose.trim()), !!a.audience.trim(), a.features.length > 0, a.platforms.length > 0, /^#[0-9a-fA-F]{6}$/.test(a.color), true, !a.email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a.email), true];
  }
  var HINTS = ["Pick an app type to continue.", "App name and what it does are required.", "Tell us who it's for.", "Pick at least one feature.", "Pick at least one platform.", "Enter a valid hex colour like #0F9D8F.", "", "That email doesn't look right.", ""];
  function firstInvalid(a) { var v = validity(a); for (var i = 0; i < v.length; i++) if (!v[i]) return i; return 9; }
  function field(label, k, opts) {
    opts = opts || {}; var a = wz.p.answers, id = "f-" + k;
    var input = opts.area ? '<textarea id="' + id + '" data-k="' + k + '" rows="3" placeholder="' + esc(opts.ph || "") + '" maxlength="' + (opts.max || 600) + '">' + esc(a[k]) + '</textarea>'
      : '<input id="' + id + '" data-k="' + k + '" type="' + (opts.type || "text") + '" value="' + esc(a[k]) + '" placeholder="' + esc(opts.ph || "") + '" maxlength="' + (opts.max || 120) + '"' + (opts.auto ? ' autocomplete="' + opts.auto + '"' : "") + '>';
    return '<div class="field"><label for="' + id + '">' + esc(label) + (opts.req ? ' <span class="req" aria-hidden="true">*</span><span class="sr">(required)</span>' : "") + '</label>' + input + (opts.help ? '<small class="help">' + esc(opts.help) + '</small>' : "") + '</div>';
  }
  function select(label, k, options) { var a = wz.p.answers, id = "f-" + k; return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '" data-k="' + k + '"><option value="">Choose…</option>' + options.map(function (o) { return '<option' + (a[k] === o ? " selected" : "") + '>' + esc(o) + '</option>'; }).join("") + '</select></div>'; }
  function chips(k, items, multi, withIcons) {
    var a = wz.p.answers;
    return '<div class="chips" role="group">' + items.map(function (it) { var v = typeof it === "string" ? it : it.id, name = typeof it === "string" ? it : it.name, on = multi ? a[k].indexOf(v) >= 0 : a[k] === v; return '<button type="button" class="chip' + (on ? " on" : "") + '" data-' + (multi ? "multi" : "single") + '="' + k + '" data-v="' + esc(v) + '" aria-pressed="' + on + '">' + (withIcons && it.icon ? icon(it.icon, 16) : "") + (on ? '<span class="tick">' + icon("check", 14) + '</span>' : "") + esc(name) + '</button>'; }).join("") + '</div>';
  }
  function stepTitle(t, s) { return '<div class="step-title"><h2 id="step-h">' + esc(t) + '</h2>' + (s ? '<p class="muted">' + esc(s) + '</p>' : "") + '</div>'; }
  function stepBody(n) {
    var a = wz.p.answers;
    switch (n) {
      case 0:
        var tpls = S.templates();
        return stepTitle("What type of app do you want to build?", "Answer the following questions to have your application up and running in demo mode.") +
          '<div class="cat-pick" role="radiogroup" aria-labelledby="step-h">' + D.CATEGORIES.map(function (c) { var on = a.category === c.id; return '<button type="button" class="cat-opt' + (on ? " on" : "") + '" role="radio" aria-checked="' + on + '" data-single="category" data-v="' + c.id + '" style="--c:' + c.color + '"><span class="cat-ico">' + icon(c.icon, 20) + '</span><b>' + c.name + '</b><small>' + c.blurb + '</small>' + (on ? '<span class="cat-check">' + icon("check", 14) + '</span>' : "") + '</button>'; }).join("") + '</div>' +
          (a.category ? '<div class="assist"><span>' + icon("wand-sparkles", 16) + ' In a hurry? Fill every question with example answers for a ' + esc(cat(a.category).name) + ' app, then tweak.</span><button type="button" class="btn ghost sm" id="fill-ex">Fill example answers</button></div>' : "") +
          (tpls.length ? '<div class="field"><label for="tpl-pick">Or start from one of your templates</label><select id="tpl-pick"><option value="">Choose a template…</option>' + tpls.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + '</option>'; }).join("") + '</select></div>' : "") +
          '<h3 class="sub-h">Simple, transparent pricing</h3>' + priceBlock();
      case 1:
        return stepTitle("The basics", "Name your app and say what it does.") + field("App name", "appName", { req: true, ph: "e.g. PlantPal", max: 40 }) + field("Tagline", "tagline", { ph: "One short line that sells it", max: 70 }) + field("What does the app do?", "purpose", { req: true, area: true, ph: "Describe the purpose in a sentence or two" }) + field("What problem does it solve?", "problem", { area: true, ph: "The pain point your users have today" });
      case 2:
        return stepTitle("Your audience", "Who will use it, and where.") + field("Who is it for?", "audience", { req: true, ph: "e.g. busy parents, small shop owners" }) + '<div class="grid2">' + select("Age group", "ageGroup", D.SELECTS.ageGroup) + field("Languages", "languages", { ph: "e.g. English, French" }) + '</div>' + field("Launch region", "region", { ph: "e.g. Canada, worldwide" }) +
          (a.ageGroup === "Under 13" && a.category !== "kids" ? '<div class="note">' + icon("info", 16) + ' Apps for children need extra care (COPPA, app store family policies). It\'s noted in your build spec.</div>' : "") +
          (a.category === "casino" && (a.ageGroup === "Under 13" || a.ageGroup === "13 to 17") ? '<div class="note warn">' + icon("info", 16) + ' Casino-style apps must be for adults only. Please choose an adult age group.</div>' : "");
      case 3:
        return stepTitle("Core features", "Pick everything your demo should include. Each one becomes a working screen.") + chips("features", D.FEATURES, true, true) + '<p class="help">' + a.features.length + ' selected</p>';
      case 4:
        return stepTitle("Platforms", "Where should your app run? Pick one or more.") + '<div class="plat-pick">' + D.PLATFORMS.map(function (p) { var on = a.platforms.indexOf(p) >= 0, ic = { iOS: "smartphone", Android: "tablet", Web: "monitor" }[p]; return '<button type="button" class="plat' + (on ? " on" : "") + '" data-multi="platforms" data-v="' + p + '" aria-pressed="' + on + '">' + icon(ic, 26) + '<b>' + p + '</b><small>' + { iOS: "iPhone and iPad", Android: "Phones and tablets", Web: "Any browser, installable" }[p] + '</small></button>'; }).join("") + '</div><p class="help">Your demo runs in the browser on every platform. The build spec recommends the right stack for the ones you pick.</p>';
      case 5:
        return stepTitle("Branding", "Choose a brand colour and style for your app.") + '<div class="field"><span class="lbl">Brand colour</span><div class="swatches" role="radiogroup" aria-label="Brand colour">' + D.SWATCHES.map(function (s) { var on = a.color.toLowerCase() === s.hex.toLowerCase(); return '<button type="button" class="swatch' + (on ? " on" : "") + '" style="--s:' + s.hex + '" data-single="color" data-v="' + s.hex + '" role="radio" aria-checked="' + on + '" aria-label="' + s.name + '" title="' + s.name + '"></button>'; }).join("") + '<label class="swatch custom" title="Custom colour"><input type="color" id="color-picker" value="' + esc(G.validHex(a.color)) + '" aria-label="Pick a custom colour"></label></div></div>' +
          field("Or enter a custom hex colour", "color", { ph: "#0F9D8F", max: 7 }) + '<div class="grid2">' + select("Visual style", "style", D.STYLES) + select("Font", "font", D.FONTS) + '</div><div class="grid2">' + select("Logo", "logo", D.SELECTS.logo) + field("Icon emoji (optional)", "emoji", { ph: "e.g. 🌱", max: 4, help: "Used as your app icon and logo." }) + '</div>';
      case 6:
        return stepTitle("Backend and sign-in", "We'll recommend a setup if you're not sure.") + '<div class="grid2">' + select("Does it need a backend?", "backend", D.SELECTS.backend) + select("Database", "database", D.SELECTS.database) + '</div>' + select("Will it store personal user data?", "personalData", D.SELECTS.personalData) +
          '<div class="field"><span class="lbl">User accounts</span><div class="chips"><button type="button" class="chip' + (a.needsAuth ? " on" : "") + '" data-bool="needsAuth" data-v="1" aria-pressed="' + a.needsAuth + '">' + icon("lock", 16) + 'Users sign in</button><button type="button" class="chip' + (!a.needsAuth ? " on" : "") + '" data-bool="needsAuth" data-v="0" aria-pressed="' + !a.needsAuth + '">No accounts needed</button></div></div>' +
          (a.needsAuth ? '<div class="field"><span class="lbl">Sign-in methods</span>' + chips("auth", D.AUTH, true) + '<small class="help">The demo shows these as sign-in buttons. No real credentials are collected.</small></div>' : "");
      case 7:
        return stepTitle("Monetization and launch", "How your app earns and when it goes live.") + '<div class="grid2">' + select("Monetization model", "monetization", D.SELECTS.monetization) + field("Price for your users (if paid)", "price", { ph: "e.g. $4.99 per month" }) + '</div><div class="grid2">' + select("Sample data in demo mode", "sampleData", D.SELECTS.sampleData) + select("When do you want to launch?", "timeline", D.SELECTS.timeline) + '</div>' + field("Contact email for demo access", "email", { type: "email", ph: "you@example.com", auto: "email", help: "Optional. Stays in this browser; it's only added to your build spec." }) + field("Anything else we should know?", "notes", { area: true, max: 2000 });
      default:
        var c = cat(a.category) || {}, rows = summaryRows(a);
        return stepTitle(wz.p.status === "built" ? "Review and rebuild" : "Review and launch", (a.appName || "Your app") + ", a " + (c.name || "") + " app for " + (a.platforms.join(", ") || "any platform") + " with " + a.features.length + " core feature" + (a.features.length === 1 ? "" : "s") + ".") +
          '<div class="checkout"><div class="summary">' + rows.map(function (r) { return '<div class="sum-row"><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span><a href="#/edit/' + wz.p.id + '/' + r[2] + '" class="sum-edit" aria-label="Edit ' + esc(r[0]) + '">' + icon("pencil", 14) + '</a></div>'; }).join("") + '</div>' +
          '<div class="pay">' + priceBlock(true) + '<div class="totals"><div class="row between"><span>Due today</span><b>' + P.dueToday + '</b></div><div class="row between"><span>After 7 days</span><b>$9.99 CAD / month</b></div><div class="row between muted"><span>Free trial</span><span>' + (wz.p.trialStart ? S.trialLeft(wz.p) + " days left" : "Starts today") + '</span></div></div><p class="tiny muted">' + icon("lock", 14) + ' ' + esc(P.note) + '</p></div></div>';
    }
  }
  function summaryRows(a) {
    var c = cat(a.category);
    return [["App type", c ? c.name : "Not answered", 0], ["App name", a.appName || "Not answered", 1], ["Tagline", a.tagline || "Not answered", 1], ["Purpose", a.purpose || "Not answered", 1], ["Audience", (a.audience || "Not answered") + (a.ageGroup ? " (" + a.ageGroup + ")" : ""), 2], ["Region", a.region || "Not answered", 2],
      ["Features", a.features.map(G.featName).join(", ") || "None", 3], ["Platforms", a.platforms.join(", ") || "None", 4], ["Branding", G.validHex(a.color) + " · " + (a.style || "Minimal") + " · " + (a.font || "System"), 5],
      ["Backend", a.backend || "Not sure", 6], ["Sign-in", a.needsAuth ? (a.auth.join(", ") || "Yes") : "No accounts", 6], ["Monetization", (a.monetization || "Free") + (a.price ? " · " + a.price : ""), 7], ["Launch", a.timeline || "Not answered", 7], ["Plan", "7-day free trial, then $9.99 CAD/mo", 8]];
  }
  function viewWizard(id, step) {
    var p = S.get(id); if (!p) return notFound();
    wz.p = p; step = Math.max(0, Math.min(8, isNaN(step) ? (p.step || 0) : step));
    var fi = firstInvalid(p.answers); if (step > fi) step = fi;
    wz.step = step; p.step = step; S.save(p);
    var a = p.answers, pct = Math.round(step / 8 * 100);
    root.innerHTML = '<section class="page wizard-page"><div class="wz-top"><a href="#/" class="link">' + icon("arrow-left", 16) + ' My apps</a><span class="autosave muted tiny" id="autosave">' + icon("check", 14) + ' Saved</span></div>' +
      '<div class="progress" aria-label="Progress"><div class="progress-meta"><span>Step ' + (step + 1) + ' of 9 · <b>' + D.STEPS[step] + '</b></span><span>' + pct + '%</span></div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + Math.max(pct, 3) + '%"></i></div>' +
      '<ol class="steps">' + D.STEPS.map(function (s, i) { var reach = i <= fi, cls = i === step ? "cur" : i < step || (reach && validity(a)[i] && i < fi) ? "done" : ""; return '<li><a class="' + cls + (reach ? "" : " locked") + '" ' + (reach ? 'href="#/edit/' + p.id + '/' + i + '"' : 'aria-disabled="true"') + (i === step ? ' aria-current="step"' : "") + '><span class="n">' + (cls === "done" ? icon("check", 12) : i + 1) + '</span><span class="t">' + s + '</span></a></li>'; }).join("") + '</ol></div>' +
      '<div class="wz-grid' + (a.category && step > 0 ? " with-preview" : "") + '"><div class="card wz-card enter" id="wz-card"><form id="wz-form" novalidate>' + stepBody(step) + '</form>' +
      '<div class="wz-foot"><div>' + (step > 0 ? '<a class="btn ghost" href="#/edit/' + p.id + '/' + (step - 1) + '">' + icon("chevron-left", 16) + ' Back</a>' : "") + '</div><div class="row gap"><span class="hint" id="hint" aria-live="polite"></span>' +
      (step < 8 ? '<button class="btn primary" id="next">Continue ' + icon("chevron-right", 16) + '</button>' : '<button class="btn primary lg" id="launch">' + icon("rocket", 18) + ' ' + (p.status === "built" ? "Save and rebuild app" : P.cta) + '</button>') + '</div></div></div>' +
      (a.category && step > 0 ? '<aside class="wz-preview" aria-label="Live preview"><div class="row between"><span class="tiny muted">' + icon("eye", 14) + ' Live preview</span><span class="tiny muted">updates as you type</span></div><div class="mini-phone"><iframe id="mini" title="Live preview of your app" sandbox="allow-scripts allow-same-origin allow-forms allow-modals"></iframe></div></aside>' : "") + '</div></section>';
    bindWizard();
    requestAnimationFrame(function () { var c = document.getElementById("wz-card"); if (c) c.classList.remove("enter"); });
    var h = document.getElementById("step-h"); if (h && wz.focusStep) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    wz.focusStep = true;
    updateNav(); schedulePreview(0);
  }
  function persist() { S.save(wz.p); var s = document.getElementById("autosave"); if (s) { s.classList.remove("flash"); void s.offsetWidth; s.classList.add("flash"); } updateNav(); schedulePreview(); }
  function updateNav() {
    var v = validity(wz.p.answers)[wz.step], n = document.getElementById("next") || document.getElementById("launch"), h = document.getElementById("hint");
    if (n) n.disabled = !v; if (h) h.textContent = v ? "" : HINTS[wz.step];
  }
  function schedulePreview(delay) {
    var f = document.getElementById("mini"); if (!f) return;
    clearTimeout(wz.previewTimer);
    wz.previewTimer = setTimeout(function () { var tmp = S.clone(wz.p); tmp.id = "preview-" + wz.p.id; if (!tmp.answers.appName) tmp.answers.appName = "Your app"; G.html(tmp, "preview").then(function (h) { var fr = document.getElementById("mini"); if (fr) fr.srcdoc = h; }).catch(function () {}); }, delay == null ? 700 : delay);
  }
  function rerenderStep() { var f = document.getElementById("wz-form"); var y = window.scrollY; f.innerHTML = stepBody(wz.step); bindStep(); window.scrollTo(0, y); updateNav(); }
  function bindStep() {
    var a = wz.p.answers, form = document.getElementById("wz-form");
    form.querySelectorAll("[data-k]").forEach(function (el) {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
        var k = el.getAttribute("data-k"); a[k] = el.value;
        if (k === "color") { var cp = document.getElementById("color-picker"); if (cp && /^#[0-9a-fA-F]{6}$/.test(el.value)) cp.value = el.value; form.querySelectorAll(".swatch[data-v]").forEach(function (s) { s.classList.toggle("on", s.getAttribute("data-v").toLowerCase() === el.value.toLowerCase()); }); }
        if (k === "emoji" && el.value && a.logo !== "Emoji icon") a.logo = "Emoji icon";
        persist();
        if (k === "ageGroup") rerenderStep();
      });
    });
    form.querySelectorAll("[data-single]").forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-single"), v = b.getAttribute("data-v"); a[k] = v; if (k === "category" && (!a.color || a.color === D.EMPTY.color || D.CATEGORIES.some(function (c) { return c.color === a.color; }))) a.color = cat(v).color; persist(); rerenderStep(); var again = form.querySelector('[data-single="' + k + '"][data-v="' + v + '"]'); if (again) again.focus(); if (k === "category" && !document.querySelector(".wz-preview")) { /* preview appears from step 1 */ } }); });
    form.querySelectorAll("[data-multi]").forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-multi"), v = b.getAttribute("data-v"), i = a[k].indexOf(v); if (i >= 0) a[k].splice(i, 1); else a[k].push(v); persist(); rerenderStep(); var again = form.querySelector('[data-multi="' + k + '"][data-v="' + v + '"]'); if (again) again.focus(); }); });
    form.querySelectorAll("[data-bool]").forEach(function (b) { b.addEventListener("click", function () { a[b.getAttribute("data-bool")] = b.getAttribute("data-v") === "1"; if (a.needsAuth && !a.auth.length) a.auth = ["Email and password"]; persist(); rerenderStep(); }); });
    var cp = document.getElementById("color-picker"); if (cp) cp.addEventListener("input", function () { a.color = cp.value.toUpperCase(); var t = document.getElementById("f-color"); if (t) t.value = a.color; form.querySelectorAll(".swatch[data-v]").forEach(function (s) { s.classList.remove("on"); }); persist(); });
    var fx = document.getElementById("fill-ex"); if (fx) fx.addEventListener("click", function () { var ex = D.EXAMPLES[a.category]; Object.keys(ex).forEach(function (k) { var empty = Array.isArray(a[k]) ? !a[k].length : !a[k] || a[k] === D.EMPTY[k]; if (empty) a[k] = S.clone(ex[k]); }); if (ex.emoji) a.logo = "Emoji icon"; if (!a.languages) a.languages = "English"; if (!a.region) a.region = "Canada"; persist(); toast("Example answers filled in. Review them as you go"); go("#/edit/" + wz.p.id + "/8"); });
    var tp = document.getElementById("tpl-pick"); if (tp) tp.addEventListener("change", function () { if (!tp.value) return; var t = S.useTemplate(tp.value); wz.p.answers = S.normalize(t); persist(); toast("Template applied"); go("#/edit/" + wz.p.id + "/1"); });
    form.addEventListener("submit", function (e) { e.preventDefault(); var n = document.getElementById("next"); if (n && !n.disabled) n.click(); });
  }
  function bindWizard() {
    bindStep();
    var n = document.getElementById("next"); if (n) n.addEventListener("click", function () { if (n.disabled) return; leave(function () { go("#/edit/" + wz.p.id + "/" + (wz.step + 1)); }); });
    var l = document.getElementById("launch"); if (l) l.addEventListener("click", function () {
      if (l.disabled) return; l.disabled = true; l.innerHTML = '<span class="spinner"></span> Building your app…';
      var first = wz.p.status !== "built"; S.build(wz.p);
      setTimeout(function () { go("#/app/" + wz.p.id + "?launched=" + (first ? 1 : 2)); }, 650);
    });
  }
  function leave(fn) { var c = document.getElementById("wz-card"); if (!c) return fn(); c.classList.add("leave"); setTimeout(fn, 160); }

  /* ======================= PROJECT VIEW ======================= */
  var DEVICES = { phone: { w: 390, h: 800, label: "Phone", icon: "smartphone" }, tablet: { w: 820, h: 1100, label: "Tablet", icon: "tablet" }, desktop: { w: 1280, h: 800, label: "Desktop", icon: "monitor" } };
  function viewApp(id, params) {
    var p = S.get(id); if (!p) return notFound();
    if (p.status !== "built") return go("#/edit/" + id + "/" + (p.step || 0));
    var a = p.answers, c = cat(a.category), dev = S.settings().device || "phone", left = S.trialLeft(p), launched = params.launched;
    root.innerHTML = '<section class="page app-page">' +
      (launched ? '<div class="launch-banner" role="status">' + icon("rocket", 20) + '<div><b>' + esc(a.appName) + (launched === "2" ? " was rebuilt" : " is up and running in demo mode") + '</b><span>' + (launched === "2" ? "Version " + p.version + " is live in the preview below." : "Your 7-day free build trial has started. Nothing was charged.") + '</span></div></div>' : "") +
      '<div class="av-head"><a href="#/" class="icon-btn" aria-label="Back to My apps">' + icon("arrow-left", 20) + '</a>' + appIcon(a, 52) + '<div class="grow"><h1>' + esc(a.appName) + '</h1><p class="muted">' + esc(a.tagline || a.purpose) + '</p><div class="meta"><span class="tag">' + esc(c.name) + '</span><span class="tag ok">' + icon("check", 12) + ' Live in demo mode · v' + p.version + '</span><span class="tag">' + (left > 0 ? left + " of 7 trial days left" : "Trial ended · $9.99 CAD/mo") + '</span></div></div>' +
      '<div class="av-actions"><a class="btn primary" href="run.html?id=' + p.id + '" target="_blank" rel="noopener">' + icon("external-link", 16) + ' Open full screen</a><a class="btn ghost" href="#/edit/' + p.id + '/1">' + icon("pencil", 16) + ' Edit answers</a></div></div>' +
      '<div class="av-grid"><section class="stage card"><div class="stage-bar"><div class="seg" role="group" aria-label="Device">' + Object.keys(DEVICES).map(function (k) { return '<button class="' + (k === dev ? "on" : "") + '" data-dev="' + k + '" aria-pressed="' + (k === dev) + '">' + icon(DEVICES[k].icon, 16) + '<span>' + DEVICES[k].label + '</span></button>'; }).join("") + '</div><div class="row gap-s"><button class="icon-btn" id="reload" aria-label="Reload preview" title="Reload preview">' + icon("refresh-cw", 16) + '</button></div></div>' +
      '<div class="device-area" id="darea"><div class="device ' + dev + '" id="device"><iframe id="frame" title="' + esc(a.appName) + ' preview" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads"></iframe></div></div><p class="tiny muted center">This is the real generated app: tap around, add data, it all saves. Data is shared with the full-screen version.</p></section>' +
      '<aside class="panel">' +
        '<div class="card"><h3>' + icon("download", 18) + ' Export</h3><div class="btn-list">' +
          '<button class="btn ghost" data-ex="html">' + icon("file-code", 16) + '<span><b>Standalone web app</b><small>One .html file that runs anywhere</small></span></button>' +
          '<button class="btn ghost" data-ex="zip">' + icon("package", 16) + '<span><b>PWA package (.zip)</b><small>Manifest, icons, offline service worker</small></span></button>' +
          '<button class="btn ghost" data-ex="spec">' + icon("file-text", 16) + '<span><b>Build spec (.md)</b><small>For a developer or AI coding agent</small></span></button>' +
          '<button class="btn ghost" data-ex="json">' + icon("save", 16) + '<span><b>Project file (.json)</b><small>Re-import to keep editing</small></span></button></div>' +
          '<div class="row gap wrap"><button class="btn ghost sm" id="view-spec">' + icon("eye", 14) + ' Preview spec</button><button class="btn ghost sm" id="copy-prompt">' + icon("copy", 14) + ' Copy AI prompt</button></div></div>' +
        '<div class="card"><h3>' + icon("layers", 18) + ' Reuse</h3><p class="muted tiny">Build the next one faster.</p><div class="row gap wrap"><button class="btn ghost sm" id="dup">' + icon("copy", 14) + ' Duplicate app</button><button class="btn ghost sm" id="save-tpl">' + icon("bookmark", 14) + ' Save as template</button></div></div>' +
        '<div class="card"><h3>' + icon("refresh-cw", 18) + ' Build</h3><p class="muted tiny">Version ' + p.version + ' · built ' + ago(p.builtAt) + '</p><div class="row gap wrap"><button class="btn ghost sm" id="rebuild">' + icon("refresh-cw", 14) + ' Regenerate</button><button class="btn ghost sm" id="reset-data">' + icon("rotate-ccw", 14) + ' Reset demo data</button></div>' +
          ((p.history || []).length > 1 ? '<details class="hist"><summary class="tiny">Build history (' + p.history.length + ')</summary><ul>' + p.history.slice().reverse().map(function (h) { return '<li class="tiny"><b>v' + h.v + '</b> · ' + esc(h.name || "") + ' · ' + esc((cat(h.category) || {}).name || "") + ' · ' + h.features + ' features · ' + ago(h.at) + '</li>'; }).join("") + '</ul></details>' : "") + '</div>' +
        '<div class="card"><h3>' + icon("list-todo", 18) + ' Answers</h3><div class="summary small">' + summaryRows(a).slice(0, 13).map(function (r) { return '<div class="sum-row"><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span><a href="#/edit/' + p.id + '/' + r[2] + '" class="sum-edit" aria-label="Edit ' + esc(r[0]) + '">' + icon("pencil", 14) + '</a></div>'; }).join("") + '</div></div>' +
        '<div class="card plan"><h3>' + icon("sparkles", 18) + ' Plan</h3>' + priceBlock(true) + '<p class="tiny muted">' + esc(P.note) + '</p></div>' +
        '<button class="btn ghost danger-text block" id="del">' + icon("trash-2", 16) + ' Delete this app</button>' +
      '</aside></div></section>';
    loadFrame(p); fitDevice();
    root.querySelectorAll("[data-dev]").forEach(function (b) { b.onclick = function () { S.setSetting("device", b.getAttribute("data-dev")); root.querySelectorAll("[data-dev]").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); document.getElementById("device").className = "device " + b.getAttribute("data-dev"); fitDevice(); }; });
    document.getElementById("reload").onclick = function () { loadFrame(p); };
    root.querySelectorAll("[data-ex]").forEach(function (b) { b.onclick = function () { exportAs(p, b.getAttribute("data-ex"), b); }; });
    document.getElementById("view-spec").onclick = function () { modal("Build spec: " + a.appName, '<div class="md">' + md(G.spec(p)) + '</div><div class="row gap end"><button class="btn ghost" id="sp-copy">' + icon("copy", 16) + ' Copy markdown</button><button class="btn primary" id="sp-dl">' + icon("download", 16) + ' Download .md</button></div>', function (b) { b.querySelector("#sp-copy").onclick = function () { copy(G.spec(p), "Spec copied"); }; b.querySelector("#sp-dl").onclick = function () { exportAs(p, "spec"); }; }, true); };
    document.getElementById("copy-prompt").onclick = function () { var s = G.spec(p), m = s.match(/```text\n([\s\S]*?)```/); copy(m ? m[1].trim() : s, "AI prompt copied"); };
    document.getElementById("dup").onclick = function () { var n = S.duplicate(p.id); toast("Duplicated. Rename it and make it your own"); go("#/edit/" + n.id + "/1"); };
    document.getElementById("save-tpl").onclick = function () { saveTemplateFlow(p.answers, (cat(a.category).name) + " starter (" + a.appName + ")"); };
    document.getElementById("rebuild").onclick = function () { S.build(p); toast("Rebuilt as v" + p.version); go("#/app/" + p.id + "?launched=2"); };
    document.getElementById("reset-data").onclick = function () { confirmBox("Reset this app's demo data back to fresh sample data?", "Reset data", function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("app:" + p.id + ":") === 0) localStorage.removeItem(k); }); } catch (e) {} loadFrame(p); toast("Demo data reset"); }); };
    document.getElementById("del").onclick = function () { confirmBox("Delete \u201c" + a.appName + "\u201d and its demo data? Export it first if you might need it.", "Delete app", function () { S.remove(p.id); toast("App deleted"); go("#/"); }); };
    if (launched) setTimeout(function () { try { history.replaceState(null, "", "#/app/" + p.id); } catch (e) {} }, 100);
  }
  function loadFrame(p) { G.html(p, "preview").then(function (h) { var f = document.getElementById("frame"); if (f) f.srcdoc = h; }).catch(function (e) { var d = document.getElementById("darea"); if (d) d.innerHTML = '<p class="muted center">Couldn\'t generate the preview: ' + esc(e.message) + '</p>'; }); }
  function fitDevice() {
    var area = document.getElementById("darea"), dv = document.getElementById("device"); if (!area || !dv) return;
    var k = dv.classList.contains("tablet") ? "tablet" : dv.classList.contains("desktop") ? "desktop" : "phone", d = DEVICES[k];
    var aw = area.clientWidth - 8, ah = Math.max(520, Math.min(window.innerHeight - 180, 900));
    var pad = k === "desktop" ? 0 : 24, s = Math.min(1, aw / (d.w + pad), ah / (d.h + pad));
    dv.style.width = d.w + "px"; dv.style.height = d.h + "px"; dv.style.transform = "scale(" + s + ")";
    area.style.height = Math.ceil((d.h + pad) * s + 10) + "px";
  }
  window.addEventListener("resize", function () { fitDevice(); });
  function exportAs(p, kind, btn) {
    var name = G.slug(p.answers.appName);
    if (kind === "html") G.html(p, "export").then(function (h) { download(name + ".html", h, "text/html"); toast("Standalone app downloaded"); });
    if (kind === "spec") { download(name + "-build-spec.md", G.spec(p), "text/markdown"); toast("Build spec downloaded"); }
    if (kind === "json") { download(name + ".app-builder.json", JSON.stringify(S.exportOne(p), null, 2), "application/json"); toast("Project file downloaded"); }
    if (kind === "zip") { if (btn) btn.disabled = true; G.pwaZip(p).then(function (z) { download(name + "-pwa.zip", z, "application/zip"); toast("PWA package downloaded"); if (btn) btn.disabled = false; }); }
  }
  function saveTemplateFlow(answers, suggested) {
    modal("Save as template", '<form id="tpl-form" class="stack"><p class="muted">Templates keep every answer so your next app starts 90% done. You can still change anything.</p><div class="field"><label for="tpl-name">Template name</label><input id="tpl-name" required maxlength="60" value="' + esc(suggested) + '"></div><label class="check-row"><input type="checkbox" id="tpl-keep" checked> Keep the app name and tagline</label><div class="row gap end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">' + icon("bookmark", 16) + ' Save template</button></div></form>', function (b) {
      b.querySelector("#tpl-form").onsubmit = function (e) { e.preventDefault(); var ans = S.clone(answers); if (!b.querySelector("#tpl-keep").checked) { ans.appName = ""; ans.tagline = ""; } S.saveTemplate(b.querySelector("#tpl-name").value.trim() || suggested, ans); closeModal(); toast("Template saved. Find it under New app"); };
    });
  }

  /* ======================= TEMPLATES ======================= */
  function viewTemplates() {
    var t = S.templates();
    root.innerHTML = '<section class="page"><div class="hero"><div><p class="eyebrow"><a href="#/" class="link">' + icon("arrow-left", 14) + ' My apps</a></p><h1>Templates</h1><p class="lead">Saved answer sets you can start new apps from. Save one from any app\'s page.</p></div></div>' +
      (t.length ? '<div class="project-grid">' + t.map(function (x) { var c = cat(x.answers.category); return '<article class="project"><div class="project-main">' + appIcon(x.answers, 44) + '<div class="grow"><h3>' + esc(x.name) + '</h3><p class="muted">' + esc(c ? c.name : "Any type") + ' · ' + x.answers.features.length + ' features · used ' + (x.uses || 0) + '×</p><p class="tiny muted">Saved ' + ago(x.createdAt) + '</p></div></div><div class="project-foot"><button class="btn primary sm" data-use="' + x.id + '">' + icon("plus", 14) + ' New app from this</button><div class="row gap-s"><button class="icon-btn" data-ren="' + x.id + '" aria-label="Rename">' + icon("pencil", 16) + '</button><button class="icon-btn" data-rm="' + x.id + '" aria-label="Delete">' + icon("trash-2", 16) + '</button></div></div></article>'; }).join("") + '</div>'
        : '<div class="card empty-card">' + icon("bookmark", 34) + '<h3>No templates yet</h3><p class="muted">Open any built app and choose <b>Save as template</b>. Next time, start from it and skip most of the questions.</p><a class="btn primary" href="#/">Go to My apps</a></div>') + '</section>';
    root.querySelectorAll("[data-use]").forEach(function (b) { b.onclick = function () { var p = S.create(S.useTemplate(b.getAttribute("data-use")), { step: 1 }); go("#/edit/" + p.id + "/1"); }; });
    root.querySelectorAll("[data-rm]").forEach(function (b) { b.onclick = function () { confirmBox("Delete this template? Apps made from it are not affected.", "Delete", function () { S.removeTemplate(b.getAttribute("data-rm")); viewTemplates(); }); }; });
    root.querySelectorAll("[data-ren]").forEach(function (b) { b.onclick = function () { var x = S.templates().filter(function (y) { return y.id === b.getAttribute("data-ren"); })[0]; modal("Rename template", '<form id="rn" class="stack"><input id="rn-v" value="' + esc(x.name) + '" required maxlength="60" aria-label="Template name"><div class="row gap end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">Save</button></div></form>', function (m) { m.querySelector("#rn").onsubmit = function (e) { e.preventDefault(); S.renameTemplate(x.id, m.querySelector("#rn-v").value.trim()); closeModal(); viewTemplates(); }; }); }; });
  }

  function notFound() { root.innerHTML = '<section class="page"><div class="card empty-card">' + icon("info", 34) + '<h3>That app isn\'t here</h3><p class="muted">It may have been deleted, or it was made in a different browser. Projects are saved per browser; use Export backup and Import to move them.</p><a class="btn primary" href="#/">Back to My apps</a></div></section>'; }

  /* ---------------- tiny markdown renderer for the spec preview ---------------- */
  function md(src) {
    var out = [], lines = src.split("\n"), i = 0, inl = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>"); };
    while (i < lines.length) {
      var l = lines[i];
      if (/^```/.test(l)) { var buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); out.push("<pre>" + esc(buf.join("\n")) + "</pre>"); i++; continue; }
      if (/^\|/.test(l)) { var rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]); out.push("<table>" + rows.filter(function (r) { return !/^\|[-| ]+\|$/.test(r); }).map(function (r, j) { var cells = r.replace(/^\||\|$/g, "").split("|"); return "<tr>" + cells.map(function (c) { return (j ? "<td>" : "<th>") + inl(c.trim()) + (j ? "</td>" : "</th>"); }).join("") + "</tr>"; }).join("") + "</table>"); continue; }
      if (/^- /.test(l)) { var it = []; while (i < lines.length && /^- /.test(lines[i])) it.push("<li>" + inl(lines[i++].slice(2)) + "</li>"); out.push("<ul>" + it.join("") + "</ul>"); continue; }
      if (/^\d+\. /.test(l)) { var ol = []; while (i < lines.length && /^\d+\. /.test(lines[i])) ol.push("<li>" + inl(lines[i++].replace(/^\d+\. /, "")) + "</li>"); out.push("<ol>" + ol.join("") + "</ol>"); continue; }
      var h = l.match(/^(#{1,3}) (.*)/); if (h) { out.push("<h" + (h[1].length + 1) + ">" + inl(h[2]) + "</h" + (h[1].length + 1) + ">"); i++; continue; }
      if (/^> /.test(l)) { out.push("<blockquote>" + inl(l.slice(2)) + "</blockquote>"); i++; continue; }
      if (l.trim()) out.push("<p>" + inl(l) + "</p>"); i++;
    }
    return out.join("");
  }

  /* ---------------- router ---------------- */
  function route() {
    closeModal(); clearTimeout(wz.previewTimer);
    var h = location.hash.replace(/^#/, "") || "/", qi = h.indexOf("?"), params = {};
    if (qi >= 0) { h.slice(qi + 1).split("&").forEach(function (kv) { var x = kv.split("="); params[x[0]] = decodeURIComponent(x[1] || ""); }); h = h.slice(0, qi); }
    var parts = h.split("/").filter(Boolean);
    document.querySelectorAll(".nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-r") === (parts[0] || "home")); });
    var same = wz.p && parts[0] === "edit" && parts[1] === wz.p.id;
    if (!same) wz.focusStep = false;
    if (!parts.length) viewDashboard();
    else if (parts[0] === "new") { var p = S.create({}, { step: 0 }); try { history.replaceState(null, "", "#/edit/" + p.id + "/0"); } catch (e) {} wz.focusStep = false; viewWizard(p.id, 0); }
    else if (parts[0] === "edit") viewWizard(parts[1], parseInt(parts[2], 10));
    else if (parts[0] === "app") viewApp(parts[1], params);
    else if (parts[0] === "templates") viewTemplates();
    else notFound();
    if (!same) window.scrollTo(0, 0);
    var main = document.getElementById("root"); if (!same && main) main.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
  applyTheme();
  G.loadRuntime().catch(function () {});
  route();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") navigator.serviceWorker.register("sw.js").catch(function () {});
  window.AB_APP = { route: route, md: md };
})();
