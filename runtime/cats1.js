/* ===== Category templates, part 1 ===== */
(function () {
  "use strict";
  var A = window.A, cfg = A.cfg, esc = A.esc;
  A.CATS = A.CATS || {};

  /* ======================= GAMES: Snake ======================= */
  var game = null;
  A.CATS.games = {
    version: 1,
    seed: function (s) {
      var names = ["Nova", "Jax", "Mira", "Kai", "Zoe", "Leo"];
      return { scores: s ? names.map(function (n, i) { return { name: n, score: 42 - i * 6 + Math.floor(Math.random() * 4), ts: Date.now() - i * 86400000 }; }) : [], best: 0, games: 0, speed: "Normal" };
    },
    tabs: [
      { id: "play", label: "Play", icon: "gamepad-2", sub: "Arrow keys, WASD, swipe or the pad below.", render: function (el) {
        var d = A.db;
        el.innerHTML = '<div class="card game-card"><div class="row between"><div><div class="tiny muted">Score</div><div class="big" id="g-score">0</div></div><div class="center"><div class="tiny muted">Level</div><div class="big" id="g-level">1</div></div><div class="right"><div class="tiny muted">Best</div><div class="big" id="g-best">' + d.best + '</div></div></div>' +
          '<div class="canvas-wrap"><canvas id="g-canvas" width="400" height="400" aria-label="Game board" tabindex="0"></canvas><div class="overlay" id="g-over"><h3 id="g-msg">Ready?</h3><p class="muted" id="g-sub">Eat the glowing dots, avoid the walls and your tail.</p><button class="btn primary" data-act="gStart">' + A.icon("play", 18) + ' Play</button></div></div>' +
          '<div class="row between wrap gap"><div class="seg" role="group" aria-label="Speed">' + ["Chill", "Normal", "Turbo"].map(function (s) { return '<button class="' + (d.speed === s ? "on" : "") + '" data-act="gSpeed" data-v="' + s + '">' + s + '</button>'; }).join("") + '</div><button class="btn ghost sm" data-act="gPause">' + A.icon("pause", 16) + ' Pause</button></div>' +
          '<div class="dpad"><button data-act="gDir" data-d="up" aria-label="Up">▲</button><button data-act="gDir" data-d="left" aria-label="Left">◀</button><button data-act="gDir" data-d="right" aria-label="Right">▶</button><button data-act="gDir" data-d="down" aria-label="Down">▼</button></div></div>' ;
        setupGame();
      } },
      { id: "scores", label: "Leaderboard", short: "Scores", icon: "trophy", render: function (el) {
        var s = A.db.scores.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 20);
        el.innerHTML = '<div class="stats3"><div class="stat"><b>' + A.db.best + '</b><span>Your best</span></div><div class="stat"><b>' + A.db.games + '</b><span>Games played</span></div><div class="stat"><b>' + s.length + '</b><span>Scores</span></div></div>' +
          (s.length ? '<ol class="list ranked">' + s.map(function (r, i) { return '<li class="item"><span class="rank">' + (i + 1) + '</span><div class="grow"><b>' + esc(r.name) + '</b><div class="tiny muted">' + A.ago(r.ts) + '</div></div><b>' + r.score + '</b></li>'; }).join("") + '</ol>' : A.empty("trophy", "No scores yet", "Play a round to get on the board."));
      } }
    ],
    search: function (q) { return A.db.scores.filter(function (s) { return s.name.toLowerCase().indexOf(q) >= 0; }).map(function (s) { return { title: s.name, sub: s.score + " points", to: "scores" }; }); },
    stats: function () { return [["Best score", A.db.best], ["Games played", A.db.games], ["Leaderboard entries", A.db.scores.length]]; }
  };
  function setupGame() {
    if (game && game.timer) clearInterval(game.timer);
    var c = document.getElementById("g-canvas"), ctx = c.getContext("2d"), N = 20, S = c.width / N;
    var brand = getComputedStyle(document.documentElement).getPropertyValue("--brand").trim() || "#0F9D8F";
    game = { snake: [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: { x: 14, y: 10 }, score: 0, running: false, timer: null };
    function place() { do { game.food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; } while (game.snake.some(function (p) { return p.x === game.food.x && p.y === game.food.y; })); }
    function draw() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.fillStyle = dark ? "#111318" : "#F3F5F8"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = dark ? "#1A1D24" : "#E8ECF1";
      for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) if ((i + j) % 2) ctx.fillRect(i * S, j * S, S, S);
      ctx.fillStyle = "#F59E0B"; ctx.beginPath(); ctx.arc(game.food.x * S + S / 2, game.food.y * S + S / 2, S * 0.36, 0, 7); ctx.fill();
      game.snake.forEach(function (p, i) { ctx.fillStyle = brand; ctx.globalAlpha = i === 0 ? 1 : Math.max(0.45, 1 - i * 0.03); var r = 5; var x = p.x * S + 1, y = p.y * S + 1, w = S - 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + w, r); ctx.arcTo(x + w, y + w, x, y + w, r); ctx.arcTo(x, y + w, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.fill(); });
      ctx.globalAlpha = 1;
    }
    function level() { return 1 + Math.floor(game.score / 5); }
    function interval() { var base = { Chill: 170, Normal: 120, Turbo: 80 }[A.db.speed] || 120; return Math.max(50, base - (level() - 1) * 8); }
    function tick() {
      game.dir = game.next;
      var h = { x: game.snake[0].x + game.dir.x, y: game.snake[0].y + game.dir.y };
      if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || game.snake.some(function (p) { return p.x === h.x && p.y === h.y; })) return over();
      game.snake.unshift(h);
      if (h.x === game.food.x && h.y === game.food.y) {
        game.score++; place(); var lv = level();
        document.getElementById("g-score").textContent = game.score; document.getElementById("g-level").textContent = lv;
        if (game.score % 5 === 0) { clearInterval(game.timer); game.timer = setInterval(tick, interval()); }
      } else game.snake.pop();
      draw();
    }
    function over() {
      clearInterval(game.timer); game.running = false; A.db.games++;
      var best = game.score > A.db.best; if (best) A.db.best = game.score;
      var name = (A.state.user && A.state.user.name) || (A.store.get("profile", {}) || {}).name || "You";
      if (game.score > 0) A.db.scores.push({ name: name, score: game.score, ts: Date.now() });
      A.save(); A.track("game");
      document.getElementById("g-best").textContent = A.db.best;
      var o = document.getElementById("g-over"); o.classList.remove("hide");
      document.getElementById("g-msg").textContent = best && game.score ? "New best: " + game.score + "!" : "Game over: " + game.score;
      document.getElementById("g-sub").textContent = "Level " + level() + " reached. Tap play to go again.";
      if (best && game.score) A.notify("New high score!", "You scored " + game.score + " in " + cfg.name + ".");
    }
    game.start = function () {
      game.snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }]; game.dir = game.next = { x: 1, y: 0 }; game.score = 0; place();
      document.getElementById("g-score").textContent = 0; document.getElementById("g-level").textContent = 1;
      document.getElementById("g-over").classList.add("hide"); game.running = true; clearInterval(game.timer); game.timer = setInterval(tick, interval()); c.focus(); draw();
    };
    game.pause = function () { clearInterval(game.timer); game.running = false; };
    game.resume = function () { if (game.running) return; game.running = true; clearInterval(game.timer); game.timer = setInterval(tick, interval()); c.focus(); };
    game.turn = function (d) { var m = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d]; if (!m) return; if (m.x === -game.dir.x && m.y === -game.dir.y) return; game.next = m; };
    var sx, sy; c.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    c.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) < 15 && Math.abs(dy) < 15) return; game.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")); });
    A._cleanup = function () { clearInterval(game.timer); game.running = false; };
    draw();
  }
  document.addEventListener("keydown", function (e) {
    if (!game || !document.getElementById("g-canvas")) return;
    var k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" }[e.key];
    if (k && game.running) { e.preventDefault(); game.turn(k); }
    if ((e.key === " " || e.key === "Enter") && !game.running && document.activeElement && document.activeElement.id === "g-canvas") { e.preventDefault(); game.start(); }
  });
  A.acts.gStart = function () { game && game.start(); };
  A.acts.gDir = function (el) { game && game.turn(el.getAttribute("data-d")); };
  A.acts.gPause = function (el) {
    if (!game) return;
    var over = !document.getElementById("g-over").classList.contains("hide");
    if (game.running) { game.pause(); el.innerHTML = A.icon("play", 16) + " Resume"; }
    else if (!over) { game.resume(); el.innerHTML = A.icon("pause", 16) + " Pause"; }
  };
  A.acts.gSpeed = function (el) { A.db.speed = el.getAttribute("data-v"); A.save(); A.refresh(); };

  /* ======================= CASINO (play money only) ======================= */
  var SYM = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣"], PAY = { "🍒": 3, "🍋": 4, "🔔": 6, "⭐": 10, "💎": 20, "7️⃣": 50 };
  var PLAY_BANNER = '<div class="playmoney" role="note">' + "PLAY MONEY ONLY · Credits have no cash value · No real-money gambling · 19+" + '</div>';
  function credits() { return '<div class="credits">' + A.icon("coins", 18) + ' <b id="cr">' + A.db.credits.toLocaleString() + '</b> credits</div>'; }
  function refill() { var t = A.today(); if (A.db.lastRefill !== t) { A.db.lastRefill = t; A.db.credits += 500; A.save(); A.toast("Daily bonus: +500 free play credits"); } }
  function hist(game, bet, win, detail) { A.db.history.unshift({ game: game, bet: bet, win: win, detail: detail, ts: Date.now() }); A.db.history = A.db.history.slice(0, 100); A.db.credits += win - bet; A.save(); A.track("play"); }
  A.CATS.casino = {
    version: 1,
    seed: function (s) { return { credits: 1000, lastRefill: A.today(), bet: 25, history: s ? [{ game: "Slots", bet: 25, win: 100, detail: "🔔 🔔 🔔", ts: Date.now() - 3600e3 }, { game: "Roulette", bet: 50, win: 0, detail: "Red, landed 17 Black", ts: Date.now() - 7200e3 }] : [] }; },
    tabs: [
      { id: "slots", label: "Slots", icon: "dice-5", render: function (el) {
        refill(); var d = A.db;
        el.innerHTML = PLAY_BANNER + '<div class="card casino"><div class="row between">' + credits() + '<span class="tiny muted">Choose your bet</span></div>' +
          '<div class="reels" aria-live="polite"><div class="reel" id="r0">7️⃣</div><div class="reel" id="r1">💎</div><div class="reel" id="r2">⭐</div></div>' +
          '<div class="seg center" role="group" aria-label="Bet">' + [10, 25, 50, 100].map(function (b) { return '<button class="' + (d.bet === b ? "on" : "") + '" data-act="cBet" data-v="' + b + '">' + b + '</button>'; }).join("") + '</div>' +
          '<button class="btn primary block lg" id="spin" data-act="cSpin">Spin for ' + d.bet + ' credits</button><p class="center muted" id="s-res">Three of a kind wins big. Two cherries pay 2x.</p></div>' +
          '<div class="card"><h4>Paytable</h4><div class="paytable">' + SYM.map(function (x) { return '<div>' + x + x + x + ' <b>' + PAY[x] + 'x</b></div>'; }).join("") + '<div>🍒🍒 any <b>2x</b></div></div></div>';
      } },
      { id: "roulette", label: "Roulette", icon: "circle", render: function (el) {
        refill(); var d = A.db;
        el.innerHTML = PLAY_BANNER + '<div class="card casino"><div class="row between">' + credits() + '<span class="tiny muted">Bet ' + d.bet + '</span></div>' +
          '<div class="wheel" id="wheel"><span id="wn">0</span></div><p class="center muted" id="w-res">Pick a bet. Red/Black/Odd/Even pay 2x, Green 0 pays 35x.</p>' +
          '<div class="betgrid">' + [["red", "Red"], ["black", "Black"], ["odd", "Odd"], ["even", "Even"], ["low", "1 to 18"], ["high", "19 to 36"], ["zero", "Green 0"]].map(function (b) { return '<button class="btn ghost bet-' + b[0] + '" data-act="cRoul" data-v="' + b[0] + '">' + b[1] + '</button>'; }).join("") + '</div></div>';
      } },
      { id: "history", label: "History", icon: "clock", render: function (el) {
        var h = A.db.history; var net = h.reduce(function (a, x) { return a + x.win - x.bet; }, 0);
        el.innerHTML = PLAY_BANNER + '<div class="stats3"><div class="stat"><b>' + A.db.credits.toLocaleString() + '</b><span>Credits</span></div><div class="stat"><b>' + h.length + '</b><span>Rounds</span></div><div class="stat"><b>' + (net >= 0 ? "+" : "") + net + '</b><span>Net credits</span></div></div>' +
          (h.length ? '<ul class="list">' + h.map(function (x) { return '<li class="item"><div class="grow"><b>' + esc(x.game) + '</b> <span class="muted">' + esc(x.detail) + '</span><div class="tiny muted">' + A.ago(x.ts) + '</div></div><b class="' + (x.win > 0 ? "pos" : "neg") + '">' + (x.win > 0 ? "+" + (x.win - x.bet) : "-" + x.bet) + '</b></li>'; }).join("") + '</ul>' : A.empty("clock", "No rounds yet", "Your play history shows up here.")) +
          '<button class="btn ghost" data-act="cReset">' + A.icon("rotate-ccw", 16) + ' Reset to 1,000 credits</button>';
      } }
    ],
    search: function (q) { return A.db.history.filter(function (h) { return (h.game + h.detail).toLowerCase().indexOf(q) >= 0; }).slice(0, 10).map(function (h) { return { title: h.game + ": " + h.detail, sub: A.ago(h.ts), to: "history" }; }); },
    stats: function () { return [["Credits", A.db.credits], ["Rounds played", A.db.history.length], ["Biggest win", A.db.history.reduce(function (m, x) { return Math.max(m, x.win); }, 0)]]; }
  };
  A.acts.cBet = function (el) { A.db.bet = +el.getAttribute("data-v"); A.save(); A.refresh(); };
  A.acts.cReset = function () { A.db.credits = 1000; A.save(); A.toast("Credits reset to 1,000 (play money)"); A.refresh(); };
  A.acts.cSpin = function (btn) {
    var d = A.db; if (d.credits < d.bet) return A.toast("Not enough play credits. Come back tomorrow for a free bonus or reset in History.");
    btn.disabled = true; var n = 0, res = [];
    var weights = ["🍒", "🍒", "🍒", "🍋", "🍋", "🍋", "🔔", "🔔", "⭐", "⭐", "💎", "7️⃣"];
    var iv = setInterval(function () { for (var i = 0; i < 3; i++) { var r = document.getElementById("r" + i); if (r) r.textContent = A.pick(SYM); } if (++n > 14) { clearInterval(iv); finish(); } }, 70);
    function finish() {
      for (var i = 0; i < 3; i++) { res[i] = A.pick(weights); var r = document.getElementById("r" + i); if (r) { r.textContent = res[i]; r.classList.add("pop"); } }
      var win = 0; if (res[0] === res[1] && res[1] === res[2]) win = d.bet * PAY[res[0]]; else if (res.filter(function (x) { return x === "🍒"; }).length >= 2) win = d.bet * 2;
      hist("Slots", d.bet, win, res.join(" "));
      var o = document.getElementById("s-res"); if (o) o.innerHTML = win ? '<b class="pos">You won ' + win + ' credits!</b>' : "No win this time.";
      var c = document.getElementById("cr"); if (c) c.textContent = d.credits.toLocaleString();
      btn.disabled = false;
      if (win >= d.bet * 10) A.notify("Big win!", "You won " + win + " play credits on the slots.");
    }
  };
  var REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  A.acts.cRoul = function (el) {
    var d = A.db, bet = el.getAttribute("data-v"); if (d.credits < d.bet) return A.toast("Not enough play credits.");
    document.querySelectorAll(".betgrid button").forEach(function (b) { b.disabled = true; });
    var w = document.getElementById("wheel"); w.classList.add("spin"); var n = 0;
    var iv = setInterval(function () { var wn = document.getElementById("wn"); if (wn) wn.textContent = Math.floor(Math.random() * 37); if (++n > 18) { clearInterval(iv); done(); } }, 60);
    function done() {
      var x = Math.floor(Math.random() * 37), col = x === 0 ? "green" : REDS.indexOf(x) >= 0 ? "red" : "black";
      var ok = { red: col === "red", black: col === "black", odd: x && x % 2 === 1, even: x && x % 2 === 0, low: x >= 1 && x <= 18, high: x >= 19, zero: x === 0 }[bet];
      var win = ok ? d.bet * (bet === "zero" ? 36 : 2) : 0;
      hist("Roulette", d.bet, win, el.textContent + ", landed " + x + " " + col);
      if (!document.getElementById("wheel")) return;
      w.className = "wheel " + col; document.getElementById("wn").textContent = x;
      document.getElementById("w-res").innerHTML = win ? '<b class="pos">' + x + ' ' + col + ': you won ' + win + ' credits!</b>' : x + " " + col + ": no win.";
      document.getElementById("cr").textContent = d.credits.toLocaleString();
      document.querySelectorAll(".betgrid button").forEach(function (b) { b.disabled = false; });
    }
  };

  /* ======================= ENTERTAINMENT: media catalog ======================= */
  var MEDIA = [
    ["The Last Lighthouse", "Movie", 2024, "Drama", 4.6, "118 min", "A keeper on a remote island uncovers a decades-old signal.", "🌊"],
    ["Neon Alley", "Show", 2025, "Thriller", 4.4, "2 seasons", "A courier in a rain-soaked city delivers more than packages.", "🌃"],
    ["Small Talk, Big Ideas", "Podcast", 2026, "Science", 4.7, "48 min", "Weekly conversations with curious minds.", "🎙️"],
    ["Mountain Mile", "Movie", 2023, "Adventure", 4.2, "104 min", "Three friends race the season's last snowstorm.", "🏔️"],
    ["Kitchen Confidential Live", "Show", 2025, "Reality", 3.9, "1 season", "Home cooks compete in a pop-up restaurant.", "🍳"],
    ["Orbit", "Movie", 2026, "Sci-Fi", 4.8, "131 min", "The first crew to winter on the Moon.", "🚀"],
    ["The Laugh Track", "Podcast", 2024, "Comedy", 4.3, "35 min", "Comedians tell the story behind their best joke.", "😂"],
    ["Paper Hearts", "Movie", 2022, "Romance", 4.0, "97 min", "Two rival bookshop owners on the same street.", "📚"],
    ["Wild Pacific", "Show", 2024, "Documentary", 4.9, "6 episodes", "The coast from orcas to old-growth forests.", "🐋"],
    ["Midnight Arcade", "Show", 2026, "Comedy", 4.1, "1 season", "Friends run a failing retro arcade.", "🕹️"]
  ];
  A.CATS.entertainment = {
    version: 1,
    seed: function (s) { return { filter: "All", items: (s ? MEDIA : MEDIA.slice(0, 3)).map(function (m, i) { return { id: A.uid(), title: m[0], type: m[1], year: m[2], genre: m[3], rating: m[4], length: m[5], desc: m[6], emoji: m[7], watch: s && i % 3 === 0, seen: s && i % 4 === 1, mine: 0 }; }) }; },
    tabs: [
      { id: "discover", label: "Discover", icon: "clapperboard", render: function (el) {
        var d = A.db, f = d.filter;
        var list = d.items.filter(function (x) { return f === "All" || x.type === f; });
        el.innerHTML = '<div class="chips">' + ["All", "Movie", "Show", "Podcast"].map(function (t) { return '<button class="chip' + (f === t ? " on" : "") + '" data-act="eFilter" data-v="' + t + '">' + (t === "All" ? "All" : t + "s") + '</button>'; }).join("") + '<button class="chip add" data-act="eAdd">' + A.icon("plus", 16) + ' Add</button></div>' +
          '<div class="media-grid">' + list.map(mediaCard).join("") + '</div>';
      } },
      { id: "watchlist", label: "Watchlist", icon: "bookmark", render: function (el) {
        var w = A.db.items.filter(function (x) { return x.watch; }), s = A.db.items.filter(function (x) { return x.seen; });
        el.innerHTML = '<h4>Up next (' + w.length + ')</h4>' + (w.length ? '<div class="media-grid">' + w.map(mediaCard).join("") + '</div>' : A.empty("bookmark", "Your watchlist is empty", "Tap a title in Discover to save it.")) +
          '<h4>Watched (' + s.length + ')</h4>' + (s.length ? '<ul class="list">' + s.map(function (x) { return '<li class="item" data-act="eOpen" data-id="' + x.id + '"><span class="emoji">' + x.emoji + '</span><div class="grow"><b>' + esc(x.title) + '</b><div class="tiny muted">' + esc(x.type + " · " + x.genre) + '</div></div>' + (x.mine ? '<span>' + "★".repeat(x.mine) + '</span>' : '<span class="muted tiny">Rate</span>') + '</li>'; }).join("") + '</ul>' : '<p class="muted">Nothing marked as watched yet.</p>');
      } }
    ],
    search: function (q) { return A.db.items.filter(function (x) { return (x.title + x.genre + x.type).toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { title: x.title, sub: x.type + " · " + x.genre, to: "discover", act: "eOpen", id: x.id }; }); },
    stats: function () { var d = A.db.items; return [["Titles", d.length], ["On watchlist", d.filter(function (x) { return x.watch; }).length], ["Watched", d.filter(function (x) { return x.seen; }).length]]; }
  };
  function mediaCard(x) { return '<button class="media" data-act="eOpen" data-id="' + x.id + '"><div class="poster"><span>' + x.emoji + '</span>' + (x.watch ? '<i class="flag">' + A.icon("bookmark", 14) + '</i>' : "") + '</div><b>' + esc(x.title) + '</b><span class="tiny muted">' + esc(x.type + " · " + x.year) + ' · ★ ' + x.rating + '</span></button>'; }
  A.acts.eFilter = function (el) { A.db.filter = el.getAttribute("data-v"); A.save(); A.refresh(); };
  A.acts.eOpen = function (el) {
    var x = A.db.items.filter(function (i) { return i.id === el.getAttribute("data-id"); })[0]; if (!x) return;
    A.sheet(x.title, '<div class="detail-hero">' + x.emoji + '</div><p class="muted">' + esc(x.type + " · " + x.genre + " · " + x.year + " · " + x.length) + ' · ★ ' + x.rating + '</p><p>' + esc(x.desc) + '</p>' +
      '<div class="field"><span>Your rating</span><div class="stars">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-act="eRate" data-id="' + x.id + '" data-v="' + n + '" aria-label="' + n + ' stars" class="' + (x.mine >= n ? "on" : "") + '">★</button>'; }).join("") + '</div></div>' +
      '<div class="row gap wrap"><button class="btn primary" data-act="eWatch" data-id="' + x.id + '">' + A.icon("bookmark", 16) + (x.watch ? " Remove from watchlist" : " Add to watchlist") + '</button><button class="btn ghost" data-act="eSeen" data-id="' + x.id + '">' + A.icon("check", 16) + (x.seen ? " Mark unwatched" : " Mark watched") + '</button>' + (A.has("sharing") ? '<button class="btn ghost" data-act="shareText" data-text="' + esc("Watch " + x.title + " on " + cfg.name) + '">' + A.icon("share-2", 16) + ' Share</button>' : "") + '</div>');
  };
  function findItem(id) { return A.db.items.filter(function (i) { return i.id === id; })[0]; }
  A.acts.eRate = function (el) { var x = findItem(el.getAttribute("data-id")); x.mine = +el.getAttribute("data-v"); x.seen = true; A.save(); A.track("rate"); A.acts.eOpen(el); A.renderScreenOnly(); };
  A.acts.eWatch = function (el) { var x = findItem(el.getAttribute("data-id")); x.watch = !x.watch; A.save(); A.toast(x.watch ? "Added to watchlist" : "Removed from watchlist"); A.acts.eOpen(el); A.renderScreenOnly(); };
  A.acts.eSeen = function (el) { var x = findItem(el.getAttribute("data-id")); x.seen = !x.seen; if (x.seen) x.watch = false; A.save(); A.acts.eOpen(el); A.renderScreenOnly(); };
  A.acts.eAdd = function () {
    A.sheet("Add a title", '<form data-form="eAdd" class="stack"><label class="field"><span>Title</span><input name="title" required maxlength="80"></label><div class="row gap"><label class="field grow"><span>Type</span><select name="type"><option>Movie</option><option>Show</option><option>Podcast</option></select></label><label class="field grow"><span>Genre</span><input name="genre" value="Drama"></label></div><label class="field"><span>Description</span><textarea name="desc" rows="2"></textarea></label><button class="btn primary block">Add title</button></form>');
  };
  A.forms.eAdd = function (f) { A.db.items.unshift({ id: A.uid(), title: f.title, type: f.type, year: new Date().getFullYear(), genre: f.genre || "Other", rating: 4.0, length: "", desc: f.desc, emoji: { Movie: "🎬", Show: "📺", Podcast: "🎧" }[f.type], watch: true, seen: false, mine: 0 }); A.save(); A.closeSheet(); A.toast("Added to your watchlist"); A.refresh(); };

  /* ======================= HEALTH: habits, water, mood ======================= */
  var MOODS = ["😞", "😕", "😐", "🙂", "😄"];
  A.CATS.health = {
    version: 1,
    seed: function (s) {
      var t = A.today(), hs = [["Morning stretch", "🧘"], ["Walk 8,000 steps", "🚶"], ["No screens after 10pm", "🌙"], ["Eat a vegetable with lunch", "🥗"], ["Read 10 pages", "📖"]];
      var habits = (s ? hs : hs.slice(0, 2)).map(function (h, i) { var done = {}; if (s) for (var k = 1; k < 14; k++) if ((k + i) % 3) done[A.addDays(t, -k)] = 1; return { id: A.uid(), name: h[0], emoji: h[1], done: done }; });
      var water = {}, mood = {}; if (s) for (var k = 1; k < 10; k++) { water[A.addDays(t, -k)] = 4 + (k % 5); mood[A.addDays(t, -k)] = { v: 2 + (k % 3), note: ["Slept well", "Busy day", "Great workout", ""][k % 4] }; }
      return { habits: habits, water: water, mood: mood, goal: 8 };
    },
    tabs: [
      { id: "today", label: "Today", icon: "sun", render: function (el) {
        var d = A.db, t = A.today(), w = d.water[t] || 0, m = d.mood[t];
        var doneN = d.habits.filter(function (h) { return h.done[t]; }).length;
        el.innerHTML = '<div class="ring-card card"><div class="ring" style="--p:' + (d.habits.length ? doneN / d.habits.length * 100 : 0) + '"><b>' + doneN + '/' + d.habits.length + '</b><span>habits</span></div><div><h4>' + (doneN === d.habits.length && doneN ? "Perfect day! 🎉" : "Keep going") + '</h4><p class="muted">' + new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + '</p></div></div>' +
          '<ul class="list">' + d.habits.map(function (h) { return '<li class="item check' + (h.done[t] ? " done" : "") + '" data-act="hToggle" data-id="' + h.id + '" role="checkbox" aria-checked="' + !!h.done[t] + '" tabindex="0"><span class="box">' + A.icon("check", 16) + '</span><span class="emoji">' + h.emoji + '</span><div class="grow"><b>' + esc(h.name) + '</b><div class="tiny muted">' + A.icon("flame", 12) + ' ' + streak(h) + ' day streak</div></div></li>'; }).join("") + '</ul>' +
          '<div class="card"><div class="row between"><h4>' + A.icon("droplet", 18) + ' Water</h4><span class="muted">' + w + ' / ' + d.goal + ' glasses</span></div><div class="glasses">' + Array.from({ length: d.goal }).map(function (_, i) { return '<span class="' + (i < w ? "on" : "") + '">💧</span>'; }).join("") + '</div><div class="row gap"><button class="btn ghost" data-act="hWater" data-v="-1" aria-label="Remove a glass">' + A.icon("minus", 16) + '</button><button class="btn primary grow" data-act="hWater" data-v="1">' + A.icon("plus", 16) + ' Add a glass</button></div></div>' +
          '<div class="card"><h4>How are you feeling?</h4><div class="moods">' + MOODS.map(function (e, i) { return '<button class="' + (m && m.v === i ? "on" : "") + '" data-act="hMood" data-v="' + i + '" aria-label="Mood ' + (i + 1) + ' of 5">' + e + '</button>'; }).join("") + '</div></div>';
      } },
      { id: "habits", label: "Habits", icon: "list-todo", render: function (el) {
        var d = A.db, t = A.today(), days = [6, 5, 4, 3, 2, 1, 0].map(function (k) { return A.addDays(t, -k); });
        el.innerHTML = '<form data-form="hAdd" class="row gap"><input name="name" required placeholder="New habit, e.g. Meditate 5 minutes" aria-label="New habit" class="grow"><button class="btn primary">' + A.icon("plus", 16) + ' Add</button></form>' +
          '<div class="card"><div class="week-head"><span></span>' + days.map(function (x) { return '<span>' + new Date(x + "T12:00").toLocaleDateString(undefined, { weekday: "narrow" }) + '</span>'; }).join("") + '<span></span></div>' + d.habits.map(function (h) { return '<div class="week-row"><span class="ellipsis">' + h.emoji + ' ' + esc(h.name) + '</span>' + days.map(function (x) { return '<span class="cell' + (h.done[x] ? " on" : "") + '" title="' + x + '"></span>'; }).join("") + '<button class="icon-btn sm" data-act="hDel" data-id="' + h.id + '" aria-label="Delete habit">' + A.icon("trash-2", 16) + '</button></div>'; }).join("") + (d.habits.length ? "" : '<p class="muted">Add your first habit above.</p>') + '</div>';
      } },
      { id: "mood", label: "Mood log", short: "Mood", icon: "smile", render: function (el) {
        var d = A.db, keys = Object.keys(d.mood).sort().reverse();
        var last7 = [6, 5, 4, 3, 2, 1, 0].map(function (k) { var x = A.addDays(A.today(), -k); return { l: new Date(x + "T12:00").toLocaleDateString(undefined, { weekday: "short" }), v: d.water[x] || 0, hi: k === 0 }; });
        el.innerHTML = '<div class="card"><h4>Water this week</h4>' + A.bars(last7, { label: "Glasses of water per day" }) + '</div>' +
          (keys.length ? '<ul class="list">' + keys.map(function (k) { return '<li class="item"><span class="emoji">' + MOODS[d.mood[k].v] + '</span><div class="grow"><b>' + A.niceDate(k) + '</b><div class="tiny muted">' + esc(d.mood[k].note || "No note") + '</div></div></li>'; }).join("") + '</ul>' : A.empty("smile", "No moods logged", "Log how you feel on the Today tab."));
      } }
    ],
    search: function (q) { return A.db.habits.filter(function (h) { return h.name.toLowerCase().indexOf(q) >= 0; }).map(function (h) { return { title: h.emoji + " " + h.name, sub: streak(h) + " day streak", to: "habits" }; }); },
    stats: function () { var t = A.today(); return [["Habits", A.db.habits.length], ["Done today", A.db.habits.filter(function (h) { return h.done[t]; }).length], ["Best streak", A.db.habits.reduce(function (m, h) { return Math.max(m, streak(h)); }, 0)]]; }
  };
  function streak(h) { var n = 0, d = A.today(); if (!h.done[d]) d = A.addDays(d, -1); while (h.done[d]) { n++; d = A.addDays(d, -1); } return n; }
  A.acts.hToggle = function (el) { var h = A.db.habits.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0], t = A.today(); if (h.done[t]) delete h.done[t]; else { h.done[t] = 1; A.track("habit"); } A.save(); A.refresh(); if (A.db.habits.every(function (x) { return x.done[t]; })) A.notify("All habits done today", "That's a perfect day. Keep the streak alive!"); };
  A.acts.hWater = function (el) { var t = A.today(); A.db.water[t] = Math.max(0, Math.min(A.db.goal, (A.db.water[t] || 0) + (+el.getAttribute("data-v")))); A.save(); A.refresh(); };
  A.acts.hMood = function (el) { var v = +el.getAttribute("data-v"); A.sheet("Add a note?", '<form data-form="hMood" class="stack"><div class="detail-hero">' + MOODS[v] + '</div><input type="hidden" name="v" value="' + v + '"><label class="field"><span>What\'s on your mind? (optional)</span><input name="note" maxlength="120"></label><button class="btn primary block">Save mood</button></form>'); };
  A.forms.hMood = function (f) { A.db.mood[A.today()] = { v: +f.v, note: f.note }; A.save(); A.closeSheet(); A.toast("Mood saved"); A.refresh(); };
  A.forms.hAdd = function (f) { A.db.habits.push({ id: A.uid(), name: f.name, emoji: A.pick(["✨", "🎯", "💪", "🧠", "🌿"]), done: {} }); A.save(); A.refresh(); };
  A.acts.hDel = function (el) { A.confirm("Delete this habit and its history?", function () { A.db.habits = A.db.habits.filter(function (x) { return x.id !== el.getAttribute("data-id"); }); A.save(); A.refresh(); }); };

  /* ======================= EDUCATION: quizzes + flashcards ======================= */
  var DECKS = [
    { name: "Space & Science", emoji: "🔭", qs: [["Which planet is known as the Red Planet?", ["Venus", "Mars", "Jupiter", "Mercury"], 1], ["What gas do plants absorb from the air?", ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"], 2], ["How many bones are in the adult human body?", ["206", "186", "226", "301"], 0], ["What is H2O more commonly called?", ["Salt", "Hydrogen", "Water", "Ozone"], 2], ["Which is the largest planet in our solar system?", ["Saturn", "Earth", "Neptune", "Jupiter"], 3]] },
    { name: "World Geography", emoji: "🌍", qs: [["What is the capital of Canada?", ["Toronto", "Ottawa", "Vancouver", "Montreal"], 1], ["Which is the longest river in the world?", ["Amazon", "Nile", "Yangtze", "Mississippi"], 1], ["Mount Everest sits on the border of Nepal and which country?", ["India", "China", "Bhutan", "Pakistan"], 1], ["Which ocean is the largest?", ["Atlantic", "Indian", "Arctic", "Pacific"], 3], ["Which country has the most natural lakes?", ["Canada", "Russia", "Finland", "USA"], 0]] },
    { name: "History Highlights", emoji: "🏛️", qs: [["In which year did humans first land on the Moon?", ["1965", "1969", "1972", "1959"], 1], ["Who painted the Mona Lisa?", ["Michelangelo", "Raphael", "Leonardo da Vinci", "Donatello"], 2], ["The pyramids of Giza are in which country?", ["Mexico", "Peru", "Egypt", "Sudan"], 2], ["Which empire built the Colosseum?", ["Greek", "Roman", "Ottoman", "Persian"], 1]] }
  ];
  var quiz = null;
  A.CATS.education = {
    version: 1,
    seed: function (s) { return { decks: (s ? DECKS : DECKS.slice(0, 1)).map(function (d) { return { id: A.uid(), name: d.name, emoji: d.emoji, qs: d.qs.map(function (q) { return { q: q[0], o: q[1], a: q[2] }; }) }; }), results: s ? [{ deck: "World Geography", score: 4, total: 5, ts: Date.now() - 86400e3 }, { deck: "Space & Science", score: 3, total: 5, ts: Date.now() - 2 * 86400e3 }] : [] }; },
    tabs: [
      { id: "quizzes", label: "Quizzes", icon: "graduation-cap", render: function (el) {
        if (quiz) return renderQuiz(el);
        el.innerHTML = '<div class="deck-grid">' + A.db.decks.map(function (d) { var best = A.db.results.filter(function (r) { return r.deck === d.name; }).reduce(function (m, r) { return Math.max(m, Math.round(r.score / r.total * 100)); }, -1); return '<div class="card deck"><div class="deck-emoji">' + d.emoji + '</div><h4>' + esc(d.name) + '</h4><p class="tiny muted">' + d.qs.length + ' questions' + (best >= 0 ? " · best " + best + "%" : "") + '</p><div class="row gap"><button class="btn primary sm" data-act="qStart" data-id="' + d.id + '">' + A.icon("play", 14) + ' Start</button><button class="btn ghost sm" data-act="qAddQ" data-id="' + d.id + '">' + A.icon("plus", 14) + ' Question</button></div></div>'; }).join("") +
          '<button class="card deck add" data-act="qNewDeck">' + A.icon("plus", 28) + '<b>New quiz</b></button></div>';
      } },
      { id: "flashcards", label: "Flashcards", short: "Cards", icon: "layers", render: function (el) {
        var all = []; A.db.decks.forEach(function (d) { d.qs.forEach(function (q) { all.push({ d: d, q: q }); }); });
        if (!all.length) { el.innerHTML = A.empty("layers", "No cards yet", "Add questions to a quiz to study them here."); return; }
        var i = (A.state.fc || 0) % all.length, c = all[i];
        el.innerHTML = '<p class="muted center">' + c.d.emoji + ' ' + esc(c.d.name) + ' · card ' + (i + 1) + ' of ' + all.length + '</p><button class="flashcard" data-act="qFlip" aria-label="Flip card"><div class="fc-inner"><div class="fc front">' + esc(c.q.q) + '<span class="tiny muted">Tap to reveal</span></div><div class="fc back">' + esc(c.q.o[c.q.a]) + '</div></div></button><div class="row gap center"><button class="btn ghost" data-act="qCard" data-v="-1">' + A.icon("chevron-left", 16) + ' Prev</button><button class="btn primary" data-act="qCard" data-v="1">Next ' + A.icon("chevron-right", 16) + '</button></div>';
      } },
      { id: "results", label: "Results", icon: "trophy", render: function (el) {
        var r = A.db.results;
        el.innerHTML = r.length ? '<ul class="list">' + r.map(function (x) { var p = Math.round(x.score / x.total * 100); return '<li class="item"><div class="grow"><b>' + esc(x.deck) + '</b><div class="tiny muted">' + A.ago(x.ts) + '</div></div><div class="meter"><i style="width:' + p + '%"></i></div><b>' + x.score + '/' + x.total + '</b></li>'; }).join("") + '</ul>' : A.empty("trophy", "No results yet", "Finish a quiz to see your scores.");
      } }
    ],
    search: function (q) { var out = []; A.db.decks.forEach(function (d) { if (d.name.toLowerCase().indexOf(q) >= 0) out.push({ title: d.emoji + " " + d.name, sub: d.qs.length + " questions", to: "quizzes" }); d.qs.forEach(function (x) { if (x.q.toLowerCase().indexOf(q) >= 0) out.push({ title: x.q, sub: d.name, to: "flashcards" }); }); }); return out; },
    stats: function () { var r = A.db.results; return [["Quizzes", A.db.decks.length], ["Attempts", r.length], ["Average", r.length ? Math.round(r.reduce(function (a, x) { return a + x.score / x.total; }, 0) / r.length * 100) + "%" : "–"]]; }
  };
  function renderQuiz(el) {
    var q = quiz.deck.qs[quiz.i];
    if (!q) {
      var p = Math.round(quiz.score / quiz.deck.qs.length * 100);
      el.innerHTML = '<div class="card center"><div class="detail-hero">' + (p >= 80 ? "🏆" : p >= 50 ? "👏" : "📚") + '</div><h3>You scored ' + quiz.score + ' / ' + quiz.deck.qs.length + '</h3><p class="muted">' + (p >= 80 ? "Outstanding!" : p >= 50 ? "Nice work, keep practising." : "Review the flashcards and try again.") + '</p><div class="row gap center"><button class="btn primary" data-act="qStart" data-id="' + quiz.deck.id + '">Try again</button><button class="btn ghost" data-act="qExit">All quizzes</button>' + (A.has("sharing") ? '<button class="btn ghost" data-act="shareText" data-text="' + esc("I scored " + quiz.score + "/" + quiz.deck.qs.length + " on " + quiz.deck.name + " in " + cfg.name + "!") + '">' + A.icon("share-2", 16) + ' Share</button>' : "") + '</div></div>';
      return;
    }
    el.innerHTML = '<div class="card"><div class="row between"><span class="muted">' + quiz.deck.emoji + ' ' + esc(quiz.deck.name) + '</span><span class="muted">' + (quiz.i + 1) + ' / ' + quiz.deck.qs.length + '</span></div><div class="meter"><i style="width:' + (quiz.i / quiz.deck.qs.length * 100) + '%"></i></div><h3 class="q">' + esc(q.q) + '</h3><div class="answers">' + q.o.map(function (o, i) { var cls = quiz.picked == null ? "" : i === q.a ? " right" : i === quiz.picked ? " wrong" : ""; return '<button class="answer' + cls + '" data-act="qPick" data-v="' + i + '"' + (quiz.picked != null ? " disabled" : "") + '>' + esc(o) + '</button>'; }).join("") + '</div>' + (quiz.picked != null ? '<button class="btn primary block" data-act="qNext">' + (quiz.i + 1 < quiz.deck.qs.length ? "Next question" : "See results") + '</button>' : '<button class="btn ghost sm" data-act="qExit">Quit quiz</button>') + '</div>';
  }
  A.acts.qStart = function (el) { var d = A.db.decks.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0]; if (!d.qs.length) return A.toast("Add a question first"); quiz = { deck: d, i: 0, score: 0, picked: null }; if (A.current !== "quizzes") A.go("quizzes"); else A.refresh(); };
  A.acts.qPick = function (el) { var q = quiz.deck.qs[quiz.i]; quiz.picked = +el.getAttribute("data-v"); if (quiz.picked === q.a) quiz.score++; A.refresh(); };
  A.acts.qNext = function () { quiz.i++; quiz.picked = null; if (quiz.i >= quiz.deck.qs.length) { A.db.results.unshift({ deck: quiz.deck.name, score: quiz.score, total: quiz.deck.qs.length, ts: Date.now() }); A.save(); A.track("quiz"); A.notify("Quiz complete", "You scored " + quiz.score + "/" + quiz.deck.qs.length + " on " + quiz.deck.name + ".", true); } A.refresh(); };
  A.acts.qExit = function () { quiz = null; A.refresh(); };
  A.acts.qFlip = function (el) { el.classList.toggle("flipped"); };
  A.acts.qCard = function (el) { A.state.fc = Math.max(0, (A.state.fc || 0) + (+el.getAttribute("data-v"))); A.saveState(); A.refresh(); };
  A.acts.qNewDeck = function () { A.sheet("New quiz", '<form data-form="qNewDeck" class="stack"><label class="field"><span>Quiz name</span><input name="name" required maxlength="40" placeholder="e.g. French Basics"></label><label class="field"><span>Emoji</span><input name="emoji" maxlength="4" value="🧠"></label><button class="btn primary block">Create quiz</button></form>'); };
  A.forms.qNewDeck = function (f) { A.db.decks.push({ id: A.uid(), name: f.name, emoji: f.emoji || "🧠", qs: [] }); A.save(); A.closeSheet(); A.refresh(); };
  A.acts.qAddQ = function (el) { A.sheet("Add a question", '<form data-form="qAddQ" class="stack"><input type="hidden" name="id" value="' + el.getAttribute("data-id") + '"><label class="field"><span>Question</span><input name="q" required></label>' + [0, 1, 2, 3].map(function (i) { return '<label class="field"><span>Answer ' + (i + 1) + (i === 0 ? " (correct)" : "") + '</span><input name="o' + i + '" required></label>'; }).join("") + '<button class="btn primary block">Save question</button></form>'); };
  A.forms.qAddQ = function (f) { var d = A.db.decks.filter(function (x) { return x.id === f.id; })[0]; var o = [f.o0, f.o1, f.o2, f.o3], idx = Math.floor(Math.random() * 4); var c = o.shift(); o.splice(idx, 0, c); d.qs.push({ q: f.q, o: o, a: idx }); A.save(); A.closeSheet(); A.toast("Question added"); A.refresh(); };
})();
