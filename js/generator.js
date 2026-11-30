/* App Builder: generator. Turns a project's answers into a runnable single-file web app,
   a PWA zip package and a markdown build spec. Everything runs in the browser. */
(function () {
  "use strict";
  var D = window.AB_DATA;
  var GEN_VERSION = "1.0";
  var RUNTIME_FILES = ["runtime/runtime.css", "js/icons.js", "runtime/core.js", "runtime/cats1.js", "runtime/cats2.js", "runtime/cats3.js", "runtime/features.js"];
  var runtime = null;

  function loadRuntime() {
    if (runtime) return Promise.resolve(runtime);
    return Promise.all(RUNTIME_FILES.map(function (f) { return fetch(f, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("Couldn't load " + f); return r.text(); }); }))
      .then(function (t) { runtime = { css: t[0], icons: t[1], js: t.slice(2).join("\n;\n") }; return runtime; });
  }
  function catOf(id) { return D.CATEGORIES.filter(function (c) { return c.id === id; })[0] || D.CATEGORIES[13]; }
  function featName(id) { var f = D.FEATURES.filter(function (x) { return x.id === id; })[0]; return f ? f.name : id; }
  function validHex(h) { return /^#[0-9a-fA-F]{6}$/.test(h || "") ? h : "#0F9D8F"; }
  function ink(hex) { var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; var L = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; var lum = 0.2126 * L(r) + 0.7152 * L(g) + 0.0722 * L(b); return lum > 0.42 ? "#111318" : "#FFFFFF"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(s) { return (String(s || "app").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "app").slice(0, 40); }
  function safeScript(s) { return String(s).replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--"); }

  function config(p, mode) {
    var a = p.answers, cat = catOf(a.category);
    return {
      id: p.id, name: a.appName || "My App", tagline: a.tagline || "", purpose: a.purpose || cat.blurb, category: cat.id, categoryName: cat.name,
      features: (a.features || []).slice(), color: validHex(a.color), style: a.style || "Minimal", font: a.font || "System (clean)",
      emoji: a.logo === "Emoji icon" || a.emoji ? (a.emoji || "") : "", needsAuth: !!a.needsAuth, auth: a.auth || [], monetization: a.monetization || "Free",
      price: a.price || "", sampleData: a.sampleData, audience: a.audience, mode: mode || "preview", version: (p.version || 1) + "." + GEN_VERSION, builtAt: p.builtAt || Date.now()
    };
  }

  function iconSvg(cfg) {
    var label = cfg.emoji || (cfg.name || "A").charAt(0).toUpperCase();
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="' + cfg.color + '"/><text x="256" y="256" dy=".35em" text-anchor="middle" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-weight="700" font-size="' + (cfg.emoji ? 260 : 280) + '" fill="' + ink(cfg.color) + '">' + esc(label) + '</text></svg>';
  }

  function html(p, mode) {
    return loadRuntime().then(function (rt) {
      var cfg = config(p, mode), brandInk = ink(cfg.color);
      var mark = cfg.emoji ? esc(cfg.emoji) : esc((cfg.name || "A").charAt(0).toUpperCase());
      var dark = cfg.style === "Dark and sleek";
      return '<!doctype html>\n<html lang="en" data-theme="' + (dark ? "dark" : "light") + '" data-style="' + esc(cfg.style) + '" data-font="' + esc(cfg.font) + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
        '<title>' + esc(cfg.name) + (cfg.tagline ? " · " + esc(cfg.tagline) : "") + '</title>\n<meta name="description" content="' + esc(cfg.purpose) + '">\n<meta name="theme-color" content="' + cfg.color + '">\n<meta name="generator" content="App Builder ' + GEN_VERSION + '">\n' +
        '<link rel="icon" href="data:image/svg+xml,' + encodeURIComponent(iconSvg(cfg)) + '">\n' +
        (mode === "export" ? '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n' : "") +
        '<style>\n' + rt.css + '\n:root{--brand:' + cfg.color + ';--brand-ink:' + brandInk + '}\n</style>\n</head>\n<body>\n' +
        '<div class="app"><header class="head"><div class="brand"><div class="brand-mark" aria-hidden="true">' + mark + '</div><div class="grow"><b>' + esc(cfg.name) + '</b><small>' + esc(cfg.tagline || cfg.categoryName) + '</small></div></div><span class="demo-pill" title="Demo mode: sample data, test payments">DEMO</span><div id="head-actions"></div></header>' +
        '<div class="body"><aside id="side" aria-label="Navigation"></aside><main id="view" tabindex="-1"></main></div><nav id="nav" aria-label="Main"></nav></div><div id="toasts" aria-live="polite"></div>\n' +
        '<script>\n' + safeScript(rt.icons) + '\n</script>\n<script>window.__APP__ = ' + JSON.stringify(cfg).replace(/</g, "\\u003c") + ';</script>\n<script>\n' + safeScript(rt.js) + '\n</script>\n<script>A.boot();</script>\n</body>\n</html>\n';
    });
  }

  /* ---------------- build spec (markdown) ---------------- */
  var DATA_MODEL = {
    games: ["Player (id, name, avatar)", "Score (player, score, level, created_at)", "Settings (speed, sound)"],
    casino: ["Wallet (player, play_credits, last_daily_bonus)", "Round (game: slots | roulette, bet, payout, outcome, created_at)", "Note: credits are virtual with no cash value"],
    entertainment: ["Title (id, name, type: movie | show | podcast, year, genre, rating, length, description, artwork)", "WatchlistEntry (user, title, status: saved | watched, my_rating)"],
    health: ["Habit (id, user, name, emoji, schedule)", "HabitCheck (habit, date)", "WaterLog (user, date, glasses)", "MoodEntry (user, date, mood 1-5, note)"],
    education: ["Deck / Quiz (id, name, emoji)", "Question (deck, prompt, options[], correct_index)", "Attempt (user, deck, score, total, created_at)"],
    productivity: ["Task (id, user, title, project, priority, due_date, done)", "Note (id, user, title, body, updated_at)", "Project (name, color)"],
    social: ["User (id, name, avatar, bio)", "Follow (follower, followee)", "Post (id, author, text, photo, created_at)", "Like (post, user)", "Comment (post, author, text)"],
    finance: ["Transaction (id, user, description, amount, category, date)", "Budget (user, category, monthly_limit)"],
    travel: ["Trip (id, user, name, destination, start_date, end_date)", "Activity (trip, day, time, title, note)", "PackingItem (trip, item, packed)"],
    food: ["MenuItem (id, name, category, price, description, tags)", "Cart (user, items[])", "Order (id, user, items[], subtotal, fees, tax, total, mode: pickup | delivery, status)"],
    fitness: ["Routine (id, name, exercises[])", "Workout (id, user, routine, date, duration)", "Set (workout, exercise, weight, reps)"],
    shopping: ["Product (id, name, category, price, description, rating, stock, images)", "WishlistItem (user, product)", "Cart (user, items[])", "Order (id, user, items[], total, status)"],
    kids: ["ChildProfile (nickname, avatar; no personal data)", "GameResult (game, moves, created_at)", "Sticker (child, sticker_id)"],
    utilities: ["Preference (user, last_conversion, default_tip, default_timer)", "RollHistory (kind, value, created_at)"]
  };
  var COMPLIANCE = {
    casino: "Social casino: keep it play-money only, add an age gate (19+ in most of Canada, 18+/21+ elsewhere), show responsible-gaming messaging, and follow Apple App Store 4.3/5.3 and Google Play real-money gambling policies. Real-money wagering needs provincial licensing.",
    kids: "Kids app: comply with COPPA (US), Apple Kids Category and Google Play Families policies. No third-party ads or tracking, no external links without a parental gate, no personal data collection.",
    health: "Health app: avoid medical claims, add a 'not medical advice' disclaimer, and treat any health data as sensitive (PIPEDA/PHIPA in Canada, HIPAA if working with US providers).",
    finance: "Finance app: if you connect real bank accounts use a regulated aggregator (e.g. Plaid, Flinks), encrypt data at rest, and publish a clear privacy policy.",
    education: "If the audience includes under-13s, follow COPPA and avoid behavioural ads.",
    social: "Social app: provide reporting/blocking, content moderation, community guidelines and account deletion (required by both app stores)."
  };
  function stack(a) {
    var p = a.platforms || [], mobile = p.indexOf("iOS") >= 0 || p.indexOf("Android") >= 0, web = p.indexOf("Web") >= 0, f = a.features || [];
    var rows = [];
    rows.push(["Front end", mobile && web ? "Expo (React Native) with Expo Router for iOS, Android and web from one codebase" : mobile ? "Expo (React Native), or Flutter if you prefer Dart" : "Vite + React (or Next.js) as an installable PWA"]);
    var needsBackend = a.backend === "Yes, hosted backend" || (a.backend !== "No, front end only" && (a.needsAuth || f.indexOf("chat") >= 0 || f.indexOf("payments") >= 0 || a.category === "social" || f.indexOf("admin") >= 0));
    var db = a.database && a.database.indexOf("Relational") === 0 ? "PostgreSQL (Supabase or Neon)" : a.database && a.database.indexOf("Simple") === 0 ? "Supabase or Firebase Firestore" : needsBackend ? "Supabase (Postgres + auth + storage + realtime)" : "On-device storage (SQLite / AsyncStorage / IndexedDB)";
    rows.push(["Backend", needsBackend ? "Supabase (fastest path) or a small Node/TypeScript API on Render" : "None needed for v1, data stays on the device"]);
    rows.push(["Database", db]);
    if (a.needsAuth) rows.push(["Auth", "Supabase Auth or Clerk: " + ((a.auth || []).join(", ") || "email") ]);
    if (f.indexOf("payments") >= 0 || ["Subscription", "In-app purchases", "One-time purchase", "Freemium"].indexOf(a.monetization) >= 0) rows.push(["Payments", mobile ? "RevenueCat for App Store / Google Play billing, plus Stripe for web" : "Stripe Checkout and Billing"]);
    if (f.indexOf("notifications") >= 0) rows.push(["Push", mobile ? "Expo Notifications (APNs + FCM)" : "Web Push via service worker"]);
    if (f.indexOf("maps") >= 0) rows.push(["Maps", "Mapbox or Google Maps SDK"]);
    if (f.indexOf("chat") >= 0) rows.push(["Chat", "Supabase Realtime or Stream Chat"]);
    if (f.indexOf("media") >= 0) rows.push(["Media", "Supabase Storage or Cloudinary"]);
    if (f.indexOf("analytics") >= 0) rows.push(["Analytics", "PostHog (product analytics, privacy friendly)"]);
    if (a.monetization === "Ads") rows.push(["Ads", mobile ? "Google AdMob" : "Google AdSense"]);
    rows.push(["Hosting", web ? "Render static site, GitHub Pages or Cloudflare Pages" : "Expo EAS Build + Submit to the stores"]);
    return rows;
  }
  function spec(p) {
    var a = p.answers, cat = catOf(a.category), feats = (a.features || []).map(featName), s = stack(a);
    var md = [];
    md.push("# " + (a.appName || "Untitled app") + " — build spec", "");
    if (a.tagline) md.push("> " + a.tagline, "");
    md.push("Generated by App Builder on " + new Date().toISOString().slice(0, 10) + " · demo build v" + (p.version || 1), "");
    md.push("## Overview", "", "- **Type:** " + cat.name, "- **What it does:** " + (a.purpose || "–"), "- **Problem it solves:** " + (a.problem || "–"), "- **Audience:** " + (a.audience || "–") + (a.ageGroup ? " (" + a.ageGroup + ")" : ""), "- **Languages:** " + (a.languages || "English"), "- **Launch region:** " + (a.region || "–"), "- **Platforms:** " + ((a.platforms || []).join(", ") || "–"), "- **Target launch:** " + (a.timeline || "–"), "");
    md.push("## Branding", "", "- **Brand colour:** `" + validHex(a.color) + "`", "- **Visual style:** " + (a.style || "Minimal"), "- **Typography:** " + (a.font || "System"), "- **Logo:** " + (a.logo || "–") + (a.emoji ? " (" + a.emoji + ")" : ""), "");
    md.push("## Screens in the demo", "");
    var CAT_SCREENS = { games: "Play (snake game with levels, speed modes, swipe/keyboard/d-pad), Leaderboard", casino: "Slots, Roulette, History (play-money credits with daily bonus)", entertainment: "Discover (filterable catalog, detail, rating), Watchlist", health: "Today (habits, water, mood), Habits (7-day grid), Mood log", education: "Quizzes (play, score, add questions), Flashcards, Results", productivity: "Tasks (priorities, projects, due dates, filters), Notes", social: "Feed (compose, photo, likes, comments), People (follow)", finance: "Overview (balance, budgets), Transactions, Budgets", travel: "Trips, Itinerary (day-by-day), Packing list", food: "Menu (categories), Cart (fees, tax, pickup/delivery), Orders (live status)", fitness: "Train (routines, live set logging), History, Progress (volume chart, PRs)", shopping: "Shop (categories, sort), Wishlist, Cart, Orders", kids: "Match (memory game), Count (counting game), Stickers", utilities: "Convert (units), Tip & split, Timer & stopwatch, Dice & coin" };
    md.push("- **Core:** " + CAT_SCREENS[cat.id]);
    feats.forEach(function (f) { md.push("- **" + f + "**"); });
    if (a.needsAuth) md.push("- **Sign-in:** " + ((a.auth || []).join(", ") || "Email"));
    md.push("- **Settings:** theme, data export, reset", "");
    md.push("## Data model", "");
    (DATA_MODEL[cat.id] || []).forEach(function (d) { md.push("- " + d); });
    if (a.needsAuth || a.features.indexOf("profiles") >= 0) md.push("- User (id, display_name, avatar, bio, created_at)");
    if (a.features.indexOf("booking") >= 0) md.push("- Booking (id, user, date, time, purpose, status)");
    if (a.features.indexOf("chat") >= 0) md.push("- Message (thread, sender, body, created_at)");
    if (a.features.indexOf("notifications") >= 0) md.push("- Notification (user, title, body, read, created_at) + push token");
    md.push("");
    md.push("## Suggested tech stack", "", "| Layer | Recommendation |", "|---|---|");
    s.forEach(function (r) { md.push("| " + r[0] + " | " + r[1] + " |"); });
    md.push("", "## Monetization", "", "- **Model:** " + (a.monetization || "Free") + (a.price ? " · " + a.price : ""), "- **Personal data stored:** " + (a.personalData || "Not sure"), "");
    if (COMPLIANCE[cat.id]) md.push("## Compliance notes", "", COMPLIANCE[cat.id], "");
    md.push("## Next steps", "", "1. Click through the demo with a few target users and note what confuses them.", "2. Lock the v1 scope: keep the screens above, cut anything not essential.", "3. Set up the repo and stack from the table above; port the demo's screens one by one.", "4. Replace on-device storage with the real backend and add sign-in.", (a.features.indexOf("payments") >= 0 || a.monetization !== "Free" ? "5. Connect real payments in test mode, then go live." : "5. Add analytics and crash reporting."), "6. Write the privacy policy and terms, create store listings and screenshots.", "7. Beta (TestFlight / Play internal testing), fix, launch.", "");
    if (a.notes) md.push("## Notes from the owner", "", a.notes, "");
    md.push("## Prompt for an AI coding agent", "", "```text",
      "Build " + (a.appName || "this app") + ", a " + cat.name.toLowerCase() + " app" + ((a.platforms || []).length ? " for " + a.platforms.join(", ") : "") + ".",
      "Purpose: " + (a.purpose || "") + (a.audience ? " Audience: " + a.audience + "." : ""),
      "Core screens: " + CAT_SCREENS[cat.id] + ".",
      feats.length ? "Features: " + feats.join(", ") + "." : "",
      "Stack: " + s.map(function (r) { return r[0] + " = " + r[1]; }).join("; ") + ".",
      "Brand: primary colour " + validHex(a.color) + ", " + (a.style || "minimal").toLowerCase() + " style. Accessible (WCAG AA), responsive, light and dark mode.",
      "Use the attached demo (index.html) as the UX reference and the data model in this spec. Seed realistic sample data. Write tests for core flows.",
      "```", "");
    return md.join("\n");
  }

  /* ---------------- PWA package (zip, store method) ---------------- */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    var now = new Date(), dt = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF, dd = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dt, true); c.setUint16(14, dd, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var csize = central.reduce(function (s, x) { return s + x.length; }, 0);
    var e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: "application/zip" });
  }
  function pngIcon(cfg, size) {
    return new Promise(function (res) {
      var c = document.createElement("canvas"); c.width = c.height = size; var x = c.getContext("2d"), r = size * 0.22;
      x.fillStyle = cfg.color; x.beginPath(); x.moveTo(r, 0); x.arcTo(size, 0, size, size, r); x.arcTo(size, size, 0, size, r); x.arcTo(0, size, 0, 0, r); x.arcTo(0, 0, size, 0, r); x.fill();
      x.fillStyle = ink(cfg.color); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 " + Math.round(size * 0.52) + "px 'Segoe UI', Helvetica, Arial, sans-serif";
      x.fillText(cfg.emoji || (cfg.name || "A").charAt(0).toUpperCase(), size / 2, size * 0.54);
      c.toBlob(function (b) { b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }); }, "image/png");
    });
  }
  function pwaZip(p) {
    var cfg = config(p, "export");
    return Promise.all([html(p, "export"), pngIcon(cfg, 192), pngIcon(cfg, 512)]).then(function (r) {
      var manifest = { name: cfg.name, short_name: cfg.name.slice(0, 12), description: cfg.purpose, start_url: "./", scope: "./", display: "standalone", background_color: cfg.style === "Dark and sleek" ? "#0B0C0F" : "#F6F7F9", theme_color: cfg.color, icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }, { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }, { src: "icon.svg", sizes: "any", type: "image/svg+xml" }] };
      var sw = "/* Offline cache for " + cfg.name + " */\nvar C = 'app-" + slug(cfg.name) + "-" + cfg.version + "';\nvar FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon.svg'];\nself.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });\nself.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== C; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });\nself.addEventListener('fetch', function (e) { if (e.request.method !== 'GET') return; e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request).then(function (res) { var copy = res.clone(); caches.open(C).then(function (c) { c.put(e.request, copy); }); return res; }).catch(function () { return caches.match('index.html'); }); })); });\n";
      var readme = "# " + cfg.name + "\n\n" + (cfg.tagline ? cfg.tagline + "\n\n" : "") + "A demo-mode progressive web app generated by App Builder.\n\n## Run it\n\n- Double-click `index.html` to open it in a browser (works offline from the file).\n- To install it as an app (PWA with offline support), host this folder on any static host such as GitHub Pages, Render or Netlify, open it on your phone and choose **Add to Home Screen**.\n- Local test server: `npx serve .` or `python3 -m http.server`.\n\n## Files\n\n- `index.html`: the whole app (HTML, CSS and JS in one file)\n- `manifest.webmanifest`, `sw.js`, `icon-*.png`: PWA install + offline support\n- `build-spec.md`: the product spec to hand to a developer or AI coding agent\n- `project.json`: the App Builder answers, re-import to keep editing\n\nData is stored in the browser (localStorage). Payments are test mode only.\n";
      var files = [{ name: "index.html", data: r[0] }, { name: "manifest.webmanifest", data: JSON.stringify(manifest, null, 2) }, { name: "sw.js", data: sw }, { name: "icon-192.png", data: r[1] }, { name: "icon-512.png", data: r[2] }, { name: "icon.svg", data: iconSvg(cfg) }, { name: "README.md", data: readme }, { name: "build-spec.md", data: spec(p) }, { name: "project.json", data: JSON.stringify(window.AB_STORE ? window.AB_STORE.exportOne(p) : p, null, 2) }];
      var folder = slug(cfg.name) + "/";
      return zip(files.map(function (f) { return { name: folder + f.name, data: f.data }; }));
    });
  }

  window.AB_GEN = { version: GEN_VERSION, loadRuntime: loadRuntime, html: html, spec: spec, pwaZip: pwaZip, zip: zip, crc32: crc32, config: config, slug: slug, ink: ink, validHex: validHex, stack: stack, catOf: catOf, featName: featName, iconSvg: iconSvg };
})();
