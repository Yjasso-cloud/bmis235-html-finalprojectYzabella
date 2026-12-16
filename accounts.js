// Accounts and saved collections.
//
// Accounts live on the account server (server/worker.js, hosted on Cloudflare), so
// the same login works on your phone and your computer. This file talks to it.
// A copy of your collections is also kept in this browser while you're logged in,
// so the site stays fast and nothing is lost if the internet drops.

const Accounts = (() => {
  // The Cloudflare address of this site. The GitHub Pages copy needs it to reach the
  // account server. If it were empty, the GitHub copy would keep accounts in the browser only.
  const CLOUD_SITE = "https://bmis235-html-finalprojectyzabella.yzabella652.workers.dev";

  const onGitHub = /\.github\.io$/.test(location.hostname);
  const online = location.protocol !== "file:" && (!onGitHub || !!CLOUD_SITE);
  const API = onGitHub ? CLOUD_SITE.replace(/\/$/, "") : "";

  const KEY = "scoop.accounts.v1";
  const SESSION = "scoop.session.v1";

  const readAll = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  };
  const writeAll = (all) => {
    try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch (e) { return false; }
  };
  const entry = (u) => readAll()[u] || null;
  function patch(u, changes) {
    const all = readAll();
    if (!all[u]) return;
    Object.assign(all[u], changes);
    writeAll(all);
  }
  const norm = (u) => String(u || "").trim().toLowerCase();
  // An account made before the server existed. It's only in this browser until its owner logs in.
  const isOld = (a) => !!a && !a.online;

  async function hash(password, salt) {
    const bytes = new TextEncoder().encode(salt + ":" + password);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", bytes);
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    // Very old browsers only: a simple fallback so the site still works.
    let h = 0;
    for (const b of bytes) h = (h * 31 + b) >>> 0;
    return "f" + h.toString(16);
  }
  const newSalt = () => {
    const a = new Uint8Array(16);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 256));
    return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  const matches = async (a, password) => (await hash(password, a.salt)) === a.hash;

  // ---------- talking to the server ----------
  async function call(method, path, body, token, keepalive) {
    let r, data;
    try {
      const headers = {};
      if (body) headers["Content-Type"] = "application/json";
      if (token) headers.Authorization = "Bearer " + token;
      r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined, keepalive: !!keepalive });
      data = await r.json();
    } catch (e) {
      throw Object.assign(new Error("We can't reach the account server. Check your internet and try again."), { code: "offline" });
    }
    if (!r.ok) throw Object.assign(new Error(data.error || "Something went wrong. Try again."), { code: data.code, data });
    return data;
  }

  // Your exact spot stays on your device. The server only gets it to about half a mile.
  const forServer = (list) => list.map((c) => (c.loc && c.loc.label === "Your current location"
    ? Object.assign({}, c, { loc: Object.assign({}, c.loc, { lat: Math.round(c.loc.lat * 100) / 100, lon: Math.round(c.loc.lon * 100) / 100 }) }) : c));
  const stamps = (list) => Object.fromEntries(list.map((c) => [c.id, c.updated]));

  // Combine this device's collections with the server's. "base" is what both had the last
  // time they matched, so we can tell which side changed. If both did, the newest wins.
  function combine(mine, theirs, base) {
    const out = [];
    const their = new Map(theirs.map((c) => [c.id, c]));
    mine.forEach((c) => {
      const t = their.get(c.id);
      const iChanged = c.updated !== base[c.id];
      if (t) {
        const theyChanged = t.updated !== base[c.id];
        out.push(iChanged && (!theyChanged || c.updated >= t.updated) ? c : t);
        their.delete(c.id);
      } else if (iChanged) out.push(c); // new here (or changed here after another device deleted it)
    });
    their.forEach((t) => { if (!(t.id in base) || t.updated !== base[t.id]) out.push(t); }); // new on the server
    return out;
  }

  // ---------- keeping this device and the server the same ----------
  let onChange = () => {};   // (username, collections): another device changed something
  let onStatus = () => {};   // ("saved" | "saving" | "offline")
  let onLoggedOut = () => {}; // the login ran out
  let timer, busy = false, again = false;

  async function sync(u) {
    if (!online || current() !== u) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      for (let tries = 0; tries < 5; tries++) {
        const a = entry(u);
        if (!a || !a.online) break;
        if (!a.dirty) {
          const r = await call("GET", "/api/collections?rev=" + a.rev, null, a.token);
          const now = entry(u);
          if (!now || now.token !== a.token) break;
          if (r.same) { onStatus("saved"); break; }
          if (now.dirty) continue; // something changed here while we were asking
          patch(u, { rev: r.rev, base: stamps(r.collections), collections: r.collections });
          onChange(u, r.collections);
          onStatus("saved");
          break;
        }
        onStatus("saving");
        try {
          const r = await call("PUT", "/api/collections", { baseRev: a.rev, collections: forServer(a.collections) }, a.token);
          const now = entry(u);
          if (!now || now.token !== a.token) break;
          const done = now.dirty === a.dirty;
          patch(u, { rev: r.rev, base: stamps(a.collections), dirty: done ? 0 : now.dirty });
          if (done) { onStatus("saved"); break; }
        } catch (e) {
          if (e.code !== "newer") throw e;
          const now = entry(u);
          if (!now || now.token !== a.token) break;
          const list = combine(now.collections, e.data.collections, now.base || {});
          patch(u, { rev: e.data.rev, base: stamps(e.data.collections), collections: list, dirty: now.dirty + 1 });
          onChange(u, list);
        }
      }
    } catch (e) {
      if (e.code === "logged_out") {
        localStorage.removeItem(SESSION); // the copy in this browser stays, and is combined at the next login
        onLoggedOut();
      } else onStatus("offline");
    } finally {
      busy = false;
      if (again) { again = false; sync(u); }
    }
  }
  if (online) {
    const check = () => { const u = current(); if (u && document.visibilityState === "visible") sync(u); };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") return check();
      // Leaving the page: send anything that hasn't been saved yet.
      const u = current(), a = u && entry(u);
      if (a && a.dirty) { clearTimeout(timer); sync(u); }
    });
    window.addEventListener("online", check);
    setInterval(check, 30000);
  }

  // Start using an online account in this browser.
  function remember(u, r, extra) {
    const all = readAll();
    const before = all[u];
    let list = r.collections, dirty = 0;
    if (extra && before) {
      // Bring along collections that only this browser had.
      list = combine(before.collections || [], r.collections, before.online ? before.base || {} : {});
      const was = stamps(r.collections), is = stamps(list);
      if (Object.keys(was).length !== Object.keys(is).length || Object.keys(is).some((k) => is[k] !== was[k])) dirty = 1;
    }
    all[u] = { display: r.display, online: true, token: r.token, rev: r.rev, base: stamps(r.collections), collections: list, dirty };
    if (!writeAll(all)) throw new Error("This browser isn't letting the site save anything. Private browsing can do this.");
    localStorage.setItem(SESSION, u);
    if (dirty) setTimeout(() => sync(u), 0);
    return u;
  }

  // ---------- sign up, log in, log out ----------
  async function signUp(username, password) {
    const u = norm(username);
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error("Usernames are 3 to 30 letters or numbers (dots, dashes and underscores are OK too).");
    if (!String(password).length) throw new Error("Type a password.");
    const a = entry(u);
    if (isOld(a)) {
      if (online && (await matches(a, password))) return logIn(username, password);
      throw new Error("That username is taken on this device. Log in instead, or pick another name.");
    }
    if (online) return remember(u, await call("POST", "/api/signup", { username: String(username).trim(), password }));
    const all = readAll();
    const salt = newSalt();
    all[u] = { display: String(username).trim(), salt, hash: await hash(password, salt), created: Date.now(), collections: [] };
    if (!writeAll(all)) throw new Error("This browser isn't letting the site save anything. Private browsing can do this.");
    localStorage.setItem(SESSION, u);
    return u;
  }

  async function logIn(username, password) {
    const u = norm(username);
    const a = entry(u);
    const oldOk = isOld(a) && (await matches(a, password));
    const useOld = () => { localStorage.setItem(SESSION, u); return u; };
    if (!online) {
      if (!a) throw new Error("There's no account with that username in this browser. Accounts here only work on the device where you made them.");
      if (!oldOk) throw new Error("Wrong password. Capital letters count.");
      return useOld();
    }
    try {
      return remember(u, await call("POST", "/api/login", { username, password }), true);
    } catch (e) {
      if (e.code === "no_account" && isOld(a)) {
        if (!oldOk) throw new Error("Wrong password. Capital letters count.");
        // First login since the server was added: move this account online.
        return remember(u, await call("POST", "/api/signup", { username: a.display, password, collections: forServer(a.collections) }), true);
      }
      if (e.code === "wrong_password" && oldOk) {
        throw new Error("That username is already online with a different password. If it's yours, log in with that password and your collections from this browser will be added to it.");
      }
      if (e.code === "offline" && oldOk) return useOld();
      throw e;
    }
  }

  async function logOut() {
    const u = current(), a = u && entry(u);
    if (a && a.online) {
      clearTimeout(timer);
      if (a.dirty) await sync(u);
      const now = entry(u);
      if (now && !now.dirty) { // everything is on the server, so don't leave a copy behind
        const all = readAll();
        delete all[u];
        writeAll(all);
      }
      call("POST", "/api/logout", {}, a.token).catch(() => {});
    }
    localStorage.removeItem(SESSION);
  }

  function current() {
    const u = localStorage.getItem(SESSION);
    const a = u && entry(u);
    return a ? u : null;
  }
  function displayName(u) { const a = entry(u); return a ? a.display : u; }
  // Logged in here, but the account hasn't moved to the server yet.
  const needsMove = (u) => online && isOld(entry(u));

  function collections(u) { const a = entry(u); return a ? a.collections : []; }
  function saveCollections(u, list) {
    const a = entry(u);
    if (!a) return;
    patch(u, a.online ? { collections: list, dirty: (a.dirty || 0) + 1 } : { collections: list });
    if (!a.online) return;
    onStatus("saving");
    clearTimeout(timer);
    timer = setTimeout(() => sync(u), 700);
  }
  function listen(fns) { onChange = fns.change; onStatus = fns.status; onLoggedOut = fns.loggedOut; }

  return { online, signUp, logIn, logOut, current, displayName, needsMove, collections, saveCollections, sync, listen };
})();
