/* App Builder: local persistence for projects, templates and settings (localStorage) */
(function () {
  "use strict";
  var D = window.AB_DATA, K = { projects: "ab:projects", templates: "ab:templates", settings: "ab:settings" };
  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alert("Your browser storage is full. Export a backup and delete old projects to free space."); return false; } }
  function uid() { return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function normalize(a) { var o = clone(D.EMPTY); Object.keys(a || {}).forEach(function (k) { if (k in o) o[k] = a[k]; }); o.features = Array.isArray(o.features) ? o.features : []; o.platforms = Array.isArray(o.platforms) ? o.platforms : []; o.auth = Array.isArray(o.auth) ? o.auth : []; o.needsAuth = !!o.needsAuth; return o; }

  var S = {
    uid: uid, clone: clone, normalize: normalize,
    projects: function () { return read(K.projects, []); },
    get: function (id) { return S.projects().filter(function (p) { return p.id === id; })[0] || null; },
    save: function (p) { var all = S.projects(), i = all.findIndex(function (x) { return x.id === p.id; }); p.updatedAt = Date.now(); if (i >= 0) all[i] = p; else all.unshift(p); write(K.projects, all); return p; },
    create: function (answers, extra) { var p = Object.assign({ id: uid(), answers: normalize(answers), createdAt: Date.now(), updatedAt: Date.now(), status: "draft", step: 0, version: 0, builtAt: null, trialStart: null, history: [] }, extra || {}); return S.save(p); },
    remove: function (id) { write(K.projects, S.projects().filter(function (p) { return p.id !== id; })); try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("app:" + id + ":") === 0) localStorage.removeItem(k); }); } catch (e) {} },
    duplicate: function (id) { var p = S.get(id); if (!p) return null; var a = clone(p.answers); a.appName = (a.appName || "Untitled") + " copy"; return S.create(a, { step: 1 }); },
    build: function (p) { p.version = (p.version || 0) + 1; p.builtAt = Date.now(); p.status = "built"; if (!p.trialStart) p.trialStart = Date.now(); p.history = (p.history || []).concat([{ v: p.version, at: p.builtAt, name: p.answers.appName, category: p.answers.category, features: p.answers.features.length }]).slice(-20); return S.save(p); },
    trialLeft: function (p) { if (!p.trialStart) return 7; return Math.max(0, 7 - Math.floor((Date.now() - p.trialStart) / 864e5)); },
    templates: function () { return read(K.templates, []); },
    saveTemplate: function (name, answers) { var t = S.templates(); var a = clone(answers); var tpl = { id: "t" + uid().slice(1), name: name, answers: a, createdAt: Date.now(), uses: 0 }; t.unshift(tpl); write(K.templates, t); return tpl; },
    useTemplate: function (id) { var t = S.templates(), x = t.filter(function (y) { return y.id === id; })[0]; if (!x) return null; x.uses = (x.uses || 0) + 1; write(K.templates, t); return clone(x.answers); },
    removeTemplate: function (id) { write(K.templates, S.templates().filter(function (t) { return t.id !== id; })); },
    renameTemplate: function (id, name) { var t = S.templates(); t.forEach(function (x) { if (x.id === id) x.name = name; }); write(K.templates, t); },
    settings: function () { return read(K.settings, { theme: "auto", device: "phone", sort: "updated" }); },
    setSetting: function (k, v) { var s = S.settings(); s[k] = v; write(K.settings, s); },
    exportOne: function (p) { return { format: "app-builder-project", formatVersion: 1, exportedAt: new Date().toISOString(), project: { id: p.id, answers: p.answers, createdAt: p.createdAt, version: p.version, history: p.history } }; },
    exportAll: function () { return { format: "app-builder-backup", formatVersion: 1, exportedAt: new Date().toISOString(), projects: S.projects(), templates: S.templates() }; },
    importData: function (obj) {
      var added = { projects: 0, templates: 0 };
      function addProject(p) { if (!p || !p.answers) return; var n = S.create(p.answers, { version: 0, history: p.history || [], step: 8 }); added.projects++; return n; }
      if (obj && obj.format === "app-builder-project") addProject(obj.project);
      else if (obj && obj.format === "app-builder-backup") {
        (obj.projects || []).forEach(addProject);
        var t = S.templates(); (obj.templates || []).forEach(function (x) { if (x && x.answers && !t.some(function (y) { return y.id === x.id; })) { t.push(x); added.templates++; } }); write(K.templates, t);
      } else if (Array.isArray(obj)) obj.forEach(function (x) { addProject(x.project || x); });
      else if (obj && obj.answers) addProject(obj);
      else if (obj && obj.appName !== undefined) addProject({ answers: obj });
      else throw new Error("This file isn't an App Builder project or backup.");
      return added;
    }
  };
  window.AB_STORE = S;
})();
