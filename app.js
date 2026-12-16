// The Scoop on the Dupes: makeup inventory, budget, dupes, where to buy them,
// and a cart that can't go over budget.

const $ = (id) => document.getElementById(id);
const money = (n) => "$" + (Math.round(n * 100) / 100).toFixed(2);
const cents = (n) => Math.round(n * 100) / 100;

const CATEGORIES = ["Foundation", "Concealer", "Powder", "Setting spray", "Primer", "Blush", "Bronzer",
  "Eyeshadow", "Eyeliner", "Mascara", "Brow", "Lip", "Other"];
const STATUS = { have: "Have", low: "Running low", need: "Need" };

// ---------- who's logged in, and which collection is open ----------
// Everything is saved under your account (see accounts.js).
const blankCollection = (name) => ({
  id: "c" + Date.now() + Math.random().toString(36).slice(2, 6), name, created: Date.now(), updated: Date.now(),
  budget: 30, tax: DEFAULT_TAX, taxNote: "", inv: [], cart: [], prices: {}, ship: {}, storePrices: {}, loc: null, radius: 25, near: null, mode: {}
});
let user = null;                    // username of whoever is logged in
let cols = [];                      // their collections
let state = blankCollection("");    // the collection that's open right now
let nav = { screen: "auth", panel: "collection", focus: null, tab: "makeup" };
let filter = "All";
let search = "";   // text typed in the makeup search box

function saveAll() { if (user) Accounts.saveCollections(user, cols); }
function save() {
  if (!user || !cols.includes(state)) return;
  state.updated = Date.now();
  saveAll();
}

// Bring over makeup saved by the older version of the site (before accounts).
function importOld() {
  try {
    const old = JSON.parse(localStorage.getItem("dupeBudget.v1"));
    if (!old || (!(old.inv || []).length && !(old.cart || []).length)) return;
    cols.push(Object.assign(blankCollection("My makeup"), {
      budget: old.budget ?? 30, tax: old.tax ?? DEFAULT_TAX, inv: old.inv || [], cart: old.cart || [],
      prices: old.prices || {}, mode: old.mode || {}, loc: old.loc || null, near: old.near || null, radius: old.radius || 25
    }));
    saveAll();
    localStorage.removeItem("dupeBudget.v1");
  } catch (e) { /* nothing to bring over */ }
}

// ---------- math ----------
const rate = () => (Number(state.tax) || 0) / 100;
const budget = () => Math.max(0, Number(state.budget) || 0);
const withTax = (amount) => cents(amount * (1 + rate()));
const subtotal = () => cartPlan().goods;
const shippingTotal = () => cartPlan().shipping;
function total() { const p = cartPlan(); return cents(withTax(p.goods) + p.shipping); }
const left = () => cents(budget() - total());

// "What if": tries a change to the cart, runs the math, then puts everything back.
function whatIf(change, math) {
  const { cart, mode } = state;
  state.cart = cart.slice();
  state.mode = Object.assign({}, mode);
  try { change(); return math(); } finally { state.cart = cart; state.mode = mode; }
}
// Put a dupe in the (what if) cart, online or in store, in place of "old" ones.
function tryDupe(key, price, kind, old) {
  return () => {
    state.cart = state.cart.filter((c) => c.key !== key && !old.includes(c)).concat({ key, price, label: "" });
    if (kind === "online") state.mode[key] = "online"; else delete state.mode[key];
  };
}

// ---------- shipping ----------
// What an order of this size costs to ship. Your own number beats ours.
// fee is null when we don't know it yet.
function shippingFor(site, amount) {
  const rule = SHIPPING[site] || {};
  if (rule.min && amount >= rule.min) return { fee: 0, rule, free: true };
  const typed = state.ship[site];
  const fee = typed !== undefined ? typed : rule.fee;
  return { fee: fee === undefined ? null : fee, rule, free: false };
}

// ---------- helpers ----------
const productById = (id) => PRODUCTS.find((p) => p.id === id);
const dupeKey = (pid, i) => pid + ":" + i;
function dupePrice(pid, i) {
  const k = dupeKey(pid, i);
  return k in state.prices ? state.prices[k] : productById(pid).dupes[i].price;
}
function newItem(name, cat, pid, status) {
  return { key: "i" + Date.now() + Math.random().toString(36).slice(2, 6), name, cat, pid: pid || null, status: status || "have" };
}
const wanted = (i) => i.status === "low" || i.status === "need";

// ---------- shade picker ----------
// Shades picked on the Add makeup cards before the product is added.
const pendingShade = {};
// Which of the Need / Running low / Have boxes are open (they start closed).
const openBoxes = new Set();
let toastTimer;
function toast(msg, time) {
  const t = $("toast");
  t.innerHTML = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), time || 3200);
}

// ---------- undo ----------
// Before a change to the cart, snapshot() keeps a copy. The message then shows an
// Undo button that puts it back. Making any other change ends the chance to undo.
let undo = null;
function snapshot() {
  return {
    col: state,
    cart: state.cart.slice(),
    mode: Object.assign({}, state.mode),
    inv: state.inv.map((i) => ({ key: i.key, status: i.status, bought: i.bought }))
  };
}
function toastUndo(msg, before) {
  undo = before;
  toast(`${msg} <button type="button" class="linkbtn" data-undo>Undo</button>`, 8000);
}
function restore(before) {
  state.cart = before.cart;
  state.mode = before.mode;
  before.inv.forEach((b) => {
    const item = state.inv.find((i) => i.key === b.key);
    if (!item) return;
    item.status = b.status;
    if (b.bought) item.bought = b.bought; else delete item.bought;
  });
}
function dropUndo() {
  if (!undo) return;
  undo = null;
  $("toast").classList.remove("show");
}
const shadeSwatch = (hex) => `<span class="sw" style="background:${hex || "linear-gradient(135deg,#f3d6c3,#c98a6a,#7a4a32)"}"></span>`;
// A dropdown that shows every shade with its color. ctx is "new:<productId>" on
// the Add makeup cards or "item:<key>" for makeup already in the collection.
function shadePicker(ctx, list, current, label) {
  if (!list || !list.length) return "";
  const cur = current ? list.find((s) => s.name === current.name) || current : null;
  if (list.length === 1 && !current) {
    return `<p class="shadeone">${shadeSwatch(list[0].hex)} Shade: <b>${esc(list[0].name)}</b></p>`;
  }
  const search = list.length > 10
    ? `<input class="shadesearch" type="search" placeholder="Search ${list.length} shades" aria-label="Search shades" autocomplete="off">` : "";
  return `<details class="shadepick" data-shadebox="${esc(ctx)}">
    <summary aria-label="${esc(label || "Pick a shade")}">${cur ? shadeSwatch(cur.hex) + `<span class="shadename">${esc(cur.name)}</span>`
      : `${shadeSwatch("")}<span class="shadename muted">Pick shade</span>`}<span class="shadecaret" aria-hidden="true">▾</span></summary>
    <div class="shadelist">
      ${search}
      <div class="shadeopts" role="listbox" aria-label="${esc(label || "Shades")}">
        ${list.map((s) => `<button type="button" class="shadeopt ${cur && cur.name === s.name ? "on" : ""}" role="option"
          aria-selected="${!!(cur && cur.name === s.name)}" data-shade-ctx="${esc(ctx)}" data-shade-name="${esc(s.name)}" data-shade-hex="${s.hex}">
          ${shadeSwatch(s.hex)}<span>${esc(s.name)}${s.note ? `<small>${esc(s.note)}</small>` : ""}</span></button>`).join("")}
      </div>
      <button type="button" class="shadeown" data-shade-own="${esc(ctx)}">✏️ My shade isn't here: type it</button>
      ${cur ? `<button type="button" class="shadeown clear" data-shade-clear="${esc(ctx)}">Clear shade</button>` : ""}
      <p class="shadefine">Colors are close, not exact. Check the swatch at the store.</p>
    </div>
  </details>`;
}
// Save a picked shade to the right place.
function setShade(ctx, shade) {
  const [kind, id] = [ctx.slice(0, ctx.indexOf(":")), ctx.slice(ctx.indexOf(":") + 1)];
  if (kind === "new") {
    if (shade) pendingShade[id] = shade; else delete pendingShade[id];
    renderGrid();
    return;
  }
  const item = state.inv.find((i) => i.key === id);
  if (!item) return;
  if (shade) item.shade = shade; else delete item.shade;
  update();
}
// Links so people can research a product themselves.
const shopUrl = (q) => "https://www.google.com/search?tbm=shop&q=" + encodeURIComponent(q);
const reviewsUrl = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q + " reviews ratings");
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const mi = (d) => (d < 10 ? d.toFixed(1) : Math.round(d)) + " mi";
function flash(msg) {
  const w = $("warn");
  w.textContent = msg;
  w.classList.add("show");
  clearTimeout(flash.t);
  flash.t = setTimeout(() => { if (total() <= budget()) w.classList.remove("show"); }, 6000);
}

// ---------- step 1: where are you shopping? ----------
async function findStores(getSpot) {
  const col = state; // keep saving to this collection even if you switch while it searches
  const redraw = () => { col.updated = Date.now(); if (col === state) update(); else saveAll(); };
  const status = $("locStatus");
  status.className = "locstatus";
  status.textContent = "Finding your location…";
  let spot;
  try {
    spot = await getSpot();
  } catch (e) {
    status.className = "locstatus err";
    status.textContent = e.message || "We couldn't find that place. Try a 5-digit ZIP code.";
    return;
  }
  col.loc = spot;
  col.near = null;

  // Set the sales tax for this place automatically.
  const t = await Tax.forSpot(spot);
  if (t.rate != null) {
    col.tax = t.rate;
    col.taxNote = `Set automatically: ${t.rate}% (${t.note}). You can still change it.`;
    if (col === state) $("tax").value = t.rate;
  }
  if (col === state) renderTaxNote();
  redraw();
  status.textContent = `Finding stores near ${spot.label}… this takes about 10 seconds.`;
  try {
    const near = await Stores.nearby(spot, col.radius, (msg) => { status.textContent = `Near ${spot.label}: ${msg}`; });
    col.near = near;
    const count = Object.values(near).reduce((s, l) => s + l.length, 0);
    status.textContent = count ? "" : `No stores found within ${col.radius} miles. Try a bigger distance.`;
  } catch (e) {
    status.className = "locstatus err";
    status.textContent = e.message;
  }
  redraw();
}

function renderTaxNote() {
  $("taxNote").textContent = state.taxNote || "9.1% is Spokane's combined sales tax (Nov 2026). Enter your ZIP code and the tax is set for you.";
}

// When we know where you are but the store map is down.
const whereText = () => (state.loc ? (state.loc.label === "Your current location" ? `${state.loc.lat.toFixed(3)},${state.loc.lon.toFixed(3)}` : state.loc.label) : "");

function renderStoreList() {
  const box = $("storeList");
  if (!state.loc) { box.innerHTML = ""; return; }
  if (!state.near) {
    box.innerHTML = `<p class="nearhead">Find these stores near <b>${esc(state.loc.label)}</b>
        <button type="button" class="linkbtn" id="clearLoc">change</button></p>
      <ul class="storelist">${Object.values(CHAINS).map((c) => `<li><b>${esc(c.label)}</b><span></span>
        <a href="${Stores.searchNear(c.label, whereText())}" target="_blank" rel="noopener">Open in Google Maps ↗</a></li>`).join("")}</ul>`;
    return;
  }
  const rows = Object.entries(CHAINS).map(([k, c]) => {
    const s = state.near[k] && state.near[k][0];
    if (!s) return `<li class="none"><b>${esc(c.label)}</b><span>none within ${state.radius} mi</span></li>`;
    return `<li><b>${esc(c.label)}</b><span>${mi(s.dist)}${s.addr ? " · " + esc(s.addr) : ""}</span>
      <a href="${Stores.mapsUrl(s)}" target="_blank" rel="noopener">Directions ↗</a></li>`;
  }).join("");
  box.innerHTML = `<p class="nearhead">Closest stores to <b>${esc(state.loc.label)}</b>
      <button type="button" class="linkbtn" id="clearLoc">change</button></p>
    <ul class="storelist">${rows}</ul>`;
}

// ---------- step 2: inventory ----------
function fillPickers() {
  $("invCat").innerHTML = CATEGORIES.map((c) => `<option>${c}</option>`).join("");
  const types = ["All", ...CATEGORIES.filter((c) => PRODUCTS.some((p) => p.type === c))];
  $("catFilter").innerHTML = types.map((t) => `<button type="button" data-cat="${esc(t)}">${esc(t)}</button>`).join("");
}

function renderGrid() {
  document.querySelectorAll("#catFilter button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === filter));
  // Every word you type has to match the brand, name or type (capital letters and accents don't matter).
  const plain = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "");
  const words = plain(search).split(/\s+/).filter(Boolean);
  const list = PRODUCTS.filter((p) => (filter === "All" || p.type === filter) &&
    words.every((w) => plain(`${p.brand} ${p.name} ${p.type}`).includes(w)));
  if (!list.length) {
    $("productGrid").innerHTML = `<p class="empty">No makeup matches "${esc(search)}"${filter !== "All" ? ` in ${esc(filter)}` : ""}.
      Try another word, pick "All", or add it yourself below with "Not on the list? Add your own".</p>`;
    return;
  }
  $("productGrid").innerHTML = list.map((p) => {
    const owned = state.inv.some((i) => i.pid === p.id);
    const full = p.brand + " " + p.name;
    return `<div class="pcard ${owned ? "owned" : ""}">
      ${productPic(p.id, p.type, full)}
      <p class="dbrand">${esc(p.brand)}</p>
      <p class="pname">${esc(p.name)}</p>
      <p class="pprice">${p.price ? "about " + money(p.price) : "&nbsp;"} · ${esc(p.type)}</p>
      <p class="plinks"><a href="${reviewsUrl(full)}" target="_blank" rel="noopener">Reviews ↗</a></p>
      ${owned ? "" : shadePicker("new:" + p.id, SHADES[p.id], pendingShade[p.id], "Shade for " + full)}
      <button class="btn ${owned ? "ghost" : ""}" type="button" data-have="${p.id}" ${owned ? "disabled" : ""}>${owned ? "✓ In this collection" : "+ Add to collection"}</button>
    </div>`;
  }).join("");
}

function cheapestFor(item) {
  if (!item.pid) return null;
  const p = productById(item.pid);
  return Math.min(...p.dupes.map((d, i) => dupePrice(item.pid, i)));
}

// ---------- what you're buying ----------
// A Need / Running low product counts as "buying" once a dupe for it is in the cart.
// Take the dupe out of the cart and the product goes back where it was.
function buyingFor(item) {
  return state.cart.filter((c) => c.forItem ? c.forItem === item.key
    : !!item.pid && c.key.startsWith(item.pid + ":"));
}
const isBuying = (i) => wanted(i) && buyingFor(i).length > 0;
// The product in My makeup that a cart item is replacing (none for your own items).
const replacedBy = (c) => state.inv.find((i) => c.forItem ? c.forItem === i.key : !!i.pid && c.key.startsWith(i.pid + ":"));

function renderInventory() {
  const box = $("inventory");
  const sum = $("invSum");
  if (!state.inv.length) {
    box.innerHTML = `<p class="empty">This collection is empty. Add the makeup you have from the list below, then sort it into Need, Running low or Have.</p>`;
    sum.innerHTML = "";
    return;
  }

  // Summary: what you have, what you need, and what it would cost.
  const count = (s) => state.inv.filter((i) => i.status === s).length;
  const needs = state.inv.filter((i) => wanted(i) && !isBuying(i));
  const priced = needs.filter((i) => i.pid);
  const cost = withTax(priced.reduce((s, i) => s + cheapestFor(i), 0));
  const fitsAll = cost <= budget() + 0.001;
  const buyingN = state.inv.filter(isBuying).length;
  sum.innerHTML = `
    ${buyingN ? `<p class="buynote">🛍️ ${buyingN} product${buyingN > 1 ? "s are" : " is"} in <button type="button" class="linkbtn" data-tab-go="store">Buying in store</button> or <button type="button" class="linkbtn" data-tab-go="online">Buying online</button>.</p>` : ""}
    ${needs.length ? `<p class="needcost ${fitsAll ? "ok" : "no"}">Cheapest way to get what you still need: <b>${money(cost)}</b> with tax, before any shipping.
      ${fitsAll ? "That fits your budget." : `That's ${money(cost - budget())} over your budget, so pick what matters most.`}
      ${needs.length > priced.length ? ` (${needs.length - priced.length} item${needs.length - priced.length > 1 ? "s" : ""} without listed dupes not counted.)` : ""}</p>` : ""}`;

  $("makeupCount").textContent = state.inv.length;
  // Three click-to-open boxes: Need, Running low, Have.
  const ORDER = { need: "🛒 Need", low: "⏳ Running low", have: "✅ Have" };
  const SUBS = { need: "Things you're out of. Tap Find dupes on each one.", low: "Things that are almost gone. Tap Find dupes on each one.", have: "Things you have plenty of." };
  box.innerHTML = `<div class="statusboxes">${Object.keys(ORDER).map((st) => {
    const list = state.inv.filter((i) => i.status === st && !isBuying(i));
    return `<details class="statusbox minicard sb-${st}" data-box="${st}" ${openBoxes.has(st) ? "open" : ""}>
      <summary>
        <span class="cardtitle">${ORDER[st]} <span class="countpill">${list.length}</span> <span class="arrow">↓</span></span>
        <span class="cardsub">${SUBS[st]} <span class="tapopen">Tap to open.</span><span class="tapclose">Tap to close.</span></span>
      </summary>
      <div class="minibody">
      ${list.length ? list.map((i) => `
        <div class="invrow s-${i.status}">
          <span class="invname">${i.pid ? productPic(i.pid, i.cat, i.name) : productIcon(i.cat, i.name)}<span>${esc(i.name)}<small>${esc(i.cat)}</small>${i.status === "have" && i.bought ? `<small class="boughtnote">✓ Bought the dupe: ${esc(i.bought)}</small>` : ""}
            ${shadePicker("item:" + i.key, shadesFor(i.pid, i.cat), i.shade, "Shade for " + i.name)}</span></span>
          <div class="statusbtns" role="group" aria-label="Move ${esc(i.name)} to">
            ${["need", "low", "have"].map((x) => `<button type="button" class="stbtn st-${x} ${i.status === x ? "on" : ""}" data-st="${x}" data-st-item="${i.key}" aria-pressed="${i.status === x}">${STATUS[x]}</button>`).join("")}
          </div>
          ${st !== "have" ? `<button type="button" class="btn small finddupes" data-dupes="${i.key}">Find dupes →</button>` : ""}
          <button type="button" class="x" data-remove-inv="${i.key}" aria-label="Remove ${esc(i.name)}">×</button>
        </div>`).join("") : `<p class="empty small">${st !== "have" && state.inv.some((i) => i.status === st && isBuying(i)) ? "You picked dupes for everything here. See Buying in store and Buying online." : "Nothing here yet."}</p>`}
    </div>
    </details>`;
  }).join("")}</div>`;
}


// ---------- step 3: dupes ----------
// Can this dupe be picked up at a store near you? (Before you enter a ZIP, any store counts.)
function storeNearby(d) {
  if (!d || d.onlineOnly || !d.stores || !d.stores.length) return false;
  return !state.near || d.stores.some((k) => state.near[k] && state.near[k][0]);
}
// Where a cart item is being bought: "store", "online", or null if it's not in the cart.
function cartWhere(key, d) {
  if (!state.cart.some((c) => c.key === key)) return null;
  if (state.mode && state.mode[key] === "online") return "online";
  return storeNearby(d) ? "store" : "online";
}
// The "Buy online" / "Buy in store" buttons on each dupe.
// Which way really costs less for this dupe, counting shipping.
function dupeVerdict(d, key, price, old) {
  if (!storeNearby(d)) return "";
  const online = whatIf(tryDupe(key, price, "online", old), () => ({ total: total(), unknown: cartPlan().unknown }));
  const store = whatIf(tryDupe(key, price, "store", old), total);
  const guess = state.storePrices[key] === undefined ? " if the store charges the same" : "";
  if (online.unknown) return `<p class="verdict">🚚 Online adds shipping, so in store is usually cheaper${guess}.</p>`;
  const diff = cents(online.total - store);
  if (diff > 0) return `<p class="verdict">🏬 <b>In store is cheaper by ${money(diff)}</b>${guess}, because of shipping.</p>`;
  if (diff < 0) return `<p class="verdict">💻 <b>Online is cheaper by ${money(-diff)}</b>, even with shipping.</p>`;
  return `<p class="verdict">Same cost online or in store${guess}.</p>`;
}
function pickBtn(kind, key, itemKey, chosen, disabledText, sub) {
  const label = kind === "online" ? "💻 Buy online" : "🏬 Buy in store";
  if (disabledText) return `<button type="button" class="pick big" disabled><b>${label}</b><small>${disabledText}</small></button>`;
  return `<button type="button" class="pick big ${chosen ? "chosen" : ""}" data-pick="${kind}" data-key="${key}" data-for="${itemKey}" aria-pressed="${chosen}">
    <b>${chosen ? "✓ " + (kind === "online" ? "Buying online" : "Buying in store") : label}</b>${sub ? `<small>${sub}</small>` : ""}</button>`;
}
// The two big buttons on a dupe, with the best option under each.
function buyButtons(d, key, itemKey, where, price, old) {
  // How much more shipping you'd pay by adding this one to what you're already ordering.
  const before = whatIf(() => { state.cart = state.cart.filter((c) => c.key !== key && !old.includes(c)); }, shippingTotal);
  const after = whatIf(tryDupe(key, price, "online", old), cartPlan);
  const more = cents(after.shipping - before);
  const ship = !d.online || after.sites.some((g) => g.fee === null && g.items.some((it) => it.key === key)) ? "+ shipping"
    : more > 0 ? `+ ${money(more)} shipping` : "with no extra shipping";
  const onSub = d.online ? `${money(d.online.price)} ${ship} at ${esc(d.online.at)}` : "compare prices online (+ shipping)";
  const online = pickBtn("online", key, itemKey, where === "online", "", onSub);
  let store;
  if (d.onlineOnly || !d.stores || !d.stores.length) store = pickBtn("store", key, itemKey, false, "Not sold in stores");
  else if (!storeNearby(d)) store = pickBtn("store", key, itemKey, false, `No store within ${state.radius} mi`);
  else {
    let sub;
    if (state.near) {
      const best = d.stores.map((k) => state.near[k] && state.near[k][0] && { k, s: state.near[k][0] }).filter(Boolean).sort((a, b) => a.s.dist - b.s.dist)[0];
      sub = `${esc(best.s.name)} · ${mi(best.s.dist)}`;
    } else {
      const names = d.stores.map((k) => CHAINS[k].label.replace(/ \(.*\)/, ""));
      sub = names.slice(0, 2).join(", ") + (names.length > 2 ? ` +${names.length - 2} more` : "");
    }
    store = pickBtn("store", key, itemKey, where === "store", "", sub);
  }
  return `<div class="buybtns">${online}${store}</div>`;
}

function onlineHtml(d, full, key, itemKey, where) {
  const btn = "";
  if (d.online) {
    const o = d.online;
    return `<div class="online ${where === "online" ? "picked" : ""}">
      <span class="tag">💻 Cheapest if purchased online</span>
      <p><b>${money(o.price)}</b> at <a href="${o.url}${encodeURIComponent(full)}" target="_blank" rel="noopener">${esc(o.at)} ↗</a>${o.note ? ` <small>(${esc(o.note)})</small>` : ""}</p>
      ${btn}
    </div>`;
  }
  return `<div class="online none ${where === "online" ? "picked" : ""}">
    <span class="tag">💻 Online</span>
    <p>We couldn't confirm the lowest online price. <a href="${shopUrl(full)}" target="_blank" rel="noopener">Compare prices ↗</a></p>
    ${btn}
  </div>`;
}

function storesHtml(d, full, key, itemKey, where) {
  if (d.onlineOnly || !d.stores || !d.stores.length) {
    return `<div class="instore"><span class="tag">🏬 In stores</span><p>Online only, not sold in US stores.</p>
</div>`;
  }
  const btn = "";
  const chips = d.stores.map((k) => {
    const c = CHAINS[k];
    const check = `<a class="chk" href="${c.search}${encodeURIComponent(full)}" target="_blank" rel="noopener" title="Check stock at ${esc(c.label)}">check stock</a>`;
    if (!state.near && state.loc) return `<li><b>${esc(c.label)}</b><a href="${Stores.searchNear(c.label, whereText())}" target="_blank" rel="noopener">find near you</a>${check}</li>`;
    if (!state.near) return `<li><b>${esc(c.label)}</b>${check}</li>`;
    const s = state.near[k] && state.near[k][0];
    if (!s) return `<li class="far"><b>${esc(c.label)}</b><span>none within ${state.radius} mi</span></li>`;
    return `<li><b>${esc(c.label)}</b><a href="${Stores.mapsUrl(s)}" target="_blank" rel="noopener">${mi(s.dist)}${s.addr ? " · " + esc(s.addr) : ""}</a>${check}</li>`;
  });
  // Closest store first once we know where you are.
  if (state.near) {
    const dist = (k) => (state.near[k] && state.near[k][0] ? state.near[k][0].dist : 1e9);
    const order = d.stores.map((k, i) => [dist(k), chips[i]]).sort((a, b) => a[0] - b[0]);
    chips.splice(0, chips.length, ...order.map((o) => o[1]));
  }
  return `<div class="instore ${where === "store" ? "picked" : ""}">
    <span class="tag">🏬 Find it near you</span>
    ${state.loc ? "" : `<p class="hint">Add your ZIP code in this collection's budget section to see the closest of these stores.</p>`}
    <ul class="chips">${chips.join("")}</ul>
    ${btn}
  </div>`;
}

function renderDupes() {
  const box = $("dupes");
  const needs = state.inv.filter(wanted);
  if (!needs.some((i) => i.key === nav.focus)) nav.focus = needs.length ? needs[0].key : null;
  // Quick switch between everything you need or are running low on.
  $("needTabs").innerHTML = needs.length > 1 ? needs.map((i) =>
    `<button type="button" class="needtab ${i.key === nav.focus ? "on" : ""}" data-dupes="${i.key}" aria-pressed="${i.key === nav.focus}">${esc(i.name.replace(/^(Too Faced|Rare Beauty|Charlotte Tilbury|Urban Decay|Laura Mercier|Giorgio Armani|Yves Saint Laurent|Anastasia Beverly Hills|Kat Von D|Benefit|NARS|Dior|MAC|Tarte) /, ""))}${isBuying(i) ? " ✓" : ""}</button>`).join("") : "";
  if (!nav.focus) {
    box.innerHTML = `<p class="empty">Mark something in this collection as <b>Running low</b> or <b>Need</b> to see cheaper dupes here.</p>`;
    return;
  }
  box.innerHTML = needs.filter((i) => i.key === nav.focus).map((item) => {
    if (!item.pid) {
      return `<div class="group"><h3 class="dupehead">Dupes for ${esc(item.name)} <span>(${STATUS[item.status].toLowerCase()})</span></h3>
        <p class="empty">No dupes listed for this one yet. Use "Buying something not on the list?" to add it with the store price.</p></div>`;
    }
    const id = item.pid;
    const p = productById(id);
    const list = p.dupes.map((d, i) => ({ d, i, price: dupePrice(id, i) })).sort((a, b) => a.price - b.price);

    // Picking another dupe takes the place of the one you already chose for this product.
    const chosen = buyingFor(item);

    const cards = list.map(({ d, i, price }) => {
      const key = dupeKey(id, i);
      const src = SOURCES[d.src];
      const inCart = state.cart.some((c) => c.key === key);
      const costs = ["online"].concat(storeNearby(d) ? "store" : []).map((kind) => whatIf(tryDupe(key, price, kind, chosen), total));
      const over = cents(Math.min(...costs) - budget());
      const ok = over <= 0;
      const saving = p.price ? cents(p.price - price) : null;

      let badge;
      if (inCart) badge = `<span class="badge in">In your cart</span>`;
      else if (ok) badge = `<span class="badge ok">Fits your budget</span>`;
      else badge = `<span class="badge no">${money(over)} over budget</span>`;

      const rating = d.match ? `<span class="match">${d.match}% similar on Skinsort</span>` : `<span class="match">Recommended dupe</span>`;

      const full = d.brand + " " + d.name;
      const where = cartWhere(key, d);
      return `<article class="dupe2 ${!ok && !inCart ? "dim" : ""} ${inCart ? "picked" : ""}">
        <div class="d2top">
          <div class="dupe-pic">${productPic(full, p.type, full)}</div>
          <div class="d2name">
            <p class="dbrand">${esc(d.brand)}</p>
            <h4>${esc(d.name)}</h4>
            <p class="meta">${d.match ? `${d.match}% similar` : "Recommended dupe"}${!ok && !inCart ? ` · <span class="overtxt">${money(over)} over budget</span>` : ""}</p>
          </div>
          <div class="d2price"><b>${money(price)}</b>${saving !== null && saving > 0 ? `<small>save ${money(saving)}</small>` : ""}</div>
        </div>
        ${d.warning ? `<p class="dwarn">⚠️ ${esc(d.warning)}</p>` : ""}
        ${buyButtons(d, key, item.key, where, price, chosen)}
        ${dupeVerdict(d, key, price, chosen)}
        ${inCart ? `<button type="button" class="btn ghost small undupe" data-unpick="${esc(key)}">✕ Remove this dupe</button>` : ""}
        <details class="more">
          <summary>More details</summary>
          <div class="where">${onlineHtml(d, full, key, item.key, where)}${storesHtml(d, full, key, item.key, where)}</div>
          <div class="morerow">
            <label class="pricefield">Price you see
              <span class="money"><span>$</span><input type="number" min="0" step="0.01" value="${price}" data-price="${key}" aria-label="Price for ${esc(d.name)}"></span>
            </label>
            <span class="aftertax">${money(withTax(price))} with tax</span>
          </div>
          <p class="dlinks">
            <a href="${reviewsUrl(full)}" target="_blank" rel="noopener">★ Ratings &amp; reviews ↗</a>
            <a href="${src.url}" target="_blank" rel="noopener">Why it's a dupe: ${esc(src.label)} ↗</a>
          </p>
        </details>
      </article>`;
    }).join("");

    return `<div class="group">
      <h3 class="insteadof dupehead">${productPic(p.id, p.type, p.brand + " " + p.name)}<span>Dupes for ${esc(p.brand)} ${esc(p.name)}${p.price ? ` <small>(about ${money(p.price)})</small>` : ""}</span></h3>
      ${item.shade ? `<p class="yourshade">${shadeSwatch(item.shade.hex)} Your shade: <b>${esc(item.shade.name)}</b>. Pick the dupe shade closest to this.</p>` : ""}
      ${chosen.length ? `<p class="swaphint">You picked <b>${chosen.map((c) => esc(c.label)).join(", ")}</b>. Changed your mind? Remove it, or pick another one below to switch.</p>` : ""}
      ${cards}
    </div>`;
  }).join("");
}

// ---------- cart ----------
function addToCart(item) {
  if (!(item.price >= 0)) { flash("Enter a price first."); return false; }
  const over = cents(whatIf(() => state.cart.push(item), total) - budget());
  if (over > 0) {
    const ship = whatIf(() => state.cart.push(item), shippingTotal) > shippingTotal() ? ", counting shipping" : "";
    flash(`Not added. ${item.label} would put you ${money(over)} over your budget${ship}. You have ${money(Math.max(0, left()))} left.`);
    return false;
  }
  state.cart.push(item);
  $("warn").classList.remove("show");
  update();
  return true;
}

// Don't buy duplicates: warn if you already have something in this category.
function duplicateOk(cat, exceptKey) {
  const have = state.inv.filter((i) => i.cat === cat && i.status === "have" && i.key !== exceptKey);
  if (!have.length) return true;
  return confirm(`You already have ${have.map((i) => i.name).join(", ")} (${cat.toLowerCase()}) marked "Have". Add another one anyway?`);
}

function renderCart() {
  renderCartGroups();
  const { storeCount, onlineCount, stops } = cartPlan();
  const bits = [];
  if (storeCount) bits.push(`🏬 ${storeCount} in store${stops.length > 1 ? ` (${stops.length} stops)` : ""}`);
  if (onlineCount) bits.push(`💻 ${onlineCount} online`);
  const own = state.cart.length - storeCount - onlineCount;
  if (own > 0) bits.push(`🛍️ ${own} other`);
  $("cartBreak").innerHTML = bits.length ? bits.join(" · ") : "Nothing picked yet.";
  $("seeBuying").hidden = !state.cart.length;
  $("cartActions").hidden = !state.cart.length;

  const { goods, shipping, unknown } = cartPlan();
  $("subtotal").textContent = money(goods);
  $("taxAmt").textContent = money(withTax(goods) - goods);
  $("shipRow").hidden = !onlineCount;
  $("shipAmt").textContent = unknown ? (shipping ? money(shipping) + " + ?" : "not set yet") : shipping ? money(shipping) : "Free";
  $("total").textContent = money(total());
  $("budgetOut").textContent = money(budget());

  const l = left();
  const pct = budget() ? Math.min(100, (total() / budget()) * 100) : (total() ? 100 : 0);
  const fill = $("meterFill");
  fill.style.width = pct + "%";
  fill.className = l < 0 ? "over" : pct > 85 ? "close" : "";

  const lt = $("leftText");
  if (l < 0) {
    lt.innerHTML = `<strong>${money(-l)}</strong> over budget`;
    lt.className = "left over";
    const w = $("warn");
    w.textContent = "Your cart is over your budget. Remove something before you buy.";
    w.classList.add("show");
  } else {
    lt.innerHTML = `<strong>${money(l)}</strong> left to spend`;
    lt.className = "left";
  }
}

// ---------- cart: what you're buying in stores vs. online ----------
// Each item goes in a store automatically when a store near you carries it,
// otherwise online. You can switch any item with one tap.
// In-store items go to the closest store that has them, but if another stop
// you're already making is only a little farther (3 miles or less), the item
// joins that stop so you make fewer trips.
const EXTRA_MILES_OK = 3;

function cartPlan() {
  const distOf = (k) => (state.near && state.near[k] && state.near[k][0] ? state.near[k][0].dist : null);
  const usable = (k) => !state.near || distOf(k) !== null; // no location yet: every chain counts
  const items = state.cart.map((c, n) => {
    const [pid, i] = c.key.split(":");
    const p = productById(pid);
    const d = (p && p.dupes[Number(i)]) || null;
    const chains = d && !d.onlineOnly && d.stores ? d.stores.filter(usable) : [];
    return { n, key: c.key, label: c.label, price: c.price, dupe: d, chains };
  });
  // If you typed what the store charges, use that for things you're buying in a store.
  const storePrice = (it) => (state.storePrices[it.key] !== undefined ? state.storePrices[it.key] : it.price);
  const mode = (it) => (state.mode && state.mode[it.key]) || "auto";

  const other = items.filter((it) => !it.dupe);
  const storeItems = items.filter((it) => it.dupe && it.chains.length && mode(it) !== "online");
  const online = items.filter((it) => it.dupe && !storeItems.includes(it));
  storeItems.forEach((it) => { it.price = storePrice(it); });

  // Which stores each item may go to: its closest one, or any within a few extra miles.
  storeItems.forEach((it) => {
    if (!state.near) { it.ok = it.chains; return; }
    const closest = Math.min(...it.chains.map(distOf));
    it.ok = it.chains.filter((k) => distOf(k) <= closest + EXTRA_MILES_OK);
  });

  const stops = [];
  let todo = storeItems.slice();
  while (todo.length) {
    let best = null;
    Object.keys(CHAINS).forEach((k) => {
      const here = todo.filter((it) => it.ok.includes(k));
      if (!here.length) return;
      const d = distOf(k) ?? 0;
      if (!best || here.length > best.items.length || (here.length === best.items.length && d < best.dist)) {
        best = { chain: k, items: here, dist: d };
      }
    });
    if (!best) break;
    stops.push(best);
    todo = todo.filter((it) => !best.items.includes(it));
  }
  stops.sort((a, b) => a.dist - b.dist);

  // Online items grouped by website.
  // Something that costs the same at two sites joins an order you're already placing,
  // so you only pay for shipping once.
  const sites = [];
  const siteOf = (it) => (it.dupe.online ? it.dupe.online.at : ANY_SITE);
  const either = (it) => siteOf(it).includes(" or ");
  online.slice().sort((a, b) => either(a) - either(b)).forEach((it) => {
    const choices = siteOf(it).split(" or ");
    const name = choices.find((c) => sites.some((x) => x.name === c)) ||
      choices.slice().sort((a, b) => ((SHIPPING[a] || {}).fee || 0) - ((SHIPPING[b] || {}).fee || 0))[0];
    let g = sites.find((x) => x.name === name);
    if (!g) sites.push((g = { name, items: [] }));
    g.items.push(it);
  });
  sites.forEach((g) => {
    g.amount = cents(g.items.reduce((s, it) => s + it.price, 0));
    Object.assign(g, shippingFor(g.name, g.amount));
  });
  return {
    stops, sites, other, storeCount: storeItems.length, onlineCount: online.length,
    goods: cents(items.reduce((s, it) => s + it.price, 0)),
    shipping: cents(sites.reduce((s, g) => s + (g.fee || 0), 0)),
    unknown: sites.some((g) => g.fee === null)
  };
}

function cartRow(it, where) {
  let sw = "";
  if (where === "store") {
    sw = `<button type="button" class="swap" data-mode="online" data-key="${it.key}">💻 buy online instead</button>`;
  } else if (where === "online" && it.chains.length) {
    sw = `<button type="button" class="swap" data-mode="auto" data-key="${it.key}">🏬 pick up in store instead</button>`;
  } else if (where === "online" && it.dupe && it.dupe.online) {
    const full = it.dupe.brand + " " + it.dupe.name;
    sw = `<a class="swap" href="${it.dupe.online.url}${encodeURIComponent(full)}" target="_blank" rel="noopener">open ${esc(it.dupe.online.at)} ↗</a>`;
  } else if (where === "online" && it.dupe) {
    sw = `<a class="swap" href="${shopUrl(it.label)}" target="_blank" rel="noopener">compare prices ↗</a>`;
  }
  const c = state.cart[it.n];
  const orig = c ? replacedBy(c) : null;
  return `<li><span class="cl">${esc(it.label)}${orig ? `<small class="instead">instead of ${esc(orig.name)}${orig.shade ? ` · get the shade closest to <b>${esc(orig.shade.name)}</b>` : ""}</small>` : ""}
      <span class="rowlinks">${sw}${orig ? `<button type="button" class="swap" data-dupes="${orig.key}">pick a different dupe</button>` : ""}</span></span>
    <span>${money(it.price)}</span>
    <button type="button" class="removebtn" data-remove-cart="${it.n}" aria-label="Remove ${esc(it.label)}">Remove</button></li>`;
}


// The shipping check under each website: the real cost online next to the cost in stores.
function shippingCheck(g) {
  const inStore = g.items.filter((it) => it.chains.length);
  const { rule } = g;
  const site = g.name === ANY_SITE ? "the website" : g.name;
  const tips = [];
  if (g.free) tips.push(`Free shipping, because you're at ${money(rule.min)} or more.`);
  else if (g.fee === 0) tips.push("Free shipping.");
  else {
    if (rule.min) tips.push(`Shipping is free at ${money(rule.min)}. You're ${money(rule.min - g.amount)} away.`);
    if (rule.member) tips.push(`${rule.member} Type 0 if that's you.`);
    if (rule.pickup) tips.push(`${esc(g.name)} also has free store pickup on most things.`);
  }

  let verdict;
  if (g.fee === null) {
    verdict = `<p class="verdict big">Type what ${esc(site)} charges for shipping to see which way is cheaper.</p>`;
  } else if (!inStore.length) {
    verdict = `<p class="verdict big">💻 Not sold in a store near you, so online is the only way. It really costs <b>${money(withTax(g.amount) + g.fee)}</b> with tax and shipping.</p>`;
  } else {
    const diff = cents(total() - whatIf(() => inStore.forEach((it) => delete state.mode[it.key]), total));
    const guessing = inStore.some((it) => state.storePrices[it.key] === undefined);
    const move = `<button type="button" class="btn small" data-tostore="${esc(g.name)}">Buy ${inStore.length === 1 ? "it" : "these"} in store instead</button>`;
    verdict = diff > 0 ? `<p class="verdict big">🏬 <b>In store is cheaper by ${money(diff)}.</b></p>${move}`
      : diff < 0 ? `<p class="verdict big win">💻 <b>Online really is cheaper by ${money(-diff)}</b>, even with shipping.</p>`
      : `<p class="verdict big">It costs the same online or in store.</p>`;
    if (guessing) verdict += `<p class="hint">This guesses that the store charges the same as online. Type the store's price above to be sure.</p>`;
    if (inStore.length < g.items.length) verdict += `<p class="hint">Anything not sold in a store near you would still ship.</p>`;
  }
  return `<div class="shipcheck">
      <p class="shiphead">🚚 Is online really cheaper?</p>
      <div class="shiprow"><span>Items</span><b>${money(g.amount)}</b></div>
      <label class="shiprow"><span>Shipping</span>
        <span class="money"><span>$</span><input type="number" min="0" step="0.01" inputmode="decimal" value="${g.fee === null ? "" : g.fee}" placeholder="?" data-ship="${esc(g.name)}" ${g.free ? "disabled" : ""} aria-label="Shipping from ${esc(site)}"></span></label>
      ${tips.length ? `<p class="hint">${tips.join(" ")}</p>` : ""}
      ${inStore.map((it) => `<label class="shiprow"><span>Store price: ${esc(it.label)}</span>
        <span class="money"><span>$</span><input type="number" min="0" step="0.01" inputmode="decimal" value="${state.storePrices[it.key] !== undefined ? state.storePrices[it.key] : ""}" placeholder="${it.price.toFixed(2)}" data-storeprice="${esc(it.key)}" aria-label="Store price for ${esc(it.label)}"></span></label>`).join("")}
      ${verdict}
    </div>`;
}

function renderCartGroups() {
  const { stops, sites, other, storeCount, onlineCount } = cartPlan();
  $("storeCount").textContent = storeCount + other.length;
  $("onlineCount").textContent = onlineCount;
  const nothing = (where) => `<p class="empty">Nothing yet. In <button type="button" class="linkbtn" data-tab-go="makeup">My makeup</button>, open <b>Need</b> or <b>Running low</b>, tap <b>Find dupes</b>, then pick <b>${where}</b>.</p>`;
  const sum = (its) => money(its.reduce((s, it) => s + it.price, 0));
  const count = (n) => `${n} item${n === 1 ? "" : "s"}`;

  let storeHtml = "";
  if (storeCount) {
    storeHtml = `<section class="carea">
      <h3 class="subhead">🏬 In stores <span>${count(storeCount)} · ${sum(stops.flatMap((s) => s.items))}</span></h3>
      <p class="psum">${stops.length === 1 ? "Everything here is at <b>1 store</b>." : `<b>${stops.length} stops</b>, closest first.`}
        ${state.loc ? "" : " Add your ZIP code in the budget section so we can pick the closest stores."}</p>
      ${stops.map((g) => {
        const c = CHAINS[g.chain];
        const s = state.near && state.near[g.chain] && state.near[g.chain][0];
        let where = "";
        if (s) where = `<p class="pwhere">${mi(s.dist)}${s.addr ? " · " + esc(s.addr) : ""} · <a href="${Stores.mapsUrl(s)}" target="_blank" rel="noopener">Directions ↗</a></p>`;
        else if (state.loc) where = `<p class="pwhere"><a href="${Stores.searchNear(c.label, whereText())}" target="_blank" rel="noopener">Find the closest one ↗</a></p>`;
        return `<div class="pstop">
          <p class="pname2"><b>${esc(s ? s.name : c.label)}</b><span>${count(g.items.length)}</span></p>
          ${where}
          <ul class="cartlist">${g.items.map((it) => cartRow(it, "store")).join("")}</ul>
        </div>`;
      }).join("")}
    </section>`;
  }

  let webHtml = "";
  if (onlineCount) {
    webHtml = `<section class="carea">
      <h3 class="subhead">💻 Online <span>${count(onlineCount)} · ${sum(sites.flatMap((s) => s.items))}</span></h3>
      ${sites.map((g) => `<div class="pstop online-stop">
          <p class="pname2"><b>${esc(g.name)}</b><span>${count(g.items.length)}</span></p>
          <ul class="cartlist">${g.items.map((it) => cartRow(it, "online")).join("")}</ul>
          ${shippingCheck(g)}
        </div>`).join("")}
      <p class="hint">Shipping prices were checked in Dec 2026 and can change, so look at the total before you pay. Some states, like Washington, also tax shipping. If you'd pay for a ride to the store, count that too.</p>
    </section>`;
  }

  const otherHtml = other.length ? `<section class="carea">
      <h3>🛍️ Your own items <span>${count(other.length)} · ${sum(other)}</span></h3>
      <ul class="cartlist">${other.map((it) => cartRow(it, "other")).join("")}</ul>
    </section>` : "";

  $("storeBuy").innerHTML = storeHtml || otherHtml ? storeHtml + otherHtml : nothing("Buy in store");
  $("onlineBuy").innerHTML = webHtml || nothing("Buy online");
}

// ---------- screens: log in → my collections → a collection → dupes ----------
function go(screen, extra) {
  nav = Object.assign({}, nav, { screen }, extra || {});
  render();
  const top = $("solTitle");
  if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Collections saved by an older version of the site may be missing newer parts.
function fillMissing(c) {
  const blank = blankCollection("");
  ["near", "loc", "mode", "prices", "ship", "storePrices", "inv", "cart"].forEach((k) => { if (c[k] === undefined) c[k] = blank[k]; });
}

function openCollection(id) {
  const c = cols.find((x) => x.id === id);
  if (!c) return;
  state = c;
  fillMissing(state);
  filter = "All";
  search = "";
  $("productSearch").value = "";
  $("budget").value = state.budget;
  $("tax").value = state.tax;
  $("radius").value = String(state.radius || 25);
  $("locInput").value = state.loc && state.loc.label !== "Your current location" ? (state.loc.zip || state.loc.label) : "";
  $("locStatus").textContent = "";
  $("warn").classList.remove("show");
  try { sessionStorage.setItem("scoop.open", id); } catch (e) {}
  $("budgetBox").open = !state.loc;
  go("collection", { panel: "collection", focus: null, tab: "makeup" });
}

function renderUserBar() {
  $("userBar").innerHTML = user
    ? `<span>Signed in as <b>${esc(Accounts.displayName(user))}</b><small id="syncNote" class="syncnote">${syncText()}</small></span> <button type="button" class="btn ghost small" id="logOut">Log out</button>`
    : "";
}
// The little note under your name: is everything saved to your online account?
let syncState = "";
function syncText() {
  if (!Accounts.online || Accounts.needsMove(user)) return "Saved on this device only";
  return { saved: "✓ Saved to your account", saving: "Saving…", offline: "Offline. Saved here for now" }[syncState] || "";
}

function renderCrumbs() {
  const c = [];
  if (nav.screen === "collections") c.push(`<b>My collections</b>`);
  if (nav.screen === "collection") {
    c.push(`<button type="button" class="linkbtn" data-goto="collections">My collections</button>`);
    if (nav.panel === "dupes") {
      const item = state.inv.find((i) => i.key === nav.focus);
      c.push(`<button type="button" class="linkbtn" data-goto="collection">${esc(state.name)}</button>`);
      c.push(`<b>Dupes${item ? " for " + esc(item.name) : ""}</b>`);
    } else c.push(`<b>${esc(state.name)}</b>`);
  }
  $("crumbs").innerHTML = c.join(` <span aria-hidden="true">›</span> `);
}

// The cart total of a collection that isn't open.
function totalOf(c) {
  const open = state;
  fillMissing(c);
  state = c;
  try { return total(); } finally { state = open; }
}

function renderCollections() {
  const box = $("collectionList");
  if (!cols.length) {
    box.innerHTML = `<p class="empty">You don't have any collections yet. Name your first one below.</p>`;
    return;
  }
  box.innerHTML = cols.slice().sort((a, b) => b.updated - a.updated).map((c) => {
    const n = (st) => c.inv.filter((i) => i.status === st).length;
    const cartTotal = totalOf(c);
    return `<article class="collcard">
      <button type="button" class="collopen" data-open="${c.id}">
        <span class="collname">${esc(c.name)}</span>
        <span class="collstats"><b>${n("need")}</b> need · <b>${n("low")}</b> running low · <b>${n("have")}</b> have · <b>${c.cart.length}</b> buying</span>
        <span class="collbudget">Budget ${money(Number(c.budget) || 0)} · Cart ${money(cartTotal)}</span>
        <span class="collgo">Open →</span>
      </button>
      <div class="collactions">
        <button type="button" class="linkbtn" data-rename="${c.id}">Rename</button>
        <button type="button" class="linkbtn danger" data-delete="${c.id}">Delete</button>
      </div>
    </article>`;
  }).join("");
}

// Open one of the collection's sections (add / makeup / buying) and scroll to it
function showSection(key) {
  if (key === "buying") {
    const plan = cartPlan();
    key = plan.storeCount || (!plan.onlineCount && plan.other.length) ? "store" : "online";
    if (plan.storeCount && plan.onlineCount) document.getElementById("sec-online").open = true;
  }
  if (key === "dupes") key = "makeup";
  const sec = document.getElementById("sec-" + key);
  if (!sec) return;
  sec.open = true;
  requestAnimationFrame(() => sec.scrollIntoView({ behavior: "smooth", block: "start" }));
}

function render() {
  const signedIn = !!user;
  if (!signedIn) nav.screen = "auth";
  $("scrAuth").hidden = nav.screen !== "auth";
  $("scrCollections").hidden = nav.screen !== "collections";
  $("scrCollection").hidden = nav.screen !== "collection";
  renderUserBar();
  renderCrumbs();
  if (nav.screen === "collections") renderCollections();
  if (nav.screen === "collection") {
    $("panelCollection").hidden = nav.panel !== "collection";
    $("panelDupes").hidden = nav.panel !== "dupes";
    $("collTitle").textContent = state.name;
    const place = state.loc ? (state.loc.zip ? `${state.loc.label.split(",")[0]} ${state.loc.zip}` : state.loc.label.split(",")[0]) : "add your ZIP code";
    $("budgetSummary").innerHTML = `💰 <b>${money(budget())}</b> budget · ${Number(state.tax) || 0}% tax · 📍 ${esc(place)}`;
    renderTaxNote();
    renderStoreList();
    renderGrid();
    renderInventory();
    renderDupes();
    renderCart();
  }
}

function update() {
  dropUndo();
  save();
  render();
}

// ---------- pages: start screen, solution, takeaways ----------
function showView() {
  const h = location.hash;
  const id = h === "#solution" ? "solution" : h === "#takeaways" || h === "#results" ? "takeaways" : "start";
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== id));
  document.querySelectorAll(".top nav a").forEach((a) => {
    a.setAttribute("aria-current", a.getAttribute("href") === "#" + id ? "page" : "false");
  });
  if (h === "#results") $("results").scrollIntoView({ block: "start" });
  else window.scrollTo(0, 0);
}
window.addEventListener("hashchange", showView);

// ---------- events ----------
function signedIn(u) {
  user = u;
  $("authNote").textContent = "";
  cols = Accounts.collections(u);
  importOld();
  let open = null;
  try { open = sessionStorage.getItem("scoop.open"); } catch (e) {}
  if (open && cols.some((c) => c.id === open)) openCollection(open);
  else go("collections");
}

// Another device changed this account: show the newest version here.
// The open collection is updated in place so nothing on the page loses track of it.
function collectionsChanged(u, list) {
  if (u !== user) return;
  dropUndo();
  cols = list.map((c) => {
    const here = cols.find((x) => x.id === c.id);
    if (!here) return c;
    if (here.updated === c.updated) return here;
    Object.keys(here).forEach((k) => delete here[k]);
    return Object.assign(here, c);
  });
  if (nav.screen === "collection" && !cols.includes(state)) {
    go("collections");
    toast("That collection was deleted on another device.");
    return;
  }
  if (nav.screen === "collection") {
    fillMissing(state);
    [["budget", state.budget], ["tax", state.tax], ["radius", String(state.radius || 25)]].forEach(([id, v]) => {
      if (document.activeElement !== $(id)) $(id).value = v;
    });
  }
  render();
}

function loggedOut(msg) {
  dropUndo();
  try { sessionStorage.removeItem("scoop.open"); } catch (err) {}
  user = null; cols = []; state = blankCollection(""); syncState = "";
  go("auth");
  $("authNote").textContent = msg || "";
}

function init() {
  fillPickers();
  Accounts.listen({
    change: collectionsChanged,
    status: (s) => { syncState = s; if ($("syncNote")) $("syncNote").textContent = syncText(); },
    loggedOut: () => loggedOut("Please log in again. Nothing you saved was lost.")
  });
  $("accountHint").textContent = Accounts.online
    ? "Your account works on your phone and your computer. Use the same username and password on both. There's no way to reset a password yet, so write yours down, and don't reuse an important one."
    : "Your account and collections are saved in this browser on this device. Use the same browser to come back to them.";

  $("productSearch").addEventListener("input", (e) => { search = e.target.value; renderGrid(); });
  // Shade dropdowns: search inside the list, and only keep one open at a time.
  document.addEventListener("input", (e) => {
    if (!e.target.classList || !e.target.classList.contains("shadesearch")) return;
    const q = e.target.value.toLowerCase().trim();
    e.target.closest(".shadelist").querySelectorAll(".shadeopt").forEach((b) => {
      b.hidden = !!q && !b.textContent.toLowerCase().includes(q);
    });
  });
  document.addEventListener("toggle", (e) => {
    if (e.target.dataset && e.target.dataset.box) {
      if (e.target.open) openBoxes.add(e.target.dataset.box); else openBoxes.delete(e.target.dataset.box);
      return;
    }
  }, true);
  document.addEventListener("toggle", (e) => {
    const box = e.target;
    if (!box.classList || !box.classList.contains("shadepick") || !box.open) return;
    document.querySelectorAll(".shadepick[open]").forEach((o) => { if (o !== box) o.open = false; });
    if (box.closest(".pcard")) requestAnimationFrame(() => box.closest(".pcard").scrollIntoView({ block: "nearest", behavior: "smooth" }));
    const sel = box.querySelector(".shadeopt.on");
    if (sel) sel.scrollIntoView({ block: "nearest" });
    const f = box.querySelector(".shadesearch");
    if (f && window.matchMedia("(hover: hover)").matches) f.focus();
  }, true);
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".shadepick")) document.querySelectorAll(".shadepick[open]").forEach((o) => (o.open = false));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const o = document.querySelector(".shadepick[open]");
    if (o) { o.open = false; o.querySelector("summary").focus(); }
  });

  $("signupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("suErr").textContent = "";
    if ($("suPass").value !== $("suPass2").value) { $("suErr").textContent = "The two passwords don't match."; return; }
    try { signedIn(await Accounts.signUp($("suUser").value, $("suPass").value)); e.target.reset(); }
    catch (err) { $("suErr").textContent = err.message; }
  });
  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("liErr").textContent = "";
    try { signedIn(await Accounts.logIn($("liUser").value, $("liPass").value)); e.target.reset(); }
    catch (err) { $("liErr").textContent = err.message; }
  });
  $("newCollForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("newCollName").value.trim();
    if (!name) return;
    const c = blankCollection(name);
    cols.push(c);
    saveAll();
    e.target.reset();
    openCollection(c.id);
  });

  $("budget").addEventListener("input", (e) => { state.budget = e.target.value; $("warn").classList.remove("show"); update(); });
  $("tax").addEventListener("input", (e) => { state.tax = e.target.value; state.taxNote = "You changed the tax yourself."; renderTaxNote(); update(); });
  renderTaxNote();

  $("locForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("locInput").value.trim();
    if (!q) { if (document.activeElement === $("locInput") || e.submitter) $("locStatus").textContent = "Type a ZIP code or a city first."; return; }
    findStores(() => Stores.geocode(q));
  });
  $("useHere").addEventListener("click", () => findStores(Stores.here));
  $("radius").addEventListener("change", (e) => {
    state.radius = Number(e.target.value);
    save();
    if (state.loc) { const spot = state.loc; findStores(async () => spot); }
  });

  $("invForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("invName").value.trim();
    if (!name) return;
    state.inv.push(newItem(name, $("invCat").value, null, "have"));
    openBoxes.add("have");
    toast(`Added to <button type="button" class="linkbtn" data-tab-go="makeup">My makeup</button> (in Have).`);
    e.target.reset();
    update();
  });

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const d = t.dataset;
    if (d.mode && d.key) {
      state.mode = state.mode || {};
      if (d.mode === "auto") delete state.mode[d.key]; else state.mode[d.key] = d.mode;
      update();
      return;
    }
    if (d.undo !== undefined) {
      const before = undo;
      if (!before || before.col !== state) { dropUndo(); return; }
      restore(before);
      $("warn").classList.remove("show");
      update();
    } else if (t.id === "logOut") {
      Accounts.logOut();
      loggedOut();
    } else if (d.tab || d.tabGo) {
      go("collection", { panel: "collection" });
      showSection(d.tab || d.tabGo);
    } else if (d.goto) {
      go(d.goto, d.goto === "collection" ? { panel: "collection" } : {});
    } else if (d.open) {
      openCollection(d.open);
    } else if (d.rename || t.id === "renameColl") {
      const c = d.rename ? cols.find((x) => x.id === d.rename) : state;
      const name = c && prompt("New name for this collection:", c.name);
      if (name && name.trim()) { c.name = name.trim().slice(0, 40); c.updated = Date.now(); saveAll(); render(); }
    } else if (d.delete) {
      const c = cols.find((x) => x.id === d.delete);
      if (c && confirm(`Delete "${c.name}"? Its makeup list, budget and cart will be gone for good.`)) {
        cols = cols.filter((x) => x !== c);
        saveAll();
        render();
      }
    } else if (d.dupes) {
      go("collection", { panel: "dupes", focus: d.dupes });
    } else if (d.startover !== undefined) {
      if (!confirm(`Start "${state.name}" over? This clears its budget, location, makeup, prices and cart. The name stays.`)) return;
      Object.assign(state, blankCollection(state.name), { id: state.id, created: state.created });
      openCollection(state.id);
      save();
    } else if (t.id === "clearLoc") {
      state.loc = null; state.near = null; $("locInput").value = ""; $("locInput").focus();
      update();
    } else if (d.have) {
      const p = productById(d.have);
      if (!state.inv.some((i) => i.pid === p.id)) {
        const item = newItem(p.brand + " " + p.name, p.type, p.id, "have");
        const only = SHADES[p.id] && SHADES[p.id].length === 1 ? SHADES[p.id][0] : null;
        const sh = pendingShade[p.id] || only;
        if (sh) item.shade = { name: sh.name, hex: sh.hex };
        delete pendingShade[p.id];
        state.inv.push(item);
        openBoxes.add("have");
        toast(`Added to <button type="button" class="linkbtn" data-tab-go="makeup">My makeup</button> (in Have).`);
      }
      update();
    } else if (d.shadeCtx) {
      setShade(d.shadeCtx, { name: d.shadeName, hex: d.shadeHex });
    } else if (d.shadeOwn) {
      const name = prompt("Type the shade name or number (it's on the bottom of the product):");
      if (name && name.trim()) setShade(d.shadeOwn, { name: name.trim().slice(0, 60), hex: "" });
    } else if (d.shadeClear) {
      setShade(d.shadeClear, null);
    } else if (d.cat) {
      filter = d.cat;
      renderGrid();
    } else if (d.st && d.stItem) {
      const item = state.inv.find((i) => i.key === d.stItem);
      if (item && item.status !== d.st) {
        item.status = d.st;
        openBoxes.add(d.st);
        toast(`Moved to the <b>${STATUS[d.st]}</b> box.${wanted(item) ? " Tap <b>Find dupes</b> there to find a cheaper one." : ""}`);
        update();
      }
    } else if (d.status) {
      const item = state.inv.find((i) => i.key === d.item);
      if (item) item.status = d.status;
      update();
    } else if (d.removeInv) {
      state.inv = state.inv.filter((i) => i.key !== d.removeInv);
      update();
    } else if (d.pick) {
      // Choose online or in store: moves it in the cart, or adds it if it isn't there yet.
      const before = snapshot();
      state.mode = state.mode || {};
      if (d.pick === "online") state.mode[d.key] = "online"; else delete state.mode[d.key];
      if (state.cart.some((c) => c.key === d.key)) { update(); return; }
      const [pid, i] = d.key.split(":");
      const p = productById(pid);
      const dupe = p.dupes[i];
      // Already picked a dupe for this product? This one takes its place.
      const forItem = state.inv.find((x) => x.key === d.for);
      const old = forItem ? buyingFor(forItem) : [];
      if (!old.length && !duplicateOk(p.type, d.for)) { restore(before); update(); return; }
      state.cart = state.cart.filter((c) => !old.includes(c));
      old.forEach((c) => delete state.mode[c.key]);
      const label = `${dupe.brand} ${dupe.name}`;
      if (!addToCart({ key: d.key, label, price: cents(dupePrice(pid, i)), forItem: d.for })) { restore(before); update(); return; }
      toastUndo(old.length ? `Switched to <b>${esc(label)}</b>.` : `Added <b>${esc(label)}</b>.`, before);
    } else if (d.add) {
      const [pid, i] = d.add.split(":");
      const p = productById(pid);
      const dupe = p.dupes[i];
      if (!duplicateOk(p.type, d.for)) return;
      addToCart({ key: d.add, label: `${dupe.brand} ${dupe.name}`, price: cents(dupePrice(pid, i)), forItem: d.for });
    } else if (d.tostore) {
      const g = cartPlan().sites.find((x) => x.name === d.tostore);
      if (!g) return;
      const before = snapshot();
      g.items.filter((it) => it.chains.length).forEach((it) => delete state.mode[it.key]);
      $("warn").classList.remove("show");
      update();
      toastUndo(`Moved to <button type="button" class="linkbtn" data-tab-go="store">Buying in store</button>.`, before);
    } else if (d.removeCart !== undefined || d.unpick) {
      // Take one thing back out of the cart. Its product goes back to Need or Running low.
      const n = d.unpick ? state.cart.findIndex((c) => c.key === d.unpick) : Number(d.removeCart);
      const gone = state.cart[n];
      if (!gone) return;
      const before = snapshot();
      state.cart.splice(n, 1);
      if (state.mode) delete state.mode[gone.key];
      $("warn").classList.remove("show");
      update();
      toastUndo(`Removed <b>${esc(gone.label)}</b>.`, before);
    }
  });

  // "See my cart" scrolls instead of changing the page.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-scroll]");
    if (!a) return;
    e.preventDefault();
    $(a.dataset.scroll).scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.addEventListener("change", (e) => {
    const sf = e.target.dataset && e.target.dataset.statusFor;
    if (sf) {
      const item = state.inv.find((i) => i.key === sf);
      if (item) item.status = e.target.value;
      update();
      return;
    }
    // Shipping and store prices typed into the shipping check. Empty goes back to our number.
    const data = e.target.dataset || {};
    const typed = data.ship ? [state.ship, data.ship] : data.storeprice ? [state.storePrices, data.storeprice] : null;
    if (typed) {
      const n = parseFloat(e.target.value);
      if (n >= 0) typed[0][typed[1]] = cents(n); else delete typed[0][typed[1]];
      $("warn").classList.remove("show");
      update();
      return;
    }
    const k = e.target.dataset && e.target.dataset.price;
    if (!k) return;
    const v = parseFloat(e.target.value);
    if (v >= 0) state.prices[k] = cents(v); else delete state.prices[k];
    update();
  });

  $("customForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("customName").value.trim();
    if (!name) return;
    if (addToCart({ key: "custom:" + Date.now(), label: name, price: cents(parseFloat($("customPrice").value)) })) e.target.reset();
  });

  // Empty the cart. If you bought it all, the products it replaces also move to Have.
  function emptyCart(bought) {
    if (!state.cart.length) return;
    const before = snapshot();
    let moved = 0;
    if (bought) {
      state.cart.forEach((c) => {
        const item = replacedBy(c);
        if (item) { item.status = "have"; item.bought = c.label; moved++; }
      });
    }
    state.cart = [];
    state.mode = {};
    $("warn").classList.remove("show");
    update();
    toastUndo(moved ? "Cart cleared. Those products are now in <b>Have</b>." : "Cart cleared.", before);
  }
  $("clearCart").addEventListener("click", () => emptyCart(false));
  $("boughtAll").addEventListener("click", () => emptyCart(true));

  showView();
  const u = Accounts.current();
  if (u && Accounts.needsMove(u)) {
    loggedOut("New: accounts now work on every device! Log in once more on this one to move your account and collections online.");
    $("liUser").value = Accounts.displayName(u);
  } else if (u) {
    signedIn(u);
    Accounts.sync(u);
  } else go("auth");
}

init();
