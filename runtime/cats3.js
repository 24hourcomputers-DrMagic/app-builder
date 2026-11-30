/* ===== Category templates, part 3 ===== */
(function () {
  "use strict";
  var A = window.A, cfg = A.cfg, esc = A.esc;
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }

  /* ---------- shared cart/checkout (Food + Shopping). Demo only: no payment ---------- */
  var TAX = 0.05;
  function cartLines() { return A.db.cart.map(function (c) { var p = byId(A.db.items, c.id); return p ? { p: p, q: c.q } : null; }).filter(Boolean); }
  function cartTotal() { return cartLines().reduce(function (s, l) { return s + l.p.price * l.q; }, 0); }
  A.cartCount = function () { return A.db.cart ? A.db.cart.reduce(function (s, c) { return s + c.q; }, 0) : 0; };
  A.acts.cartAdd = function (el) { var id = el.getAttribute("data-id"), c = byId(A.db.cart, id); if (c) c.q++; else A.db.cart.push({ id: id, q: 1 }); A.save(); A.track("cart"); A.toast("Added to cart"); A.renderChrome(); var b = document.querySelector('[data-cartbadge]'); if (b) b.textContent = A.cartCount(); };
  A.acts.cartQty = function (el) { var c = byId(A.db.cart, el.getAttribute("data-id")); c.q += +el.getAttribute("data-v"); if (c.q <= 0) A.db.cart = A.db.cart.filter(function (x) { return x !== c; }); A.save(); A.refresh(); };
  function cartScreen(el, kind) {
    var lines = cartLines(), sub = cartTotal(), fee = kind === "food" && lines.length ? 2.99 : 0, tax = (sub + fee) * TAX, total = sub + fee + tax;
    if (!lines.length) { el.innerHTML = A.empty("shopping-cart", "Your cart is empty", kind === "food" ? "Add something tasty from the menu." : "Browse the shop to add items."); return; }
    el.innerHTML = '<ul class="list">' + lines.map(function (l) { return '<li class="item"><span class="emoji">' + l.p.emoji + '</span><div class="grow"><b>' + esc(l.p.name) + '</b><div class="tiny muted">' + A.money(l.p.price) + ' each</div></div><div class="qty"><button data-act="cartQty" data-id="' + l.p.id + '" data-v="-1" aria-label="Less">' + A.icon("minus", 14) + '</button><b>' + l.q + '</b><button data-act="cartQty" data-id="' + l.p.id + '" data-v="1" aria-label="More">' + A.icon("plus", 14) + '</button></div></li>'; }).join("") + '</ul>' +
      '<div class="card totals"><div class="row between"><span>Subtotal</span><span>' + A.money(sub) + '</span></div>' + (fee ? '<div class="row between"><span>Service fee</span><span>' + A.money(fee) + '</span></div>' : "") + '<div class="row between"><span>Tax (5%)</span><span>' + A.money(tax) + '</span></div><div class="row between total"><b>Total</b><b>' + A.money(total) + '</b></div></div>' +
      (kind === "food" ? '<div class="seg full" role="group"><button class="' + (A.db.mode !== "delivery" ? "on" : "") + '" data-act="fdMode" data-v="pickup">Pickup</button><button class="' + (A.db.mode === "delivery" ? "on" : "") + '" data-act="fdMode" data-v="delivery">Delivery</button></div>' : "") +
      '<div class="testmode">' + A.icon("lock", 16) + ' Test mode: no real payment is taken and no card details are needed.</div><button class="btn primary block lg" data-act="checkout" data-kind="' + kind + '">Place order · ' + A.money(total) + '</button>';
  }
  A.acts.fdMode = function (el) { A.db.mode = el.getAttribute("data-v"); A.save(); A.refresh(); };
  A.acts.checkout = function (el) {
    var kind = el.getAttribute("data-kind"), lines = cartLines(), sub = cartTotal(), fee = kind === "food" ? 2.99 : 0, total = (sub + fee) * (1 + TAX);
    var o = { id: "#" + Math.floor(1000 + Math.random() * 9000), ts: Date.now(), total: total, items: lines.map(function (l) { return l.q + "× " + l.p.name; }), status: 0, mode: A.db.mode || "pickup" };
    A.db.orders.unshift(o); A.db.cart = []; A.save(); A.track("order"); A.track("revenue:" + total.toFixed(2));
    var pay = A.store.get("payments", []); pay.unshift({ desc: "Order " + o.id, amount: total, ts: o.ts }); A.store.set("payments", pay);
    A.sheet("Order confirmed", '<div class="center"><div class="detail-hero">🎉</div><h3>Order ' + o.id + ' placed</h3><p class="muted">' + A.money(total) + ' · test mode, nothing was charged.</p><button class="btn primary" data-act="go" data-to="orders">Track order</button></div>');
    var steps = kind === "food" ? ["Preparing", "Ready for " + o.mode] : ["Packed", "Shipped"];
    setTimeout(function () { o.status = 1; A.save(); A.notify("Order " + o.id + ": " + steps[0], "We're on it!"); if (A.current === "orders") A.refresh(); }, 5000);
    setTimeout(function () { o.status = 2; A.save(); A.notify("Order " + o.id + ": " + steps[1], kind === "food" ? "Enjoy your meal!" : "It's on the way."); if (A.current === "orders") A.refresh(); }, 12000);
  };
  function ordersScreen(el, kind) {
    var labels = kind === "food" ? ["Received", "Preparing", "Ready"] : ["Ordered", "Packed", "Shipped"];
    el.innerHTML = A.db.orders.length ? A.db.orders.map(function (o) { return '<div class="card order"><div class="row between"><b>Order ' + esc(o.id) + '</b><span class="muted tiny">' + A.ago(o.ts) + '</span></div><p class="muted tiny">' + esc(o.items.join(", ")) + '</p><div class="steps">' + labels.map(function (l, i) { return '<span class="' + (i <= o.status ? "on" : "") + '">' + (i <= o.status ? A.icon("check", 12) : "") + ' ' + l + '</span>'; }).join("") + '</div><div class="row between"><span class="muted">Total</span><b>' + A.money(o.total) + '</b></div></div>'; }).join("") : A.empty("package", "No orders yet", "Your orders appear here.");
  }
  function catalogStats() { return [["Items", A.db.items.length], ["Orders", A.db.orders.length], ["Revenue (test)", A.money(A.db.orders.reduce(function (s, o) { return s + o.total; }, 0))]]; }

  /* ======================= FOOD AND DRINK ======================= */
  var MENU = [["Classic Smash Burger", "Mains", 15.5, "Two smashed patties, cheddar, pickles, house sauce", "🍔", "Popular"], ["Crispy Fish Tacos", "Mains", 14, "Local rockfish, slaw, chipotle crema", "🌮", ""], ["Margherita Pizza", "Mains", 17, "San Marzano tomato, fior di latte, basil", "🍕", "Vegetarian"], ["Harvest Bowl", "Mains", 16, "Quinoa, roasted squash, kale, tahini", "🥗", "Vegan"], ["Truffle Fries", "Sides", 7.5, "Parmesan, rosemary, truffle oil", "🍟", "Popular"], ["Miso Soup", "Sides", 4.5, "Tofu, wakame, scallion", "🍜", "Vegan"], ["Cold Brew", "Drinks", 5, "18-hour steeped, oat milk optional", "🧋", ""], ["Fresh Lemonade", "Drinks", 4.5, "Squeezed daily", "🍋", ""], ["Matcha Latte", "Drinks", 5.75, "Ceremonial grade", "🍵", ""], ["Salted Caramel Brownie", "Desserts", 6, "Warm, with sea salt", "🍫", "Popular"], ["Seasonal Fruit Tart", "Desserts", 7, "Butter crust, vanilla custard", "🥧", ""]];
  A.CATS.food = {
    version: 1,
    seed: function (s) { return { items: (s ? MENU : MENU.slice(0, 4)).map(function (m) { return { id: A.uid(), name: m[0], cat: m[1], price: m[2], desc: m[3], emoji: m[4], tag: m[5] }; }), cart: [], orders: [], cat: "All", mode: "pickup" }; },
    tabs: [
      { id: "menu", label: "Menu", icon: "utensils", render: function (el) {
        var d = A.db, cats = ["All"].concat(d.items.map(function (x) { return x.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
        var list = d.items.filter(function (x) { return d.cat === "All" || x.cat === d.cat; });
        el.innerHTML = '<div class="card hero-card"><b>' + esc(cfg.tagline || "Order ahead, skip the line") + '</b><span>Open today 11am to 10pm · ready in about 15 min</span></div><div class="chips">' + cats.map(function (c) { return '<button class="chip' + (d.cat === c ? " on" : "") + '" data-act="fdCat" data-v="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div>' +
          '<ul class="list menu">' + list.map(function (x) { return '<li class="item"><span class="emoji lg">' + x.emoji + '</span><div class="grow"><b>' + esc(x.name) + '</b>' + (x.tag ? ' <span class="pill">' + esc(x.tag) + '</span>' : "") + '<div class="tiny muted">' + esc(x.desc) + '</div><b class="price">' + A.money(x.price) + '</b></div><button class="btn primary sm" data-act="cartAdd" data-id="' + x.id + '" aria-label="Add ' + esc(x.name) + '">' + A.icon("plus", 16) + '</button></li>'; }).join("") + '</ul>' +
          '<button class="fab" data-act="go" data-to="cart">' + A.icon("shopping-cart", 20) + ' Cart <b data-cartbadge>' + A.cartCount() + '</b></button>';
      } },
      { id: "cart", label: "Cart", icon: "shopping-cart", render: function (el) { cartScreen(el, "food"); } },
      { id: "orders", label: "Orders", icon: "package", render: function (el) { ordersScreen(el, "food"); } }
    ],
    search: function (q) { return A.db.items.filter(function (x) { return (x.name + x.desc + x.cat).toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { title: x.emoji + " " + x.name, sub: A.money(x.price) + " · " + x.cat, to: "menu" }; }); },
    stats: catalogStats
  };
  A.acts.fdCat = function (el) { A.db.cat = el.getAttribute("data-v"); A.save(); A.refresh(); };

  /* ======================= SHOPPING ======================= */
  var PRODUCTS = [["Hand-thrown Mug", "Kitchen", 28, "🍵", 4.8, "Stoneware, holds 12 oz, dishwasher safe."], ["Linen Tea Towels (set of 2)", "Kitchen", 24, "🧺", 4.6, "Stonewashed Belgian linen."], ["Beeswax Candle", "Home", 18, "🕯️", 4.9, "Hand-poured, 40-hour burn."], ["Wool Throw Blanket", "Home", 129, "🧶", 4.7, "Merino wool, 50 × 60 in."], ["Cedar Cutting Board", "Kitchen", 65, "🪵", 4.8, "Western red cedar, oiled."], ["Ceramic Planter", "Garden", 34, "🪴", 4.5, "With drainage dish."], ["Botanical Print", "Decor", 45, "🖼️", 4.4, "Archival giclée, 11 × 14 in."], ["Woven Basket", "Home", 52, "🧺", 4.6, "Seagrass, handwoven."], ["Herb Seed Kit", "Garden", 19, "🌿", 4.3, "Basil, thyme, parsley, chives."], ["Soy Hand Soap", "Bath", 14, "🧼", 4.7, "Lavender and cedar."]];
  A.CATS.shopping = {
    version: 1,
    seed: function (s) { return { items: (s ? PRODUCTS : PRODUCTS.slice(0, 4)).map(function (p, i) { return { id: A.uid(), name: p[0], cat: p[1], price: p[2], emoji: p[3], rating: p[4], desc: p[5], stock: 3 + (i * 7) % 20 }; }), cart: [], wish: [], orders: [], cat: "All", sort: "Featured" }; },
    tabs: [
      { id: "shop", label: "Shop", icon: "shopping-bag", render: function (el) {
        var d = A.db, cats = ["All"].concat(d.items.map(function (x) { return x.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
        var list = d.items.filter(function (x) { return d.cat === "All" || x.cat === d.cat; });
        if (d.sort === "Price: low") list.sort(function (a, b) { return a.price - b.price; }); if (d.sort === "Price: high") list.sort(function (a, b) { return b.price - a.price; }); if (d.sort === "Top rated") list.sort(function (a, b) { return b.rating - a.rating; });
        el.innerHTML = '<div class="row between wrap gap"><div class="chips">' + cats.map(function (c) { return '<button class="chip' + (d.cat === c ? " on" : "") + '" data-act="shCat" data-v="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div><select data-change="shSort" aria-label="Sort">' + ["Featured", "Price: low", "Price: high", "Top rated"].map(function (s) { return '<option' + (s === d.sort ? " selected" : "") + '>' + s + '</option>'; }).join("") + '</select></div>' +
          '<div class="product-grid">' + list.map(function (x) { var w = d.wish.indexOf(x.id) >= 0; return '<div class="card product"><button class="pimg" data-act="shOpen" data-id="' + x.id + '" aria-label="View ' + esc(x.name) + '">' + x.emoji + '</button><button class="wish' + (w ? " on" : "") + '" data-act="shWish" data-id="' + x.id + '" aria-label="Wishlist" aria-pressed="' + w + '">' + A.icon("heart", 16) + '</button><b>' + esc(x.name) + '</b><span class="tiny muted">★ ' + x.rating + ' · ' + esc(x.cat) + '</span><div class="row between"><b class="price">' + A.money(x.price) + '</b><button class="btn primary sm" data-act="cartAdd" data-id="' + x.id + '" aria-label="Add to cart">' + A.icon("plus", 14) + '</button></div></div>'; }).join("") + '</div>' +
          '<button class="fab" data-act="go" data-to="bag">' + A.icon("shopping-cart", 20) + ' Cart <b data-cartbadge>' + A.cartCount() + '</b></button>';
      } },
      { id: "wishlist", label: "Wishlist", icon: "heart", render: function (el) {
        var w = A.db.items.filter(function (x) { return A.db.wish.indexOf(x.id) >= 0; });
        el.innerHTML = w.length ? '<ul class="list">' + w.map(function (x) { return '<li class="item"><span class="emoji lg">' + x.emoji + '</span><div class="grow"><b>' + esc(x.name) + '</b><div class="tiny muted">' + A.money(x.price) + '</div></div><button class="btn primary sm" data-act="cartAdd" data-id="' + x.id + '">Add to cart</button><button class="icon-btn sm" data-act="shWish" data-id="' + x.id + '" aria-label="Remove">' + A.icon("x", 16) + '</button></li>'; }).join("") + '</ul>' : A.empty("heart", "No saved items", "Tap the heart on any product.");
      } },
      { id: "bag", label: "Cart", icon: "shopping-cart", render: function (el) { cartScreen(el, "shop"); } },
      { id: "orders", label: "Orders", icon: "package", render: function (el) { ordersScreen(el, "shop"); } }
    ],
    search: function (q) { return A.db.items.filter(function (x) { return (x.name + x.cat + x.desc).toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { title: x.emoji + " " + x.name, sub: A.money(x.price), to: "shop", act: "shOpen", id: x.id }; }); },
    stats: catalogStats
  };
  A.acts.shCat = function (el) { A.db.cat = el.getAttribute("data-v"); A.save(); A.refresh(); };
  A.changes.shSort = function (el) { A.db.sort = el.value; A.save(); A.refresh(); };
  A.acts.shWish = function (el) { var id = el.getAttribute("data-id"), i = A.db.wish.indexOf(id); if (i >= 0) A.db.wish.splice(i, 1); else { A.db.wish.push(id); A.toast("Saved to wishlist"); } A.save(); A.refresh(); };
  A.acts.shOpen = function (el) { var x = byId(A.db.items, el.getAttribute("data-id")); A.sheet(x.name, '<div class="detail-hero">' + x.emoji + '</div><p><b class="price">' + A.money(x.price) + '</b> · ★ ' + x.rating + ' · ' + (x.stock < 6 ? '<span class="neg">Only ' + x.stock + ' left</span>' : "In stock") + '</p><p class="muted">' + esc(x.desc) + '</p><div class="row gap"><button class="btn primary grow" data-act="cartAdd" data-id="' + x.id + '">' + A.icon("shopping-cart", 16) + ' Add to cart</button>' + (A.has("sharing") ? '<button class="btn ghost" data-act="shareText" data-text="' + esc(x.name + " at " + cfg.name) + '">' + A.icon("share-2", 16) + '</button>' : "") + '</div>'); };

  /* ======================= FITNESS ======================= */
  var ROUTINES = [["Push day", "💪", ["Bench press", "Overhead press", "Incline dumbbell press", "Triceps dips"]], ["Pull day", "🧗", ["Deadlift", "Pull-ups", "Barbell row", "Biceps curl"]], ["Leg day", "🦵", ["Back squat", "Romanian deadlift", "Walking lunges", "Calf raises"]], ["20-min HIIT", "⚡", ["Burpees", "Jump squats", "Mountain climbers", "Plank"]]];
  var live = null;
  A.CATS.fitness = {
    version: 1,
    seed: function (s) {
      var routines = ROUTINES.map(function (r) { return { id: A.uid(), name: r[0], emoji: r[1], ex: r[2] }; }), log = [];
      if (s) for (var k = 1; k <= 12; k++) { var r = routines[k % 3]; log.push({ id: A.uid(), date: A.addDays(A.today(), -k * 2 + 1), routine: r.name, sets: r.ex.slice(0, 3).map(function (e, i) { return { ex: e, w: 40 + i * 10 + k * 2, r: 8 + (k % 3) }; }), mins: 45 + (k % 4) * 5 }); }
      return { routines: routines, log: log, goal: 4 };
    },
    tabs: [
      { id: "train", label: "Train", icon: "dumbbell", render: function (el) {
        if (live) return liveWorkout(el);
        var wk = weekCount();
        el.innerHTML = '<div class="ring-card card"><div class="ring" style="--p:' + Math.min(100, wk / A.db.goal * 100) + '"><b>' + wk + '/' + A.db.goal + '</b><span>this week</span></div><div><h4>' + (wk >= A.db.goal ? "Weekly goal hit 🔥" : (A.db.goal - wk) + " workouts to your goal") + '</h4><p class="muted">Pick a routine to start logging.</p></div></div>' +
          '<div class="deck-grid">' + A.db.routines.map(function (r) { return '<div class="card deck"><div class="deck-emoji">' + r.emoji + '</div><h4>' + esc(r.name) + '</h4><p class="tiny muted">' + esc(r.ex.join(" · ")) + '</p><button class="btn primary sm" data-act="ftStart" data-id="' + r.id + '">' + A.icon("play", 14) + ' Start</button></div>'; }).join("") + '</div>';
      } },
      { id: "history", label: "History", icon: "clock", render: function (el) {
        var l = A.db.log.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
        el.innerHTML = l.length ? '<ul class="list">' + l.map(function (w) { var vol = w.sets.reduce(function (s, x) { return s + x.w * x.r; }, 0); return '<li class="item"><div class="grow"><b>' + esc(w.routine) + '</b><div class="tiny muted">' + A.niceDate(w.date) + ' · ' + w.sets.length + ' sets · ' + (w.mins || "–") + ' min</div></div><b>' + vol.toLocaleString() + ' kg</b></li>'; }).join("") + '</ul>' : A.empty("clock", "No workouts yet", "Finish a workout to see it here.");
      } },
      { id: "progress", label: "Progress", icon: "trending-up", render: function (el) {
        var weeks = [5, 4, 3, 2, 1, 0].map(function (k) { var end = A.addDays(A.today(), -k * 7), start = A.addDays(end, -6); var v = A.db.log.filter(function (w) { return w.date >= start && w.date <= end; }).reduce(function (s, w) { return s + w.sets.reduce(function (a, x) { return a + x.w * x.r; }, 0); }, 0); return { l: k ? k + "w ago" : "This wk", v: v, hi: !k }; });
        var pr = {}; A.db.log.forEach(function (w) { w.sets.forEach(function (x) { pr[x.ex] = Math.max(pr[x.ex] || 0, x.w); }); });
        el.innerHTML = '<div class="card"><h4>Weekly volume (kg)</h4>' + A.bars(weeks, { label: "Weekly training volume" }) + '</div><div class="card"><h4>Personal records</h4>' + (Object.keys(pr).length ? '<ul class="list flat">' + Object.keys(pr).map(function (e) { return '<li class="item"><span class="grow">' + esc(e) + '</span><b>' + pr[e] + ' kg</b></li>'; }).join("") + '</ul>' : '<p class="muted">Log sets to track PRs.</p>') + '</div>';
      } }
    ],
    search: function (q) { return A.db.routines.filter(function (r) { return (r.name + r.ex.join(" ")).toLowerCase().indexOf(q) >= 0; }).map(function (r) { return { title: r.emoji + " " + r.name, sub: r.ex.join(", "), to: "train" }; }); },
    stats: function () { return [["Workouts", A.db.log.length], ["This week", weekCount()], ["Total volume", A.db.log.reduce(function (s, w) { return s + w.sets.reduce(function (a, x) { return a + x.w * x.r; }, 0); }, 0).toLocaleString() + " kg"]]; }
  };
  function weekCount() { var s = A.addDays(A.today(), -6); return A.db.log.filter(function (w) { return w.date >= s; }).length; }
  function liveWorkout(el) {
    var mins = Math.floor((Date.now() - live.t0) / 60000);
    el.innerHTML = '<div class="card"><div class="row between"><h3>' + live.r.emoji + ' ' + esc(live.r.name) + '</h3><span class="pill">' + A.icon("timer", 14) + ' ' + mins + ' min</span></div>' + live.r.ex.map(function (e, i) { var sets = live.sets.filter(function (s) { return s.ex === e; }); return '<div class="ex"><b>' + esc(e) + '</b><div class="tiny muted">' + (sets.length ? sets.map(function (s, j) { return "Set " + (j + 1) + ": " + s.w + "kg × " + s.r; }).join(" · ") : "No sets yet") + '</div><form data-form="ftSet" class="row gap"><input type="hidden" name="ex" value="' + esc(e) + '"><input type="number" name="w" min="0" step="2.5" value="' + (sets.length ? sets[sets.length - 1].w : 20) + '" aria-label="Weight in kg" class="num"> kg<input type="number" name="r" min="1" value="' + (sets.length ? sets[sets.length - 1].r : 10) + '" aria-label="Reps" class="num"> reps<button class="btn ghost sm">' + A.icon("plus", 14) + ' Set</button></form></div>'; }).join("") +
      '<div class="row gap"><button class="btn ghost" data-act="ftCancel">Cancel</button><button class="btn primary grow" data-act="ftFinish">Finish workout</button></div></div>';
  }
  A.acts.ftStart = function (el) { live = { r: byId(A.db.routines, el.getAttribute("data-id")), sets: [], t0: Date.now() }; A.refresh(); };
  A.forms.ftSet = function (f) { live.sets.push({ ex: f.ex, w: +f.w || 0, r: +f.r || 0 }); A.refresh(); };
  A.acts.ftCancel = function () { live = null; A.refresh(); };
  A.acts.ftFinish = function () { if (!live.sets.length) return A.toast("Log at least one set first"); A.db.log.push({ id: A.uid(), date: A.today(), routine: live.r.name, sets: live.sets, mins: Math.max(1, Math.round((Date.now() - live.t0) / 60000)) }); live = null; A.save(); A.track("workout"); A.notify("Workout saved 💪", "Great session. " + weekCount() + " this week."); A.go("history"); };

  /* ======================= KIDS: memory match + counting ======================= */
  var ANIMALS = ["🐶", "🐱", "🐰", "🦊", "🐼", "🐸", "🦁", "🐵"];
  var mem = null;
  A.CATS.kids = {
    version: 1,
    seed: function () { return { stickers: [], best: null, counts: 0 }; },
    tabs: [
      { id: "match", label: "Match", icon: "sparkles", sub: "Find all the animal pairs!", render: function (el) {
        if (!mem) newMem();
        el.innerHTML = '<div class="row between"><span class="kid-pill">Moves: ' + mem.moves + '</span><span class="kid-pill">Pairs: ' + mem.found + '/6</span></div><div class="memory">' + mem.cards.map(function (c, i) { var up = c.up || c.done; return '<button class="mcard' + (up ? " up" : "") + (c.done ? " done" : "") + '" data-act="kFlip" data-i="' + i + '" aria-label="' + (up ? c.e : "Hidden card") + '">' + (up ? c.e : "⭐") + '</button>'; }).join("") + '</div>' + (mem.found === 6 ? '<div class="card center kid-win"><div class="detail-hero">🎉</div><h3>You did it!</h3><p>' + mem.moves + ' moves</p><button class="btn primary lg" data-act="kNew">Play again</button></div>' : '<button class="btn ghost" data-act="kNew">' + A.icon("rotate-ccw", 16) + ' New game</button>');
      } },
      { id: "count", label: "Count", icon: "smile", sub: "How many can you see?", render: function (el) {
        var n = 1 + Math.floor(Math.random() * 9), e = A.pick(ANIMALS), opts = [n]; while (opts.length < 3) { var x = 1 + Math.floor(Math.random() * 9); if (opts.indexOf(x) < 0) opts.push(x); } opts.sort(function () { return Math.random() - 0.5; });
        el.innerHTML = '<div class="card count-board">' + Array.from({ length: n }).map(function () { return '<span>' + e + '</span>'; }).join("") + '</div><div class="count-opts">' + opts.map(function (o) { return '<button class="btn lg kid-btn" data-act="kCount" data-v="' + o + '" data-n="' + n + '">' + o + '</button>'; }).join("") + '</div><p class="center muted">Correct answers: ' + A.db.counts + '</p>';
      } },
      { id: "stickers", label: "Stickers", icon: "star", render: function (el) {
        el.innerHTML = '<p class="muted">Win games to collect stickers!</p><div class="stickers">' + ["🌈", "🦄", "🚀", "🍦", "🎈", "🐳", "🌻", "🏆", "🎨", "🦖", "⭐", "🍭"].map(function (s, i) { var have = A.db.stickers.length > i; return '<span class="' + (have ? "on" : "") + '">' + (have ? s : "?") + '</span>'; }).join("") + '</div><p class="tiny muted center">' + A.icon("shield-check", 14) + ' Kid-safe: no ads, chats or links leave this app.</p>';
      } }
    ],
    search: function () { return []; },
    stats: function () { return [["Stickers", A.db.stickers.length], ["Best match", A.db.best == null ? "–" : A.db.best + " moves"], ["Counting wins", A.db.counts]]; }
  };
  function newMem() { var pick = ANIMALS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 6); var cards = pick.concat(pick).sort(function () { return Math.random() - 0.5; }).map(function (e) { return { e: e, up: false, done: false }; }); mem = { cards: cards, open: [], moves: 0, found: 0, lock: false }; }
  function sticker() { if (A.db.stickers.length < 12) { A.db.stickers.push(Date.now()); A.save(); A.toast("⭐ New sticker!"); } }
  A.acts.kNew = function () { newMem(); A.refresh(); };
  A.acts.kFlip = function (el) {
    var i = +el.getAttribute("data-i"), c = mem.cards[i]; if (mem.lock || c.up || c.done) return;
    c.up = true; mem.open.push(i);
    if (mem.open.length === 2) {
      mem.moves++; var a = mem.cards[mem.open[0]], b = mem.cards[mem.open[1]];
      if (a.e === b.e) { a.done = b.done = true; mem.found++; mem.open = []; if (mem.found === 6) { A.track("game"); if (A.db.best == null || mem.moves < A.db.best) A.db.best = mem.moves; sticker(); A.save(); } }
      else { mem.lock = true; setTimeout(function () { a.up = b.up = false; mem.open = []; mem.lock = false; A.refresh(); }, 800); }
    }
    A.refresh();
  };
  A.acts.kCount = function (el) { if (+el.getAttribute("data-v") === +el.getAttribute("data-n")) { A.db.counts++; A.save(); A.track("game"); el.classList.add("right"); if (A.db.counts % 3 === 0) sticker(); setTimeout(A.refresh, 600); } else { el.classList.add("wrong"); A.toast("Try again! Count carefully 😊"); } };

  /* ======================= UTILITIES ======================= */
  var UNITS = { Length: { m: 1, km: 1000, cm: 0.01, mi: 1609.344, ft: 0.3048, in: 0.0254 }, Weight: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.028349523 }, Volume: { L: 1, mL: 0.001, "US gal": 3.785411784, cup: 0.2365882365 }, Temperature: { "°C": "c", "°F": "f", K: "k" } };
  var tmr = { end: 0, iv: null, sw: 0, swStart: 0, swIv: null };
  A.CATS.utilities = {
    version: 1,
    seed: function (s) { return { conv: { kind: "Length", from: "km", to: "mi", v: 10 }, tip: { bill: s ? 86.4 : 0, pct: 18, people: 2 }, mins: 5, rolls: [] }; },
    tabs: [
      { id: "convert", label: "Convert", icon: "refresh-cw", render: function (el) {
        var c = A.db.conv, u = Object.keys(UNITS[c.kind]); if (u.indexOf(c.from) < 0) { c.from = u[0]; c.to = u[1]; }
        el.innerHTML = '<div class="card stack"><div class="seg full">' + Object.keys(UNITS).map(function (k) { return '<button class="' + (k === c.kind ? "on" : "") + '" data-act="uKind" data-v="' + k + '">' + k + '</button>'; }).join("") + '</div><div class="row gap"><input type="number" step="any" value="' + c.v + '" data-input="uVal" aria-label="Value" class="grow big-input"><select data-change="uFrom" aria-label="From">' + u.map(function (x) { return '<option' + (x === c.from ? " selected" : "") + '>' + x + '</option>'; }).join("") + '</select></div><button class="icon-btn center-self" data-act="uSwap" aria-label="Swap units">' + A.icon("refresh-cw", 18) + '</button><div class="row gap"><output id="u-out" class="grow big-out">' + convert() + '</output><select data-change="uTo" aria-label="To">' + u.map(function (x) { return '<option' + (x === c.to ? " selected" : "") + '>' + x + '</option>'; }).join("") + '</select></div></div>';
      } },
      { id: "tip", label: "Tip & split", short: "Tip", icon: "calculator", render: function (el) {
        var t = A.db.tip;
        el.innerHTML = '<div class="card stack"><label class="field"><span>Bill amount ($)</span><input type="number" step="0.01" min="0" value="' + t.bill + '" data-input="tBill" class="big-input" inputmode="decimal"></label><div class="field"><span>Tip</span><div class="seg full">' + [10, 15, 18, 20, 25].map(function (p) { return '<button class="' + (t.pct === p ? "on" : "") + '" data-act="tPct" data-v="' + p + '">' + p + '%</button>'; }).join("") + '</div></div><div class="field"><span>People</span><div class="qty big"><button data-act="tPeople" data-v="-1" aria-label="Fewer">' + A.icon("minus", 16) + '</button><b>' + t.people + '</b><button data-act="tPeople" data-v="1" aria-label="More">' + A.icon("plus", 16) + '</button></div></div></div><div class="card hero-card" id="tip-out">' + tipOut() + '</div>';
      } },
      { id: "timer", label: "Timer", icon: "timer", render: function (el) {
        el.innerHTML = '<div class="card center"><div class="clock" id="t-clock">' + fmt(tmr.end ? Math.max(0, tmr.end - Date.now()) : A.db.mins * 60000) + '</div><div class="seg center">' + [1, 3, 5, 10, 25].map(function (m) { return '<button class="' + (A.db.mins === m ? "on" : "") + '" data-act="tmSet" data-v="' + m + '">' + m + 'm</button>'; }).join("") + '</div><div class="row gap center"><button class="btn primary" data-act="tmGo">' + (tmr.end ? "Stop" : "Start") + '</button></div></div><div class="card center"><h4>Stopwatch</h4><div class="clock sm" id="sw-clock">' + fmt(swNow(), true) + '</div><div class="row gap center"><button class="btn primary" data-act="swGo">' + (tmr.swStart ? "Pause" : "Start") + '</button><button class="btn ghost" data-act="swReset">Reset</button></div></div>';
        clearInterval(tmr.iv); tmr.iv = setInterval(function () { var c = document.getElementById("t-clock"), s = document.getElementById("sw-clock"); if (!c) return clearInterval(tmr.iv); if (tmr.end) { var left = tmr.end - Date.now(); c.textContent = fmt(Math.max(0, left)); if (left <= 0) { tmr.end = 0; A.notify("Timer done ⏰", A.db.mins + " minute timer finished."); A.refresh(); } } if (s) s.textContent = fmt(swNow(), true); }, 200);
      } },
      { id: "dice", label: "Dice & coin", short: "Dice", icon: "dice-5", render: function (el) {
        var r = A.db.rolls;
        el.innerHTML = '<div class="card center"><div class="dice-out" id="d-out">' + (r[0] ? esc(r[0].v) : "🎲") + '</div><div class="row gap center wrap"><button class="btn primary" data-act="uRoll" data-v="d6">Roll d6</button><button class="btn ghost" data-act="uRoll" data-v="2d6">Roll 2d6</button><button class="btn ghost" data-act="uRoll" data-v="d20">Roll d20</button><button class="btn ghost" data-act="uRoll" data-v="coin">Flip coin</button></div></div>' + (r.length ? '<ul class="list">' + r.slice(0, 10).map(function (x) { return '<li class="item"><span class="grow">' + esc(x.k) + '</span><b>' + esc(x.v) + '</b><span class="tiny muted">' + A.ago(x.ts) + '</span></li>'; }).join("") + '</ul>' : "");
      } }
    ],
    search: function (q) { return [["Unit converter", "convert"], ["Tip calculator & bill split", "tip"], ["Countdown timer & stopwatch", "timer"], ["Dice roller & coin flip", "dice"]].filter(function (x) { return x[0].toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { title: x[0], sub: "Tool", to: x[1] }; }); },
    stats: function () { return [["Tools", 4], ["Dice rolls", A.db.rolls.length], ["Default timer", A.db.mins + " min"]]; }
  };
  function convert() { var c = A.db.conv, U = UNITS[c.kind], v = parseFloat(c.v); if (isNaN(v)) return "–"; var out; if (c.kind === "Temperature") { var k = { c: v + 273.15, f: (v - 32) * 5 / 9 + 273.15, k: v }[U[c.from]]; out = { c: k - 273.15, f: (k - 273.15) * 9 / 5 + 32, k: k }[U[c.to]]; } else out = v * U[c.from] / U[c.to]; return (+out.toPrecision(6)).toLocaleString(undefined, { maximumFractionDigits: 6 }); }
  function tipOut() { var t = A.db.tip, tip = t.bill * t.pct / 100, tot = +t.bill + tip; return '<div class="row between"><span>Tip</span><b>' + A.money(tip) + '</b></div><div class="row between"><span>Total</span><b>' + A.money(tot) + '</b></div><div class="row between"><span>Each (' + t.people + ')</span><b class="huge">' + A.money(tot / t.people) + '</b></div>'; }
  function fmt(ms, cs) { var s = Math.floor(ms / 1000), m = Math.floor(s / 60); var r = String(m).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); return cs ? r + "." + String(Math.floor(ms % 1000 / 10)).padStart(2, "0") : r; }
  function swNow() { return tmr.sw + (tmr.swStart ? Date.now() - tmr.swStart : 0); }
  A.acts.uKind = function (el) { var k = el.getAttribute("data-v"), u = Object.keys(UNITS[k]); A.db.conv = { kind: k, from: u[0], to: u[1], v: A.db.conv.v }; A.save(); A.refresh(); };
  A.inputs.uVal = function (el) { A.db.conv.v = el.value; A.save(); document.getElementById("u-out").textContent = convert(); };
  A.changes.uFrom = function (el) { A.db.conv.from = el.value; A.save(); document.getElementById("u-out").textContent = convert(); };
  A.changes.uTo = function (el) { A.db.conv.to = el.value; A.save(); document.getElementById("u-out").textContent = convert(); };
  A.acts.uSwap = function () { var c = A.db.conv, t = c.from; c.from = c.to; c.to = t; A.save(); A.refresh(); };
  A.inputs.tBill = function (el) { A.db.tip.bill = Math.max(0, parseFloat(el.value) || 0); A.save(); document.getElementById("tip-out").innerHTML = tipOut(); };
  A.acts.tPct = function (el) { A.db.tip.pct = +el.getAttribute("data-v"); A.save(); A.refresh(); };
  A.acts.tPeople = function (el) { A.db.tip.people = Math.max(1, A.db.tip.people + (+el.getAttribute("data-v"))); A.save(); A.refresh(); };
  A.acts.tmSet = function (el) { A.db.mins = +el.getAttribute("data-v"); tmr.end = 0; A.save(); A.refresh(); };
  A.acts.tmGo = function () { tmr.end = tmr.end ? 0 : Date.now() + A.db.mins * 60000; A.refresh(); };
  A.acts.swGo = function () { if (tmr.swStart) { tmr.sw += Date.now() - tmr.swStart; tmr.swStart = 0; } else tmr.swStart = Date.now(); A.refresh(); };
  A.acts.swReset = function () { tmr.sw = 0; tmr.swStart = 0; A.refresh(); };
  A.acts.uRoll = function (el) { var k = el.getAttribute("data-v"), r = function (n) { return 1 + Math.floor(Math.random() * n); }, v = { d6: "⚀⚁⚂⚃⚄⚅".charAt(r(6) - 1), "2d6": (function () { var a = r(6), b = r(6); return a + " + " + b + " = " + (a + b); })(), d20: String(r(20)), coin: Math.random() < 0.5 ? "Heads" : "Tails" }[k]; if (k === "d6") v = v + " " + ("⚀⚁⚂⚃⚄⚅".indexOf(v) + 1); A.db.rolls.unshift({ k: k, v: v, ts: Date.now() }); A.db.rolls = A.db.rolls.slice(0, 50); A.save(); A.track("roll"); A.refresh(); };
})();
