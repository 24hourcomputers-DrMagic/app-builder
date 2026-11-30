/* ===== Category templates, part 2 ===== */
(function () {
  "use strict";
  var A = window.A, cfg = A.cfg, esc = A.esc;
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }

  /* ======================= PRODUCTIVITY: tasks + notes ======================= */
  A.CATS.productivity = {
    version: 1,
    seed: function (s) {
      var t = A.today();
      var tasks = s ? [["Draft Q1 proposal", "Work", "High", t], ["Book dentist appointment", "Personal", "Medium", A.addDays(t, 2)], ["Reply to Sam about launch date", "Work", "High", t], ["Buy birthday gift for Mom", "Personal", "Low", A.addDays(t, 5)], ["Review pull requests", "Work", "Medium", A.addDays(t, 1)], ["Plan weekend hike", "Personal", "Low", ""]].map(function (x, i) { return { id: A.uid(), title: x[0], project: x[1], priority: x[2], due: x[3], done: i === 4, ts: Date.now() - i * 1e6 }; }) : [];
      var notes = s ? [{ id: A.uid(), title: "Meeting notes: kickoff", body: "Goals: ship beta by end of month.\nOwners: design (Ana), dev (Raj).\nNext sync Thursday.", ts: Date.now() - 3600e3 }, { id: A.uid(), title: "Ideas", body: "- Weekly review ritual\n- Templates for recurring tasks\n- Focus timer", ts: Date.now() - 86400e3 }] : [];
      return { tasks: tasks, notes: notes, filter: "Open", project: "All" };
    },
    tabs: [
      { id: "tasks", label: "Tasks", icon: "list-todo", render: function (el) {
        var d = A.db, t = A.today(), projects = ["All"].concat(uniq(d.tasks.map(function (x) { return x.project; })));
        var list = d.tasks.filter(function (x) { return (d.project === "All" || x.project === d.project) && (d.filter === "All" || (d.filter === "Open" && !x.done) || (d.filter === "Today" && !x.done && x.due && x.due <= t) || (d.filter === "Done" && x.done)); })
          .sort(function (a, b) { return (a.done - b.done) || (prio(b) - prio(a)) || String(a.due || "9").localeCompare(String(b.due || "9")); });
        el.innerHTML = '<form data-form="pAdd" class="row gap"><input name="title" required placeholder="Add a task…" aria-label="New task" class="grow"><select name="priority" aria-label="Priority"><option>Medium</option><option>High</option><option>Low</option></select><button class="btn primary">' + A.icon("plus", 16) + '</button></form>' +
          '<div class="row between wrap gap"><div class="seg">' + ["Open", "Today", "Done", "All"].map(function (f) { return '<button class="' + (d.filter === f ? "on" : "") + '" data-act="pFilter" data-v="' + f + '">' + f + '</button>'; }).join("") + '</div><div class="chips">' + projects.map(function (p) { return '<button class="chip' + (d.project === p ? " on" : "") + '" data-act="pProj" data-v="' + esc(p) + '">' + esc(p) + '</button>'; }).join("") + '</div></div>' +
          (list.length ? '<ul class="list">' + list.map(function (x) { var late = x.due && x.due < t && !x.done; return '<li class="item check' + (x.done ? " done" : "") + '"><button class="box" data-act="pToggle" data-id="' + x.id + '" aria-label="' + (x.done ? "Mark open" : "Complete") + '">' + A.icon("check", 16) + '</button><div class="grow" data-act="pEdit" data-id="' + x.id + '"><b>' + esc(x.title) + '</b><div class="tiny muted"><span class="pill p-' + x.priority.toLowerCase() + '">' + x.priority + '</span> ' + esc(x.project) + (x.due ? ' · <span class="' + (late ? "neg" : "") + '">' + (x.due === t ? "Today" : A.niceDate(x.due)) + '</span>' : "") + '</div></div><button class="icon-btn sm" data-act="pDel" data-id="' + x.id + '" aria-label="Delete">' + A.icon("trash-2", 16) + '</button></li>'; }).join("") + '</ul>' : A.empty("square-check", d.filter === "Done" ? "Nothing done yet" : "All clear", "Add a task above to get started."));
      } },
      { id: "notes", label: "Notes", icon: "sticky-note", render: function (el) {
        var n = A.db.notes.slice().sort(function (a, b) { return b.ts - a.ts; });
        el.innerHTML = '<button class="btn primary" data-act="nEdit">' + A.icon("plus", 16) + ' New note</button>' + (n.length ? '<div class="notes-grid">' + n.map(function (x) { return '<button class="card note" data-act="nEdit" data-id="' + x.id + '"><b>' + esc(x.title || "Untitled") + '</b><p class="muted">' + esc(x.body.slice(0, 140)) + '</p><span class="tiny muted">' + A.ago(x.ts) + '</span></button>'; }).join("") + '</div>' : A.empty("sticky-note", "No notes", "Capture your first idea."));
      } }
    ],
    search: function (q) { return A.db.tasks.filter(function (x) { return x.title.toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { title: x.title, sub: "Task · " + x.project, to: "tasks" }; }).concat(A.db.notes.filter(function (x) { return (x.title + x.body).toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { title: x.title, sub: "Note", to: "notes", act: "nEdit", id: x.id }; })); },
    stats: function () { var t = A.db.tasks; return [["Open tasks", t.filter(function (x) { return !x.done; }).length], ["Completed", t.filter(function (x) { return x.done; }).length], ["Notes", A.db.notes.length]]; }
  };
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function prio(x) { return { High: 3, Medium: 2, Low: 1 }[x.priority] || 0; }
  A.forms.pAdd = function (f) { A.db.tasks.unshift({ id: A.uid(), title: f.title, project: A.db.project !== "All" ? A.db.project : "Inbox", priority: f.priority, due: "", done: false, ts: Date.now() }); A.save(); A.track("task"); A.refresh(); setTimeout(function () { var i = document.querySelector('[data-form="pAdd"] input'); if (i) i.focus(); }, 0); };
  A.acts.pToggle = function (el) { var x = byId(A.db.tasks, el.getAttribute("data-id")); x.done = !x.done; A.save(); if (x.done) { A.track("done"); A.toast("Nice! Task completed"); } A.refresh(); };
  A.acts.pFilter = function (el) { A.db.filter = el.getAttribute("data-v"); A.save(); A.refresh(); };
  A.acts.pProj = function (el) { A.db.project = el.getAttribute("data-v"); A.save(); A.refresh(); };
  A.acts.pDel = function (el) { A.db.tasks = A.db.tasks.filter(function (x) { return x.id !== el.getAttribute("data-id"); }); A.save(); A.toast("Task deleted"); A.refresh(); };
  A.acts.pEdit = function (el) {
    var x = byId(A.db.tasks, el.getAttribute("data-id"));
    A.sheet("Edit task", '<form data-form="pEdit" class="stack"><input type="hidden" name="id" value="' + x.id + '"><label class="field"><span>Title</span><input name="title" required value="' + esc(x.title) + '"></label><div class="row gap"><label class="field grow"><span>Project</span><input name="project" value="' + esc(x.project) + '"></label><label class="field grow"><span>Priority</span><select name="priority">' + ["High", "Medium", "Low"].map(function (p) { return '<option' + (p === x.priority ? " selected" : "") + '>' + p + '</option>'; }).join("") + '</select></label></div><label class="field"><span>Due date</span><input type="date" name="due" value="' + esc(x.due) + '"></label>' + (A.has("notifications") ? '<label class="toggle"><input type="checkbox" name="remind"> Remind me (demo notification)</label>' : "") + '<button class="btn primary block">Save</button></form>');
  };
  A.forms.pEdit = function (f) { var x = byId(A.db.tasks, f.id); x.title = f.title; x.project = f.project || "Inbox"; x.priority = f.priority; x.due = f.due; A.save(); A.closeSheet(); if (f.remind) setTimeout(function () { A.notify("Reminder", x.title); }, 4000); A.toast(f.remind ? "Saved. Reminder in a few seconds" : "Saved"); A.refresh(); };
  A.acts.nEdit = function (el) {
    var id = el.getAttribute("data-id"), x = id ? byId(A.db.notes, id) : { id: "", title: "", body: "" };
    A.sheet(id ? "Edit note" : "New note", '<form data-form="nSave" class="stack"><input type="hidden" name="id" value="' + x.id + '"><input name="title" placeholder="Title" value="' + esc(x.title) + '" aria-label="Title" class="title-input"><textarea name="body" rows="10" placeholder="Start writing…" aria-label="Note">' + esc(x.body) + '</textarea><div class="row gap between">' + (id ? '<button type="button" class="btn ghost danger-text" data-act="nDel" data-id="' + id + '">' + A.icon("trash-2", 16) + ' Delete</button>' : "<span></span>") + '<button class="btn primary">Save note</button></div></form>');
  };
  A.forms.nSave = function (f) { if (f.id) { var x = byId(A.db.notes, f.id); x.title = f.title; x.body = f.body; x.ts = Date.now(); } else A.db.notes.unshift({ id: A.uid(), title: f.title || "Untitled", body: f.body, ts: Date.now() }); A.save(); A.closeSheet(); A.toast("Note saved"); A.refresh(); };
  A.acts.nDel = function (el) { A.db.notes = A.db.notes.filter(function (x) { return x.id !== el.getAttribute("data-id"); }); A.save(); A.closeSheet(); A.refresh(); };

  /* ======================= SOCIAL: feed ======================= */
  var PEOPLE = [["Maya Chen", "🌸", "Coffee lover & weekend hiker"], ["Omar Haddad", "🎸", "Musician, dad of two"], ["Priya Nair", "📸", "Photographer"], ["Lucas Martin", "🚲", "Bike commuter, city nerd"], ["Grace Okafor", "🍰", "Bakes for every occasion"], ["Ben Taylor", "🐶", "Dog walker extraordinaire"]];
  A.CATS.social = {
    version: 1,
    seed: function (s) {
      var people = PEOPLE.map(function (p, i) { return { id: "u" + i, name: p[0], avatar: p[1], bio: p[2], follow: i < 3 }; });
      var texts = ["Farmers market is back this Saturday! Who's going? 🥕", "Found a lost grey cat near the park, very friendly. DM me if it's yours.", "Golden hour at the pier tonight was unreal 🌅", "Starting a Sunday morning ride group. All paces welcome!", "Made too many cinnamon buns. Free to the first three neighbours who ask 😄", "Reminder: street cleaning Tuesday, move your cars!"];
      return { people: people, posts: s ? texts.map(function (t, i) { return { id: A.uid(), by: "u" + i, text: t, ts: Date.now() - (i + 1) * 5400e3, likes: 3 + i * 4 % 17, liked: i === 2, comments: i % 2 ? [] : [{ by: "u" + ((i + 1) % 6), text: A.pick(["Love this!", "Count me in 🙌", "So good", "Thanks for sharing!"]) }] }; }) : [] };
    },
    tabs: [
      { id: "feed", label: "Feed", icon: "house", render: function (el) {
        var me = meName();
        el.innerHTML = '<form data-form="sPost" class="card compose"><div class="row gap"><span class="avatar">' + A.avatar() + '</span><textarea name="text" rows="2" required maxlength="500" placeholder="What\'s happening, ' + esc(me.split(" ")[0]) + '?" aria-label="New post" class="grow"></textarea></div><div class="row between">' + (A.has("media") ? '<label class="btn ghost sm">' + A.icon("image", 16) + ' Photo<input type="file" accept="image/*" name="photo" hidden data-change="sPhoto"></label>' : "<span></span>") + '<button class="btn primary sm">' + A.icon("send", 16) + ' Post</button></div><img id="s-prev" class="prev hide" alt=""></form>' +
          (A.db.posts.length ? A.db.posts.map(postHtml).join("") : A.empty("users", "Your feed is quiet", "Write the first post!"));
      } },
      { id: "people", label: "People", icon: "users", render: function (el) {
        el.innerHTML = '<ul class="list">' + A.db.people.map(function (p) { return '<li class="item"><span class="avatar">' + p.avatar + '</span><div class="grow"><b>' + esc(p.name) + '</b><div class="tiny muted">' + esc(p.bio) + '</div></div><button class="btn sm ' + (p.follow ? "ghost" : "primary") + '" data-act="sFollow" data-id="' + p.id + '">' + (p.follow ? "Following" : "Follow") + '</button></li>'; }).join("") + '</ul>';
      } }
    ],
    search: function (q) { return A.db.posts.filter(function (p) { return p.text.toLowerCase().indexOf(q) >= 0; }).map(function (p) { return { title: p.text.slice(0, 60), sub: "Post by " + who(p.by).name, to: "feed" }; }).concat(A.db.people.filter(function (p) { return p.name.toLowerCase().indexOf(q) >= 0; }).map(function (p) { return { title: p.avatar + " " + p.name, sub: p.bio, to: "people" }; })); },
    stats: function () { return [["Posts", A.db.posts.length], ["Following", A.db.people.filter(function (p) { return p.follow; }).length], ["Likes given", A.db.posts.filter(function (p) { return p.liked; }).length]]; }
  };
  function meName() { var p = A.store.get("profile", null); return (p && p.name) || (A.state.user && A.state.user.name) || "You"; }
  function who(id) { return id === "me" ? { name: meName(), avatar: A.avatar() } : (byId(A.db.people, id) || { name: "Someone", avatar: "🙂" }); }
  function postHtml(p) { var u = who(p.by); return '<article class="card post"><div class="row gap"><span class="avatar">' + u.avatar + '</span><div class="grow"><b>' + esc(u.name) + '</b><div class="tiny muted">' + A.ago(p.ts) + '</div></div></div><p>' + esc(p.text) + '</p>' + (p.photo ? '<img class="post-img" src="' + p.photo + '" alt="Post photo">' : "") + '<div class="row gap post-actions"><button class="' + (p.liked ? "on" : "") + '" data-act="sLike" data-id="' + p.id + '" aria-pressed="' + p.liked + '">' + A.icon("heart", 18) + ' ' + p.likes + '</button><button data-act="sComments" data-id="' + p.id + '">' + A.icon("message-circle", 18) + ' ' + p.comments.length + '</button>' + (A.has("sharing") ? '<button data-act="shareText" data-text="' + esc(p.text) + '">' + A.icon("share-2", 18) + ' Share</button>' : "") + (p.by === "me" ? '<button data-act="sDel" data-id="' + p.id + '" class="push">' + A.icon("trash-2", 16) + '</button>' : "") + '</div></article>'; }
  var pendingPhoto = null;
  A.changes.sPhoto = function (el) { A.readImage(el.files[0], 900, function (url) { pendingPhoto = url; var i = document.getElementById("s-prev"); i.src = url; i.classList.remove("hide"); }); };
  A.forms.sPost = function (f) { A.db.posts.unshift({ id: A.uid(), by: "me", text: f.text, photo: pendingPhoto, ts: Date.now(), likes: 0, liked: false, comments: [] }); pendingPhoto = null; A.save(); A.track("post"); A.toast("Posted"); A.refresh(); setTimeout(function () { var p = A.db.posts[0]; if (!p) return; p.likes += 2; p.comments.push({ by: "u0", text: "Great post! 🙌" }); A.save(); A.notify("New comment", who("u0").name + " commented on your post."); if (A.current === "feed") A.refresh(); }, 6000); };
  A.acts.sLike = function (el) { var p = byId(A.db.posts, el.getAttribute("data-id")); p.liked = !p.liked; p.likes += p.liked ? 1 : -1; A.save(); A.refresh(); };
  A.acts.sDel = function (el) { A.db.posts = A.db.posts.filter(function (p) { return p.id !== el.getAttribute("data-id"); }); A.save(); A.refresh(); };
  A.acts.sFollow = function (el) { var p = byId(A.db.people, el.getAttribute("data-id")); p.follow = !p.follow; A.save(); A.refresh(); };
  A.acts.sComments = function (el) {
    var p = byId(A.db.posts, el.getAttribute("data-id"));
    A.sheet("Comments", (p.comments.length ? '<ul class="list">' + p.comments.map(function (c) { var u = who(c.by); return '<li class="item"><span class="avatar sm">' + u.avatar + '</span><div class="grow"><b>' + esc(u.name) + '</b><div>' + esc(c.text) + '</div></div></li>'; }).join("") + '</ul>' : '<p class="muted">No comments yet.</p>') + '<form data-form="sComment" class="row gap"><input type="hidden" name="id" value="' + p.id + '"><input name="text" required placeholder="Write a comment…" class="grow" aria-label="Comment"><button class="btn primary">' + A.icon("send", 16) + '</button></form>');
  };
  A.forms.sComment = function (f) { var p = byId(A.db.posts, f.id); p.comments.push({ by: "me", text: f.text }); A.save(); A.refresh(); A.acts.sComments({ getAttribute: function () { return f.id; } }); };

  /* ======================= FINANCE: budget tracker ======================= */
  var FCATS = { Groceries: "🛒", Dining: "🍽️", Transport: "🚌", Housing: "🏠", Fun: "🎉", Bills: "💡", Health: "💊", Income: "💵", Other: "📦" };
  A.CATS.finance = {
    version: 1,
    seed: function (s) {
      var t = A.today(), tx = [];
      if (s) { [["Paycheque", 3200, "Income", 0], ["Rent", -1650, "Housing", 1], ["Save-On-Foods", -86.42, "Groceries", 2], ["Transit pass", -105, "Transport", 3], ["Sushi night", -48.6, "Dining", 4], ["Hydro bill", -72.15, "Bills", 6], ["Movie tickets", -32, "Fun", 7], ["Pharmacy", -24.99, "Health", 8], ["Costco run", -142.3, "Groceries", 9], ["Coffee", -5.75, "Dining", 10], ["Freelance gig", 450, "Income", 11], ["Phone plan", -55, "Bills", 12]].forEach(function (x) { tx.push({ id: A.uid(), desc: x[0], amount: x[1], cat: x[2], date: A.addDays(t, -x[3]) }); }); }
      return { tx: tx, budgets: { Groceries: 500, Dining: 200, Transport: 150, Housing: 1700, Fun: 150, Bills: 250, Health: 100, Other: 100 } };
    },
    tabs: [
      { id: "overview", label: "Overview", icon: "chart-column", render: function (el) {
        var m = monthTx(), inc = sum(m.filter(function (x) { return x.amount > 0; })), exp = -sum(m.filter(function (x) { return x.amount < 0; })), bal = sum(A.db.tx);
        var spent = {}; m.forEach(function (x) { if (x.amount < 0) spent[x.cat] = (spent[x.cat] || 0) - x.amount; });
        el.innerHTML = '<div class="card hero-card"><span class="tiny">Balance</span><div class="huge">' + A.money(bal) + '</div><div class="row gap"><span>' + A.icon("trending-up", 16) + ' In ' + A.money(inc) + '</span><span>Out ' + A.money(exp) + '</span></div></div>' +
          '<div class="card"><h4>Budgets this month</h4>' + Object.keys(A.db.budgets).map(function (c) { var s = spent[c] || 0, b = A.db.budgets[c], p = Math.min(100, s / b * 100); return '<div class="budget"><div class="row between"><span>' + FCATS[c] + ' ' + c + '</span><span class="' + (s > b ? "neg" : "muted") + '">' + A.money(s) + ' / ' + A.money(b) + '</span></div><div class="meter' + (s > b ? " over" : "") + '"><i style="width:' + p + '%"></i></div></div>'; }).join("") + '</div>' +
          '<button class="btn primary block" data-act="fAdd">' + A.icon("plus", 16) + ' Add transaction</button>';
      } },
      { id: "transactions", label: "Transactions", short: "Activity", icon: "wallet", render: function (el) {
        var tx = A.db.tx.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
        el.innerHTML = '<button class="btn primary" data-act="fAdd">' + A.icon("plus", 16) + ' Add transaction</button>' + (tx.length ? '<ul class="list">' + tx.map(function (x) { return '<li class="item"><span class="emoji">' + (FCATS[x.cat] || "📦") + '</span><div class="grow"><b>' + esc(x.desc) + '</b><div class="tiny muted">' + esc(x.cat) + ' · ' + A.niceDate(x.date) + '</div></div><b class="' + (x.amount > 0 ? "pos" : "") + '">' + (x.amount > 0 ? "+" : "") + A.money(x.amount) + '</b><button class="icon-btn sm" data-act="fDel" data-id="' + x.id + '" aria-label="Delete">' + A.icon("trash-2", 16) + '</button></li>'; }).join("") + '</ul>' : A.empty("wallet", "No transactions", "Add income or an expense to start tracking."));
      } },
      { id: "budgets", label: "Budgets", icon: "circle-dollar-sign", render: function (el) {
        el.innerHTML = '<form data-form="fBudgets" class="card stack">' + Object.keys(A.db.budgets).map(function (c) { return '<label class="field row between"><span>' + FCATS[c] + ' ' + c + '</span><input type="number" min="0" step="10" name="' + c + '" value="' + A.db.budgets[c] + '" class="num"></label>'; }).join("") + '<button class="btn primary block">Save budgets</button></form>';
      } }
    ],
    search: function (q) { return A.db.tx.filter(function (x) { return (x.desc + x.cat).toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { title: x.desc + " " + A.money(x.amount), sub: x.cat + " · " + A.niceDate(x.date), to: "transactions" }; }); },
    stats: function () { var m = monthTx(); return [["Balance", A.money(sum(A.db.tx))], ["Spent this month", A.money(-sum(m.filter(function (x) { return x.amount < 0; })))], ["Transactions", A.db.tx.length]]; }
  };
  function sum(a) { return a.reduce(function (s, x) { return s + x.amount; }, 0); }
  function monthTx() { var p = A.today().slice(0, 7); return A.db.tx.filter(function (x) { return x.date.slice(0, 7) === p; }); }
  A.acts.fAdd = function () { A.sheet("Add transaction", '<form data-form="fAdd" class="stack"><div class="seg full"><label><input type="radio" name="kind" value="out" checked> Expense</label><label><input type="radio" name="kind" value="in"> Income</label></div><label class="field"><span>Description</span><input name="desc" required maxlength="60" placeholder="e.g. Groceries"></label><div class="row gap"><label class="field grow"><span>Amount ($)</span><input type="number" name="amount" step="0.01" min="0.01" required inputmode="decimal"></label><label class="field grow"><span>Category</span><select name="cat">' + Object.keys(FCATS).map(function (c) { return '<option>' + c + '</option>'; }).join("") + '</select></label></div><label class="field"><span>Date</span><input type="date" name="date" value="' + A.today() + '"></label><button class="btn primary block">Save</button></form>'); };
  A.forms.fAdd = function (f) {
    var amt = Math.abs(parseFloat(f.amount) || 0) * (f.kind === "in" ? 1 : -1); var cat = f.kind === "in" ? "Income" : (f.cat === "Income" ? "Other" : f.cat);
    A.db.tx.push({ id: A.uid(), desc: f.desc, amount: amt, cat: cat, date: f.date || A.today() }); A.save(); A.track("tx"); A.closeSheet(); A.toast("Transaction saved"); A.refresh();
    if (amt < 0 && A.db.budgets[cat]) { var s = -sum(monthTx().filter(function (x) { return x.cat === cat && x.amount < 0; })); if (s > A.db.budgets[cat]) A.notify("Over budget: " + cat, "You've spent " + A.money(s) + " of " + A.money(A.db.budgets[cat]) + " this month."); }
  };
  A.acts.fDel = function (el) { A.db.tx = A.db.tx.filter(function (x) { return x.id !== el.getAttribute("data-id"); }); A.save(); A.refresh(); };
  A.forms.fBudgets = function (f) { Object.keys(A.db.budgets).forEach(function (c) { A.db.budgets[c] = Math.max(0, +f[c] || 0); }); A.save(); A.toast("Budgets saved"); A.go("overview"); };

  /* ======================= TRAVEL: itineraries + packing ======================= */
  A.CATS.travel = {
    version: 1,
    seed: function (s) {
      var t = A.today();
      function trip(name, dest, emoji, off, len, plan, pack) { var start = A.addDays(t, off); return { id: A.uid(), name: name, dest: dest, emoji: emoji, start: start, end: A.addDays(start, len - 1), items: plan.map(function (p) { return { id: A.uid(), day: p[0], time: p[1], title: p[2], note: p[3] || "" }; }), packing: pack.map(function (p, i) { return { id: A.uid(), item: p, done: i % 3 === 0 }; }) }; }
      var trips = s ? [
        trip("Lisbon long weekend", "Lisbon, Portugal", "🇵🇹", 21, 4, [[1, "09:30", "Land at LIS, taxi to Alfama", "Hotel check-in after 2pm"], [1, "19:00", "Dinner at a fado house"], [2, "10:00", "Tram 28 & São Jorge Castle"], [2, "16:00", "Pastéis de Belém"], [3, "08:30", "Day trip to Sintra", "Train from Rossio"], [4, "11:00", "LX Factory & fly home"]], ["Passport", "Adapter (Type F)", "Walking shoes", "Sunscreen", "Light jacket", "Camera"]),
        trip("Tofino surf escape", "Tofino, BC", "🏄", 45, 3, [[1, "12:00", "Ferry to Nanaimo, drive to Tofino"], [2, "08:00", "Surf lesson at Chesterman Beach"], [2, "18:30", "Sunset at Cox Bay"], [3, "10:00", "Rainforest trail, drive home"]], ["Wetsuit", "Rain gear", "Snacks for the drive", "Ferry booking"])
      ] : [];
      return { trips: trips, sel: trips[0] ? trips[0].id : null };
    },
    tabs: [
      { id: "trips", label: "Trips", icon: "plane", render: function (el) {
        var d = A.db;
        el.innerHTML = '<button class="btn primary" data-act="tNew">' + A.icon("plus", 16) + ' Plan a trip</button>' + (d.trips.length ? '<div class="trip-grid">' + d.trips.map(function (x) { var days = Math.ceil((new Date(x.start + "T12:00") - new Date(A.today() + "T12:00")) / 864e5); return '<button class="card trip" data-act="tOpen" data-id="' + x.id + '"><div class="trip-emoji">' + x.emoji + '</div><div class="grow"><b>' + esc(x.name) + '</b><div class="tiny muted">' + A.icon("map-pin", 12) + ' ' + esc(x.dest) + '</div><div class="tiny muted">' + A.niceDate(x.start) + ' – ' + A.niceDate(x.end) + '</div></div><span class="pill">' + (days > 0 ? "in " + days + " days" : days === 0 ? "today" : "past") + '</span></button>'; }).join("") + '</div>' : A.empty("plane", "No trips yet", "Plan your first adventure."));
      } },
      { id: "itinerary", label: "Itinerary", icon: "calendar", render: function (el) {
        var x = sel(); if (!x) { el.innerHTML = A.empty("calendar", "Pick a trip", "Choose a trip on the Trips tab."); return; }
        var n = Math.round((new Date(x.end + "T12:00") - new Date(x.start + "T12:00")) / 864e5) + 1;
        el.innerHTML = '<div class="card hero-card"><div class="huge">' + x.emoji + ' ' + esc(x.name) + '</div><span>' + esc(x.dest) + ' · ' + A.niceDate(x.start) + ' – ' + A.niceDate(x.end) + '</span></div>' +
          Array.from({ length: n }).map(function (_, i) { var day = i + 1, items = x.items.filter(function (it) { return it.day === day; }).sort(function (a, b) { return a.time.localeCompare(b.time); }); return '<div class="day"><h4>Day ' + day + ' <span class="muted tiny">' + A.niceDate(A.addDays(x.start, i)) + '</span></h4><ul class="timeline">' + items.map(function (it) { return '<li><span class="time">' + esc(it.time) + '</span><div class="grow"><b>' + esc(it.title) + '</b>' + (it.note ? '<div class="tiny muted">' + esc(it.note) + '</div>' : "") + '</div><button class="icon-btn sm" data-act="tDelItem" data-id="' + it.id + '" aria-label="Remove">' + A.icon("x", 14) + '</button></li>'; }).join("") + '</ul><button class="btn ghost sm" data-act="tAddItem" data-day="' + day + '">' + A.icon("plus", 14) + ' Add to day ' + day + '</button></div>'; }).join("") +
          (A.has("sharing") ? '<button class="btn ghost" data-act="shareText" data-text="' + esc(x.name + ": " + x.dest + ", " + A.niceDate(x.start) + " to " + A.niceDate(x.end)) + '">' + A.icon("share-2", 16) + ' Share trip</button>' : "");
      } },
      { id: "packing", label: "Packing", icon: "package", render: function (el) {
        var x = sel(); if (!x) { el.innerHTML = A.empty("package", "Pick a trip", "Choose a trip on the Trips tab."); return; }
        var done = x.packing.filter(function (p) { return p.done; }).length;
        el.innerHTML = '<p class="muted">' + x.emoji + ' ' + esc(x.name) + ' · ' + done + ' of ' + x.packing.length + ' packed</p><div class="meter"><i style="width:' + (x.packing.length ? done / x.packing.length * 100 : 0) + '%"></i></div><form data-form="tPack" class="row gap"><input name="item" required placeholder="Add an item" class="grow" aria-label="Packing item"><button class="btn primary">' + A.icon("plus", 16) + '</button></form><ul class="list">' + x.packing.map(function (p) { return '<li class="item check' + (p.done ? " done" : "") + '" data-act="tPackToggle" data-id="' + p.id + '"><span class="box">' + A.icon("check", 16) + '</span><span class="grow">' + esc(p.item) + '</span></li>'; }).join("") + '</ul>';
      } }
    ],
    search: function (q) { var out = []; A.db.trips.forEach(function (t) { if ((t.name + t.dest).toLowerCase().indexOf(q) >= 0) out.push({ title: t.emoji + " " + t.name, sub: t.dest, to: "trips" }); t.items.forEach(function (i) { if (i.title.toLowerCase().indexOf(q) >= 0) out.push({ title: i.title, sub: t.name + " · day " + i.day, to: "itinerary" }); }); }); return out; },
    stats: function () { return [["Trips", A.db.trips.length], ["Planned activities", A.db.trips.reduce(function (s, t) { return s + t.items.length; }, 0)], ["Items packed", A.db.trips.reduce(function (s, t) { return s + t.packing.filter(function (p) { return p.done; }).length; }, 0)]]; }
  };
  function sel() { return byId(A.db.trips, A.db.sel) || A.db.trips[0]; }
  A.acts.tOpen = function (el) { A.db.sel = el.getAttribute("data-id"); A.save(); A.go("itinerary"); };
  A.acts.tNew = function () { A.sheet("Plan a trip", '<form data-form="tNew" class="stack"><label class="field"><span>Trip name</span><input name="name" required placeholder="e.g. Tokyo in spring"></label><label class="field"><span>Destination</span><input name="dest" required></label><div class="row gap"><label class="field grow"><span>Start</span><input type="date" name="start" required value="' + A.addDays(A.today(), 14) + '"></label><label class="field grow"><span>End</span><input type="date" name="end" required value="' + A.addDays(A.today(), 17) + '"></label></div><button class="btn primary block">Create trip</button></form>'); };
  A.forms.tNew = function (f) { if (f.end < f.start) return A.toast("End date must be after the start"); var x = { id: A.uid(), name: f.name, dest: f.dest, emoji: A.pick(["🧳", "🗺️", "🏝️", "🏙️", "⛰️"]), start: f.start, end: f.end, items: [], packing: ["Passport or ID", "Phone charger", "Toiletries"].map(function (p) { return { id: A.uid(), item: p, done: false }; }) }; A.db.trips.push(x); A.db.sel = x.id; A.save(); A.closeSheet(); A.track("trip"); A.go("itinerary"); };
  A.acts.tAddItem = function (el) { A.sheet("Add activity", '<form data-form="tAddItem" class="stack"><input type="hidden" name="day" value="' + el.getAttribute("data-day") + '"><div class="row gap"><label class="field"><span>Time</span><input type="time" name="time" value="10:00"></label><label class="field grow"><span>Activity</span><input name="title" required></label></div><label class="field"><span>Note</span><input name="note"></label><button class="btn primary block">Add</button></form>'); };
  A.forms.tAddItem = function (f) { sel().items.push({ id: A.uid(), day: +f.day, time: f.time || "", title: f.title, note: f.note }); A.save(); A.closeSheet(); A.refresh(); };
  A.acts.tDelItem = function (el) { var x = sel(); x.items = x.items.filter(function (i) { return i.id !== el.getAttribute("data-id"); }); A.save(); A.refresh(); };
  A.forms.tPack = function (f) { sel().packing.push({ id: A.uid(), item: f.item, done: false }); A.save(); A.refresh(); };
  A.acts.tPackToggle = function (el) { var p = byId(sel().packing, el.getAttribute("data-id")); p.done = !p.done; A.save(); A.refresh(); };
})();
