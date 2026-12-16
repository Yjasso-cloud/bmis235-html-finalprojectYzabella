// The account server for The Scoop on the Dupes. It runs on Cloudflare.
//
// It keeps each person's username, scrambled password and makeup collections, so
// the same login works on a phone and a computer. Passwords are never saved as
// typed: each one is mixed with a random "salt" and scrambled 100,000 times (PBKDF2).
//
//   POST /api/signup       { username, password, collections }
//   POST /api/login        { username, password }
//   POST /api/logout
//   GET  /api/collections?rev=N      only sends them if they changed since N
//   PUT  /api/collections  { baseRev, collections }

import { DurableObject } from "cloudflare:workers";

// The GitHub Pages copy of the site is allowed to use this server too.
const FRIENDS = ["https://yjasso-cloud.github.io"];

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const SESSION_DAYS = 180;
const MAX_SESSIONS = 20;
const MAX_BODY = 1000000; // about 1 MB
const MAX_COLLECTIONS = 200;

const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s) => new Uint8Array(s.match(/../g).map((h) => parseInt(h, 16)));
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (text) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
async function scramble(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(salt), iterations: 100000 }, key, 256));
}
const same = (a, b) => a.length === b.length && crypto.subtle.timingSafeEqual(unhex(a), unhex(b));
const reply = (status, body) => ({ status, body });
const problem = (status, code, message) => reply(status, { code, error: message });

// One of these exists for every username (and a small counter for each internet address).
export class Account extends DurableObject {
  // Counts tries and says whether there are any left. Used to slow down password guessing.
  async allow(name, max, time) {
    const now = Date.now();
    let c = await this.ctx.storage.get("tries:" + name);
    if (!c || c.until < now) c = { n: 0, until: now + time };
    c.n++;
    await this.ctx.storage.put("tries:" + name, c);
    return c.n <= max;
  }

  // Same thing for internet addresses. The counter erases itself when time is up.
  async allowAddress(name, max, time) {
    const ok = await this.allow(name, max, time);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DAY);
    return ok;
  }
  async alarm() {
    if (!(await this.ctx.storage.get("user"))) await this.ctx.storage.deleteAll();
  }

  async newSession(username) {
    const secret = random(32);
    const now = Date.now();
    const sessions = ((await this.ctx.storage.get("sessions")) || []).filter((s) => s.until > now).slice(-(MAX_SESSIONS - 1));
    sessions.push({ id: await sha(secret), until: now + SESSION_DAYS * DAY });
    await this.ctx.storage.put("sessions", sessions);
    return username + "." + secret;
  }

  async signUp(username, display, password, collections) {
    const taken = () => problem(409, "taken", "That username is taken. Pick another one, or log in if it's yours.");
    if (await this.ctx.storage.get("user")) return taken();
    const salt = random(16);
    const hash = await scramble(password, salt);
    if (await this.ctx.storage.get("user")) return taken(); // someone else got it while we were scrambling
    await this.ctx.storage.put({ user: { display, salt, hash, created: Date.now() }, data: { rev: 1, collections } });
    return reply(200, { token: await this.newSession(username), display, rev: 1, collections });
  }

  async logIn(username, password) {
    const user = await this.ctx.storage.get("user");
    if (!user) return problem(404, "no_account", "There's no account with that username yet. Check the spelling. If you made it on another device before accounts went online, log in there once first.");
    if (!(await this.allow("login", 10, 15 * MINUTE))) {
      return problem(429, "slow_down", "Too many wrong tries. Wait 15 minutes, then try again.");
    }
    if (!same(await scramble(password, user.salt), user.hash)) return problem(401, "wrong_password", "Wrong password. Capital letters count.");
    await this.ctx.storage.delete("tries:login");
    const data = await this.ctx.storage.get("data");
    return reply(200, { token: await this.newSession(username), display: user.display, rev: data.rev, collections: data.collections });
  }

  async hasSession(id) {
    return ((await this.ctx.storage.get("sessions")) || []).some((s) => s.id === id && s.until > Date.now());
  }
  async logOut(id) {
    const sessions = (await this.ctx.storage.get("sessions")) || [];
    if (sessions.some((s) => s.id === id)) await this.ctx.storage.put("sessions", sessions.filter((s) => s.id !== id));
    return reply(200, { ok: true });
  }

  async read(id, rev) {
    if (!(await this.hasSession(id))) return problem(401, "logged_out", "Please log in again.");
    const data = await this.ctx.storage.get("data");
    return data.rev === rev ? reply(200, { rev, same: true }) : reply(200, data);
  }
  // Saves only if this device had the newest copy. If not, it gets the newest copy
  // back (409), combines the two, and tries again.
  async write(id, baseRev, collections) {
    if (!(await this.hasSession(id))) return problem(401, "logged_out", "Please log in again.");
    const data = await this.ctx.storage.get("data");
    if (data.rev !== baseRev) return reply(409, { code: "newer", rev: data.rev, collections: data.collections });
    await this.ctx.storage.put("data", { rev: data.rev + 1, collections });
    return reply(200, { rev: data.rev + 1 });
  }
}

const goodCollections = (list) => Array.isArray(list) && list.length <= MAX_COLLECTIONS &&
  list.every((c) => c && typeof c === "object" && typeof c.id === "string" && Array.isArray(c.inv) && Array.isArray(c.cart));

async function api(request, env, url) {
  const account = (name) => env.ACCOUNTS.get(env.ACCOUNTS.idFromName(name));
  const route = request.method + " " + url.pathname;

  let body = {};
  if (request.method === "POST" || request.method === "PUT") {
    const text = await request.text();
    if (text.length > MAX_BODY) return problem(413, "too_big", "That's too much to save.");
    try { body = JSON.parse(text || "{}") || {}; } catch (e) { return problem(400, "bad", "That didn't look right."); }
  }

  if (route === "POST /api/signup" || route === "POST /api/login") {
    const display = String(body.username || "").trim();
    const username = display.toLowerCase();
    const password = String(body.password || "");
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
      return problem(400, "bad_username", "Usernames are 3 to 30 letters or numbers (dots, dashes and underscores are OK too).");
    }
    if (!password || password.length > 200) return problem(400, "bad_password", "Type a password (up to 200 characters).");
    const signup = route === "POST /api/signup";
    const who = request.headers.get("CF-Connecting-IP") || "unknown";
    const ok = await account("address:" + who).allowAddress(signup ? "signup" : "login", signup ? 30 : 100, 60 * MINUTE);
    if (!ok) return problem(429, "slow_down", "Too many tries from this internet connection. Wait an hour, then try again.");
    if (!signup) return account(username).logIn(username, password);
    const collections = body.collections || [];
    if (!goodCollections(collections)) return problem(400, "bad", "Those collections didn't look right.");
    return account(username).signUp(username, display, password, collections);
  }

  // Everything else needs you to be logged in.
  const m = /^Bearer ([a-z0-9._-]{3,30})\.([0-9a-f]{64})$/.exec(request.headers.get("Authorization") || "");
  if (!m) return problem(401, "logged_out", "Please log in again.");
  const mine = account(m[1]);
  const id = await sha(m[2]);
  if (route === "GET /api/collections") return mine.read(id, Number(url.searchParams.get("rev")));
  if (route === "PUT /api/collections") {
    if (!goodCollections(body.collections)) return problem(400, "bad", "Those collections didn't look right.");
    return mine.write(id, Number(body.baseRev), body.collections);
  }
  if (route === "POST /api/logout") return mine.logOut(id);
  return problem(404, "not_found", "Nothing here.");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    const headers = { "Cache-Control": "no-store", "Vary": "Origin" };
    const origin = request.headers.get("Origin");
    if (FRIENDS.includes(origin)) {
      headers["Access-Control-Allow-Origin"] = origin;
      headers["Access-Control-Allow-Methods"] = "GET, POST, PUT";
      headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
      headers["Access-Control-Max-Age"] = "86400";
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    let r;
    try { r = await api(request, env, url); }
    catch (e) { console.error(e); r = problem(500, "server", "The account server had a problem. Try again in a minute."); }
    return Response.json(r.body, { status: r.status, headers });
  }
};
