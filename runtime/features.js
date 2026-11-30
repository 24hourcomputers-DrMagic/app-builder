/* ===== Generated-app runtime: feature screens ===== */
(function () {
  "use strict";
  var A = window.A, cfg = A.cfg, esc = A.esc;
  A.renderScreenOnly = function () { A.render(); };

  /* Resize an image file into a compact JPEG data URL so it fits in localStorage */
  A.readImage = function (file, max, cb) {
    if (!file) return; if (!/^image\//.test(file.type)) return A.toast("Please choose an image file");
    var r = new FileReader(); r.onload = function () { var img = new Image(); img.onload = function () { var s = Math.min(1, max / Math.max(img.width, img.height)); var c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", 0.78)); }; img.onerror = function () { A.toast("Couldn't read that image"); }; img.src = r.result; }; r.readAsDataURL(file);
  };
  A.acts.shareText = function (el) {
    var text = el.getAttribute("data-text") || cfg.name, url = /^https?:/.test(location.href) ? location.href.split("#")[0] : "";
    A.track("share");
    if (navigator.share) { navigator.share({ title: cfg.name, text: text, url: url || undefined }).catch(function () {}); return; }
    var full = text + (url ? " " + url : "");
    if (navigator.clipboard) navigator.clipboard.writeText(full).then(function () { A.toast("Copied to clipboard"); }, function () { A.toast(full); }); else A.toast(full);
  };

  var CHAT_REPLIES = {
    games: ["GG! Want a tip? Turn early, the snake speeds up every 5 points.", "Daily challenge: beat 25 points today 🏆", "New levels are coming soon!"],
    casino: ["Remember, all credits are play money with no cash value.", "Your free daily bonus refills every day.", "Good luck on the reels! 🍀"],
    food: ["Your order is usually ready in 15 minutes.", "Today's special is the Harvest Bowl 🥗", "We can do gluten-free buns on request."],
    shopping: ["Free shipping on orders over $75!", "That item ships in 2 business days.", "Returns are free within 30 days."],
    fitness: ["Rest 90 seconds between heavy sets.", "Try adding 2.5 kg next week 💪", "Hydrate! Aim for 3 litres today."],
    health: ["Small steps count. Proud of you 🌱", "Try a 2-minute breathing break.", "Consistency beats intensity."],
    def: ["Thanks for reaching out! A team member will follow up shortly.", "Great question. Here's a tip: check the Search screen.", "Got it 👍", "Happy to help with anything else!"]
  };
  var MAP_PLACES = {
    food: ["Harbour Bites (Main St)", "Harbour Bites (Waterfront)", "Pickup lockers, Central Station"], travel: ["Old Town viewpoint", "Central Station", "Harbour ferry terminal", "Night market"],
    social: ["Community garden", "Maple Street Café", "Riverside Park", "Library"], fitness: ["Downtown Gym", "Seawall running loop", "Outdoor fitness park"],
    shopping: ["Flagship store", "Pop-up market", "Pickup point"], health: ["Riverside walking trail", "Yoga studio", "Farmers market"], def: ["Downtown", "Riverside Park", "Central Station", "Harbour"]
  };
  function vertical(map) { return map[cfg.category] || map.def; }

  A.FEATURE_SCREENS = [
    { feature: "profiles", id: "profile", label: "Profile", icon: "user", render: function (el) {
      var p = A.store.get("profile", { name: (A.state.user && A.state.user.name) || "", bio: "", emoji: "", photo: "" });
      el.innerHTML = '<div class="card center profile-card"><div class="avatar xl">' + A.avatar() + '</div><h3>' + esc(p.name || "Your name") + '</h3><p class="muted">' + esc(p.bio || "Add a short bio") + '</p>' + (A.state.premium ? '<span class="pill">' + A.icon("sparkles", 12) + ' Premium</span>' : "") + '</div>' +
        '<div class="stats3">' + A.cat.stats().map(function (s) { return '<div class="stat"><b>' + esc(s[1]) + '</b><span>' + esc(s[0]) + '</span></div>'; }).join("") + '</div>' +
        '<form data-form="profile" class="card stack"><h4>Edit profile</h4><label class="field"><span>Display name</span><input name="name" maxlength="40" value="' + esc(p.name) + '"></label><label class="field"><span>Bio</span><input name="bio" maxlength="120" value="' + esc(p.bio) + '"></label><label class="field"><span>Avatar emoji</span><input name="emoji" maxlength="4" value="' + esc(p.emoji) + '" placeholder="😀"></label>' + (A.has("media") ? '<label class="btn ghost">' + A.icon("camera", 16) + ' Upload photo<input type="file" accept="image/*" hidden data-change="pfPhoto"></label>' : "") + '<button class="btn primary block">Save profile</button></form>' +
        (cfg.needsAuth ? '<button class="btn ghost block" data-act="signOut">' + A.icon("log-out", 16) + ' Sign out</button>' : "");
    } },
    { feature: "notifications", id: "notifications", label: "Notifications", short: "Alerts", icon: "bell", render: function (el) {
      var n = A.state.notes, perm = "Notification" in window ? Notification.permission : "unsupported";
      el.innerHTML = '<div class="card row between wrap gap"><div><b>Push notifications</b><div class="tiny muted">' + ({ granted: "Enabled on this device", denied: "Blocked in browser settings", "default": "Not enabled yet", unsupported: "Not supported in this browser" })[perm] + '</div></div><div class="row gap">' + (perm === "default" ? '<button class="btn primary sm" data-act="nfEnable">Enable</button>' : "") + '<button class="btn ghost sm" data-act="nfTest">Send test</button></div></div>' +
        (n.length ? '<div class="row between"><span class="muted tiny">' + n.length + ' notifications</span><button class="btn ghost sm" data-act="nfRead">Mark all read</button></div><ul class="list">' + n.map(function (x) { return '<li class="item' + (x.read ? "" : " unread") + '"><span class="ico">' + A.icon("bell", 16) + '</span><div class="grow"><b>' + esc(x.title) + '</b><div class="tiny muted">' + esc(x.body) + '</div></div><span class="tiny muted">' + A.ago(x.ts) + '</span></li>'; }).join("") + '</ul>' : A.empty("bell", "You're all caught up", "New activity will show up here."));
      setTimeout(function () { var ch = false; A.state.notes.forEach(function (x) { if (!x.read) { x.read = true; ch = true; } }); if (ch) { A.saveState(); A.renderChrome(); } }, 1500);
    } },
    { feature: "chat", id: "chat", label: "Messages", short: "Chat", icon: "message-circle", render: function (el) {
      var msgs = A.store.get("chat", null);
      if (!msgs) { msgs = [{ me: false, t: "Hi! 👋 Welcome to " + cfg.name + ". How can we help?", ts: Date.now() - 60000 }]; A.store.set("chat", msgs); }
      el.innerHTML = '<div class="card chat"><div class="chat-head"><span class="avatar sm">' + A.logo() + '</span><div><b>' + esc(cfg.name) + ' Support</b><div class="tiny muted"><i class="online"></i> Online · demo replies</div></div></div><div class="msgs" id="msgs" aria-live="polite">' + msgs.map(function (m) { return '<div class="msg' + (m.me ? " me" : "") + '">' + esc(m.t) + '<span>' + new Date(m.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + '</span></div>'; }).join("") + '</div><form data-form="chat" class="row gap"><input name="t" required placeholder="Type a message…" aria-label="Message" class="grow" autocomplete="off"><button class="btn primary" aria-label="Send">' + A.icon("send", 16) + '</button></form></div>';
      var m = document.getElementById("msgs"); m.scrollTop = m.scrollHeight;
    } },
    { feature: "payments", id: "wallet", label: "Payments", icon: "credit-card", render: function (el) {
      var pay = A.store.get("payments", []);
      el.innerHTML = '<div class="card paycard"><div class="row between"><b>' + esc(cfg.name) + ' Pay</b><span class="pill">TEST MODE</span></div><div class="huge">•••• 4242</div><div class="row between tiny"><span>Demo card</span><span>No real money</span></div></div>' +
        '<div class="testmode">' + A.icon("lock", 16) + ' This demo never asks for card details. Connect Stripe or another processor when you go live.</div>' +
        (cfg.monetization && cfg.monetization !== "Free" ? '<div class="card"><h4>Your plan: ' + esc(cfg.monetization) + '</h4><p class="muted">' + esc(cfg.price || "Pricing set when you launch") + '</p>' + (["Subscription", "Freemium"].indexOf(cfg.monetization) >= 0 ? '<button class="btn primary" data-act="go" data-to="premium">' + (A.state.premium ? "Manage premium" : "Upgrade (demo)") + '</button>' : "") + '</div>' : "") +
        '<h4>Payment history</h4>' + (pay.length ? '<ul class="list">' + pay.map(function (p) { return '<li class="item"><span class="ico">' + A.icon("credit-card", 16) + '</span><div class="grow"><b>' + esc(p.desc) + '</b><div class="tiny muted">' + A.ago(p.ts) + ' · test</div></div><b>' + A.money(p.amount) + '</b></li>'; }).join("") + '</ul>' : '<p class="muted">No payments yet.</p>') +
        '<button class="btn ghost" data-act="payTest">Make a $1.00 test payment</button>';
    } },
    { feature: "search", id: "search", label: "Search", icon: "search", render: function (el) {
      el.innerHTML = '<input type="search" placeholder="Search ' + esc(cfg.name) + '…" data-input="search" aria-label="Search" class="big-input" id="q" value="' + esc(A.state.q || "") + '"><div id="results"></div>';
      runSearch(A.state.q || ""); setTimeout(function () { var q = document.getElementById("q"); if (q) q.focus(); }, 30);
    } },
    { feature: "maps", id: "map", label: "Map", icon: "map-pin", render: function (el) {
      var places = vertical(MAP_PLACES), loc = A.store.get("loc", null);
      var pins = places.map(function (p, i) { return { p: p, x: 18 + (i * 37) % 68, y: 22 + (i * 23) % 56 }; });
      el.innerHTML = '<div class="map" role="img" aria-label="Map of nearby places"><svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMid slice"><rect width="100" height="70" class="m-land"/><path d="M0 52 C 20 46, 35 60, 55 54 S 85 40, 100 46 L100 70 L0 70Z" class="m-water"/><path d="M0 20 L100 28 M30 0 L38 70 M70 0 L62 70 M0 40 L100 36" class="m-road"/><circle cx="20" cy="15" r="7" class="m-park"/></svg>' + pins.map(function (p, i) { return '<button class="pin" style="left:' + p.x + '%;top:' + p.y + '%" data-act="mapPin" data-i="' + i + '" aria-label="' + esc(p.p) + '">' + A.icon("map-pin", 22) + '</button>'; }).join("") + (loc ? '<span class="me-dot" style="left:50%;top:48%" title="You"></span>' : "") + '</div>' +
        '<div class="row between wrap gap"><span class="muted tiny">' + (loc ? "Your location: " + loc.lat.toFixed(4) + ", " + loc.lng.toFixed(4) : "Location not shared") + '</span><button class="btn ghost sm" data-act="mapLocate">' + A.icon("navigation", 14) + ' Use my location</button></div>' +
        '<ul class="list">' + places.map(function (p, i) { return '<li class="item" data-act="mapPin" data-i="' + i + '"><span class="ico">' + A.icon("map-pin", 16) + '</span><div class="grow"><b>' + esc(p) + '</b><div class="tiny muted">' + (0.3 + i * 0.6).toFixed(1) + ' km away</div></div>' + A.icon("chevron-right", 16) + '</li>'; }).join("") + '</ul>';
    } },
    { feature: "media", id: "gallery", label: "Gallery", icon: "camera", render: function (el) {
      var g = A.store.get("gallery", []);
      el.innerHTML = '<label class="dropzone">' + A.icon("upload", 26) + '<b>Upload photos or videos</b><span class="tiny muted">Photos are resized and saved on this device. Videos play for this session.</span><input type="file" accept="image/*,video/*" multiple hidden data-change="galUp"></label><div class="gallery" id="gal">' + g.map(function (x, i) { return '<figure><img src="' + x.src + '" alt="' + esc(x.name) + '"><button class="icon-btn sm" data-act="galDel" data-i="' + i + '" aria-label="Delete photo">' + A.icon("trash-2", 14) + '</button></figure>'; }).join("") + (A._videos || []).map(function (v) { return '<figure><video src="' + v + '" controls playsinline></video></figure>'; }).join("") + '</div>' + (g.length || (A._videos || []).length ? "" : A.empty("image", "No media yet", "Your uploads appear here."));
    } },
    { feature: "booking", id: "booking", label: "Bookings", icon: "calendar", render: function (el) {
      var b = A.store.get("bookings", []), sel = A.state.bookDay || A.today(), now = new Date(sel + "T12:00"), y = now.getFullYear(), m = now.getMonth();
      var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), cells = [];
      for (var i = 0; i < first; i++) cells.push('<span></span>');
      for (var d = 1; d <= days; d++) { var iso = A.today(new Date(y, m, d)), has = b.some(function (x) { return x.date === iso; }), past = iso < A.today(); cells.push('<button class="day-cell' + (iso === sel ? " on" : "") + (has ? " has" : "") + '" data-act="bkDay" data-v="' + iso + '"' + (past ? " disabled" : "") + '>' + d + '</button>'); }
      var slots = ["09:00", "10:00", "11:30", "13:00", "14:30", "16:00", "17:30"];
      el.innerHTML = '<div class="card"><div class="row between"><button class="icon-btn" data-act="bkMonth" data-v="-1" aria-label="Previous month">' + A.icon("chevron-left") + '</button><b>' + now.toLocaleDateString(undefined, { month: "long", year: "numeric" }) + '</b><button class="icon-btn" data-act="bkMonth" data-v="1" aria-label="Next month">' + A.icon("chevron-right") + '</button></div><div class="cal">' + ["S", "M", "T", "W", "T", "F", "S"].map(function (x) { return '<span class="tiny muted">' + x + '</span>'; }).join("") + cells.join("") + '</div></div>' +
        '<h4>Available on ' + A.niceDate(sel) + '</h4><div class="slots">' + slots.map(function (s) { var taken = b.some(function (x) { return x.date === sel && x.time === s; }); return '<button class="slot' + (taken ? " taken" : "") + '" data-act="bkSlot" data-v="' + s + '"' + (taken ? " disabled" : "") + '>' + s + '</button>'; }).join("") + '</div>' +
        '<h4>Your bookings</h4>' + (b.length ? '<ul class="list">' + b.slice().sort(function (a, c) { return (a.date + a.time).localeCompare(c.date + c.time); }).map(function (x) { return '<li class="item"><span class="ico">' + A.icon("calendar", 16) + '</span><div class="grow"><b>' + esc(x.what) + '</b><div class="tiny muted">' + A.niceDate(x.date) + ' at ' + x.time + '</div></div><button class="btn ghost sm" data-act="bkCancel" data-id="' + x.id + '">Cancel</button></li>'; }).join("") + '</ul>' : '<p class="muted">No bookings yet. Pick a day and a time above.</p>');
    } },
    { feature: "analytics", id: "analytics", label: "Analytics", icon: "chart-column", render: function (el) {
      var act = A.store.get("activity", {}), days = [6, 5, 4, 3, 2, 1, 0].map(function (k) { var d = A.addDays(A.today(), -k), o = act[d] || {}, v = 0; Object.keys(o).forEach(function (e) { if (e.indexOf("revenue:") !== 0) v += o[e]; }); return { l: new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short" }), v: v, hi: !k }; });
      var total = days.reduce(function (s, d) { return s + d.v; }, 0), events = {}; Object.keys(act).forEach(function (d) { Object.keys(act[d]).forEach(function (e) { if (e.indexOf("revenue:") !== 0) events[e] = (events[e] || 0) + act[d][e]; }); });
      el.innerHTML = '<div class="kpis">' + A.cat.stats().map(function (s) { return '<div class="card kpi"><span class="tiny muted">' + esc(s[0]) + '</span><b>' + esc(s[1]) + '</b></div>'; }).join("") + '<div class="card kpi"><span class="tiny muted">Actions (7 days)</span><b>' + total + '</b></div></div>' +
        '<div class="card"><h4>Activity, last 7 days</h4>' + A.bars(days, { label: "Actions per day" }) + '</div><div class="card"><h4>Top events</h4><ul class="list flat">' + Object.keys(events).sort(function (a, b) { return events[b] - events[a]; }).slice(0, 6).map(function (e) { return '<li class="item"><span class="grow">' + esc(e) + '</span><b>' + events[e] + '</b></li>'; }).join("") + '</ul></div><p class="tiny muted">Analytics are computed on this device from your demo activity. Swap in a real analytics service at launch.</p>';
    } },
    { feature: "admin", id: "admin", label: "Admin", icon: "shield-check", render: function (el) {
      var keys = Object.keys(A.db).filter(function (k) { return k[0] !== "_"; });
      el.innerHTML = '<div class="kpis">' + keys.map(function (k) { var v = A.db[k]; return '<div class="card kpi"><span class="tiny muted">' + esc(k) + '</span><b>' + (Array.isArray(v) ? v.length : typeof v === "object" && v ? Object.keys(v).length : esc(v)) + '</b></div>'; }).join("") + '</div>' +
        '<div class="card stack"><h4>Data editor</h4><p class="tiny muted">Edit the raw app data (JSON). Changes save on this device.</p><textarea id="adm-json" rows="12" class="mono" spellcheck="false" aria-label="App data JSON">' + esc(JSON.stringify(A.db, null, 2)) + '</textarea><div class="row gap wrap"><button class="btn primary" data-act="admSave">Save data</button><button class="btn ghost" data-act="admExport">' + A.icon("download", 16) + ' Export</button><label class="btn ghost">' + A.icon("upload", 16) + ' Import<input type="file" accept="application/json" hidden data-change="admImport"></label><button class="btn ghost danger-text" data-act="resetData">' + A.icon("rotate-ccw", 16) + ' Reset sample data</button></div></div>' +
        '<div class="card"><h4>Users (demo)</h4><ul class="list flat"><li class="item"><span class="avatar sm">' + A.avatar() + '</span><span class="grow">' + esc((A.state.user && A.state.user.name) || "Demo user") + '</span><span class="pill">Owner</span></li><li class="item"><span class="avatar sm">A</span><span class="grow">alex@example.com</span><span class="pill">Editor</span></li><li class="item"><span class="avatar sm">J</span><span class="grow">jordan@example.com</span><span class="pill">Viewer</span></li></ul></div>';
    } },
    { feature: "sharing", id: "share", label: "Share", icon: "share-2", render: function (el) {
      var url = /^https?:/.test(location.href) ? location.href.split("#")[0] : "";
      el.innerHTML = '<div class="card center"><div class="detail-hero">' + A.logo() + '</div><h3>Share ' + esc(cfg.name) + '</h3><p class="muted">' + esc(cfg.tagline || cfg.purpose) + '</p><button class="btn primary lg" data-act="shareText" data-text="' + esc("Check out " + cfg.name + ": " + (cfg.tagline || "")) + '">' + A.icon("share-2", 18) + ' Share</button></div>' +
        '<div class="card stack"><label class="field"><span>Invite message</span><textarea rows="3" id="inv">' + esc("I've been using " + cfg.name + " — " + (cfg.tagline || cfg.purpose) + (url ? " " + url : "")) + '</textarea></label><button class="btn ghost" data-act="copyInv">' + A.icon("copy", 16) + ' Copy message</button></div>';
    } },
    { feature: "offline", id: "offline", label: "Offline", icon: "wifi-off", render: function (el) {
      var on = navigator.onLine, used = 0; try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("app:" + cfg.id) === 0) used += (localStorage.getItem(k) || "").length; }); } catch (e) {}
      el.innerHTML = '<div class="card row gap"><span class="status-dot ' + (on ? "ok" : "off") + '"></span><div class="grow"><b>' + (on ? "Online" : "Offline") + '</b><div class="tiny muted">' + cfg.name + ' keeps working either way.</div></div></div><div class="card"><h4>Stored on this device</h4><p class="muted">' + (used / 1024).toFixed(1) + ' KB of app data saved locally.</p><p class="tiny muted">' + (cfg.mode === "export" ? "When installed from the PWA package, a service worker caches the app so it opens with no connection." : "In the exported PWA package a service worker caches the app so it opens with no connection.") + '</p></div><button class="btn ghost" data-act="admExport">' + A.icon("download", 16) + ' Back up my data</button>';
    } }
  ];

  A.EXTRA_SCREENS = function () {
    var out = [];
    if (["Subscription", "Freemium", "In-app purchases", "One-time purchase"].indexOf(cfg.monetization) >= 0) out.push({ id: "premium", label: cfg.monetization === "In-app purchases" ? "Store" : "Premium", icon: "sparkles", render: function (el) {
      var iap = cfg.monetization === "In-app purchases";
      el.innerHTML = '<div class="card hero-card center"><div class="huge">' + A.icon("sparkles", 28) + '</div><h3>' + esc(cfg.name) + (iap ? " Store" : " Premium") + '</h3><p>' + esc(cfg.price || (iap ? "Coin packs and power-ups" : "Unlock everything")) + '</p></div>' +
        (iap ? '<div class="product-grid">' + [["Starter pack", "0.99", 500], ["Value pack", "4.99", 3000], ["Mega pack", "9.99", 8000]].map(function (p) { return '<div class="card product center"><div class="pimg">🪙</div><b>' + p[0] + '</b><span class="muted">' + p[2].toLocaleString() + ' coins</span><button class="btn primary sm" data-act="buyIap" data-v="' + p[2] + '">$' + p[1] + ' (test)</button></div>'; }).join("") + '</div><p class="center muted">You have ' + (A.state.coins || 0).toLocaleString() + ' coins</p>'
          : '<ul class="list flat">' + ["Everything in " + cfg.name, "No ads", "Unlimited history and backups", "Priority support"].map(function (x) { return '<li class="item">' + A.icon("check", 16) + ' ' + esc(x) + '</li>'; }).join("") + '</ul><button class="btn primary block lg" data-act="togglePremium">' + (A.state.premium ? "Cancel premium (demo)" : "Upgrade (test mode)") + '</button>') +
        '<p class="tiny muted center">Test mode: no payment is taken.</p>';
    } });
    out.push({ id: "settings", label: "Settings", icon: "settings", render: function (el) {
      el.innerHTML = '<div class="card stack"><h4>Appearance</h4><div class="seg full">' + [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(function (t) { return '<button class="' + (A.state.theme === t[0] ? "on" : "") + '" data-act="theme" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join("") + '</div></div>' +
        '<div class="card stack"><h4>Data</h4><p class="tiny muted">Everything is stored privately in this browser.</p><div class="row gap wrap"><button class="btn ghost" data-act="admExport">' + A.icon("download", 16) + ' Export data</button><button class="btn ghost danger-text" data-act="resetData">' + A.icon("rotate-ccw", 16) + ' Reset to sample data</button><button class="btn ghost danger-text" data-act="wipeData">' + A.icon("trash-2", 16) + ' Erase everything</button></div></div>' +
        (cfg.needsAuth && A.state.user ? '<div class="card row between"><span>Signed in as <b>' + esc(A.state.user.name) + '</b></span><button class="btn ghost sm" data-act="signOut">Sign out</button></div>' : "") +
        '<div class="card"><h4>About</h4><p class="muted">' + esc(cfg.purpose) + '</p><p class="tiny muted">' + esc(cfg.name) + ' · demo build ' + esc(cfg.version) + ' · generated ' + esc(new Date(cfg.builtAt).toLocaleDateString()) + ' with App Builder</p></div>';
    } });
    return out;
  };

  /* ---------- feature actions ---------- */
  A.forms.profile = function (f) { var p = A.store.get("profile", {}); p.name = f.name; p.bio = f.bio; p.emoji = f.emoji; A.store.set("profile", p); A.toast("Profile saved"); A.refresh(); };
  A.changes.pfPhoto = function (el) { A.readImage(el.files[0], 320, function (u) { var p = A.store.get("profile", {}); p.photo = u; A.store.set("profile", p); A.refresh(); }); };
  A.acts.signOut = function () { A.state.user = null; A.saveState(); A.render(); };
  A.acts.nfEnable = function () { Notification.requestPermission().then(function () { A.refresh(); }); };
  A.acts.nfTest = function () { A.notify("Test notification", "This is how alerts from " + cfg.name + " will look."); A.toast("Notification sent"); A.refresh(); };
  A.acts.nfRead = function () { A.state.notes.forEach(function (x) { x.read = true; }); A.saveState(); A.refresh(); };
  A.forms.chat = function (f) {
    var msgs = A.store.get("chat", []); msgs.push({ me: true, t: f.t, ts: Date.now() }); A.store.set("chat", msgs); A.track("message"); A.refresh();
    var el = document.querySelector("#msgs"); if (el) { var ty = document.createElement("div"); ty.className = "msg typing"; ty.textContent = "typing…"; el.appendChild(ty); el.scrollTop = el.scrollHeight; }
    setTimeout(function () { var m = A.store.get("chat", []); var r = A.pick(CHAT_REPLIES[cfg.category] || CHAT_REPLIES.def); m.push({ me: false, t: r, ts: Date.now() }); A.store.set("chat", m); if (A.current === "chat") { A.refresh(); var i = document.querySelector('[data-form="chat"] input'); if (i) i.focus(); } else A.notify("New message", r); }, 1200);
  };
  A.acts.payTest = function () { var pay = A.store.get("payments", []); pay.unshift({ desc: "Test payment", amount: 1, ts: Date.now() }); A.store.set("payments", pay); A.track("payment"); A.toast("Test payment succeeded (nothing charged)"); A.refresh(); };
  A.inputs.search = function (el) { A.state.q = el.value; A.saveState(); runSearch(el.value); };
  function runSearch(q) {
    var box = document.getElementById("results"); if (!box) return; q = q.trim().toLowerCase();
    if (!q) { box.innerHTML = '<p class="muted">Try searching for something in ' + esc(cfg.name) + '.</p><div class="chips">' + A.tabs.slice(0, 6).map(function (t) { return '<button class="chip" data-act="go" data-to="' + t.id + '">' + A.icon(t.icon, 14) + ' ' + esc(t.label) + '</button>'; }).join("") + '</div>'; return; }
    var r = (A.cat.search(q) || []).concat(A.tabs.filter(function (t) { return t.label.toLowerCase().indexOf(q) >= 0; }).map(function (t) { return { title: t.label, sub: "Screen", to: t.id }; }));
    box.innerHTML = r.length ? '<ul class="list">' + r.slice(0, 30).map(function (x) { return '<li class="item" data-act="searchGo" data-to="' + x.to + '"' + (x.act ? ' data-then="' + x.act + '" data-id="' + esc(x.id) + '"' : "") + '><div class="grow"><b>' + esc(x.title) + '</b><div class="tiny muted">' + esc(x.sub) + '</div></div>' + A.icon("chevron-right", 16) + '</li>'; }).join("") + '</ul>' : A.empty("search", "No results", "Nothing matches \u201c" + q + "\u201d.");
  }
  A.acts.searchGo = function (el) { A.track("search"); var then = el.getAttribute("data-then"), id = el.getAttribute("data-id"); A.go(el.getAttribute("data-to")); if (then && A.acts[then]) A.acts[then]({ getAttribute: function (k) { return k === "data-id" ? id : null; } }); };
  A.acts.mapPin = function (el) { var p = vertical(MAP_PLACES)[+el.getAttribute("data-i")]; A.sheet(p, '<p class="muted">' + A.icon("map-pin", 14) + ' ' + esc(p) + '</p><p>Open 9am to 9pm today.</p><a class="btn primary" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=' + encodeURIComponent(p) + '">' + A.icon("navigation", 16) + ' Directions</a>'); };
  A.acts.mapLocate = function () { if (!navigator.geolocation) return A.toast("Location isn't available here"); navigator.geolocation.getCurrentPosition(function (p) { A.store.set("loc", { lat: p.coords.latitude, lng: p.coords.longitude }); A.toast("Location found"); A.refresh(); }, function () { A.toast("Location permission was denied"); }, { timeout: 8000 }); };
  A.changes.galUp = function (el) {
    Array.prototype.forEach.call(el.files, function (f) {
      if (/^video\//.test(f.type)) { A._videos = A._videos || []; A._videos.push(URL.createObjectURL(f)); A.refresh(); return; }
      A.readImage(f, 1000, function (u) { var g = A.store.get("gallery", []); g.unshift({ src: u, name: f.name, ts: Date.now() }); A.store.set("gallery", g.slice(0, 24)); A.track("upload"); A.refresh(); });
    });
  };
  A.acts.galDel = function (el) { var g = A.store.get("gallery", []); g.splice(+el.getAttribute("data-i"), 1); A.store.set("gallery", g); A.refresh(); };
  A.acts.bkDay = function (el) { A.state.bookDay = el.getAttribute("data-v"); A.saveState(); A.refresh(); };
  A.acts.bkMonth = function (el) { var d = new Date((A.state.bookDay || A.today()) + "T12:00"); d.setDate(1); d.setMonth(d.getMonth() + (+el.getAttribute("data-v"))); var iso = A.today(d); A.state.bookDay = iso < A.today() ? A.today() : iso; A.saveState(); A.refresh(); };
  var BOOK_WHAT = { fitness: "Personal training session", health: "Wellness consult", food: "Table reservation", travel: "Tour booking", education: "Tutoring session", def: "Appointment" };
  A.acts.bkSlot = function (el) { var t = el.getAttribute("data-v"), d = A.state.bookDay || A.today(); A.sheet("Confirm booking", '<form data-form="book" class="stack"><input type="hidden" name="time" value="' + t + '"><input type="hidden" name="date" value="' + d + '"><p><b>' + A.niceDate(d) + ' at ' + t + '</b></p><label class="field"><span>What is it for?</span><input name="what" value="' + esc(BOOK_WHAT[cfg.category] || BOOK_WHAT.def) + '" required></label><button class="btn primary block">Book it</button></form>'); };
  A.forms.book = function (f) { var b = A.store.get("bookings", []); b.push({ id: A.uid(), date: f.date, time: f.time, what: f.what }); A.store.set("bookings", b); A.track("booking"); A.closeSheet(); A.notify("Booking confirmed", f.what + " on " + A.niceDate(f.date) + " at " + f.time); A.refresh(); };
  A.acts.bkCancel = function (el) { A.store.set("bookings", A.store.get("bookings", []).filter(function (x) { return x.id !== el.getAttribute("data-id"); })); A.toast("Booking cancelled"); A.refresh(); };
  A.acts.admSave = function () { try { var v = JSON.parse(document.getElementById("adm-json").value); if (!v || typeof v !== "object") throw 0; v._v = A.db._v; A.db = v; A.save(); A.toast("Data saved"); A.refresh(); } catch (e) { A.toast("That isn't valid JSON"); } };
  A.acts.admExport = function () { A.download(cfg.name.replace(/\W+/g, "-").toLowerCase() + "-data.json", JSON.stringify({ app: cfg.name, exported: new Date().toISOString(), db: A.db, state: A.state }, null, 2)); };
  A.changes.admImport = function (el) { var f = el.files[0]; if (!f) return; f.text().then(function (t) { try { var o = JSON.parse(t); var db = o.db || o; db._v = A.db._v; A.db = db; A.save(); A.toast("Data imported"); A.refresh(); } catch (e) { A.toast("Couldn't import that file"); } }); };
  A.acts.resetData = function () { A.confirm("Replace all data with fresh sample data?", function () { var v = A.db._v; A.db = A.cat.seed(true); A.db._v = v; A.save(); A.toast("Sample data restored"); A.refresh(); }); };
  A.acts.wipeData = function () { A.confirm("Erase all data for this app on this device?", function () { A.store.clearAll(); location.reload(); }); };
  A.acts.theme = function (el) { A.state.theme = el.getAttribute("data-v"); A.saveState(); A.applyTheme(); A.refresh(); };
  A.acts.togglePremium = function () { A.state.premium = !A.state.premium; A.saveState(); if (A.state.premium) A.track("revenue:" + (parseFloat((cfg.price || "").replace(/[^0-9.]/g, "")) || 4.99)); A.toast(A.state.premium ? "Premium unlocked (test mode)" : "Premium cancelled"); A.refresh(); };
  A.acts.buyIap = function (el) { A.state.coins = (A.state.coins || 0) + (+el.getAttribute("data-v")); A.saveState(); A.track("purchase"); A.toast("Coins added (test mode)"); A.refresh(); };
  A.acts.copyInv = function () { var t = document.getElementById("inv").value; if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { A.toast("Copied"); }); };
})();
