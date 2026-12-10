// Accounts and saved collections.
//
// This site is hosted on GitHub Pages, which has no server to keep accounts.
// So accounts live in this browser's storage (localStorage) on this device.
// Passwords are never stored as typed: each one is mixed with a random "salt"
// and run through SHA-256, and only that result is saved.
// This is fine for a class project. A real store would keep accounts on a server.

const Accounts = (() => {
  const KEY = "scoop.accounts.v1";
  const SESSION = "scoop.session.v1";

  const readAll = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  };
  const writeAll = (all) => {
    try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch (e) { return false; }
  };
  const norm = (u) => String(u || "").trim().toLowerCase();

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

  async function signUp(username, password) {
    const u = norm(username);
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error("Usernames are 3 to 30 letters or numbers (dots, dashes and underscores are OK too).");
    if (String(password).length < 6) throw new Error("Use a password with at least 6 characters.");
    const all = readAll();
    if (all[u]) throw new Error("That username is taken on this device. Log in instead, or pick another name.");
    const salt = newSalt();
    all[u] = { display: String(username).trim(), salt, hash: await hash(password, salt), created: Date.now(), collections: [] };
    if (!writeAll(all)) throw new Error("This browser isn't letting the site save anything. Private browsing can do this.");
    localStorage.setItem(SESSION, u);
    return u;
  }

  async function logIn(username, password) {
    const u = norm(username);
    const acct = readAll()[u];
    if (!acct || (await hash(password, acct.salt)) !== acct.hash) throw new Error("Wrong username or password.");
    localStorage.setItem(SESSION, u);
    return u;
  }

  function logOut() { localStorage.removeItem(SESSION); }
  function current() {
    const u = localStorage.getItem(SESSION);
    return u && readAll()[u] ? u : null;
  }
  function displayName(u) { const a = readAll()[u]; return a ? a.display : u; }

  function collections(u) { const a = readAll()[u]; return a ? a.collections : []; }
  function saveCollections(u, list) {
    const all = readAll();
    if (!all[u]) return;
    all[u].collections = list;
    writeAll(all);
  }

  return { signUp, logIn, logOut, current, displayName, collections, saveCollections };
})();
