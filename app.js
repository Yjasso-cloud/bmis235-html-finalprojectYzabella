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
  budget: 30, tax: DEFAULT_TAX, taxNote: "", inv: [], cart: [], prices: {}, loc: null, radius: 25, near: null, mode: {}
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
const subtotal = () => cents(state.cart.reduce((s, i) => s + i.price, 0));
const withTax = (amount) => cents(amount * (1 + rate()));
const total = () => withTax(subtotal());
const left = () => cents(budget() - total());
const fits = (price) => withTax(subtotal() + price) <= budget() + 0.001;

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
// Which "Shop this list with my account" boxes are open.
const openAccts = new Set();
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.innerHTML = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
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
  const redraw = () => (col === state ? update() : saveAll());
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
    ${buyingN ? `<p class="buynote">🛍️ ${buyingN} product${buyingN > 1 ? "s are" : " is"} in <button type="button" class="linkbtn" data-tab-go="buying">Buying</button>.</p>` : ""}
    ${needs.length ? `<p class="needcost ${fitsAll ? "ok" : "no"}">Cheapest way to get what you still need: <b>${money(cost)}</b> with tax.
      ${fitsAll ? "That fits your budget." : `That's ${money(cost - budget())} over your budget, so pick what matters most.`}
      ${needs.length > priced.length ? ` (${needs.length - priced.length} item${needs.length - priced.length > 1 ? "s" : ""} without listed dupes not counted.)` : ""}</p>` : ""}`;

  // Three click-to-open boxes: Need, Running low, Have.
  const ORDER = { need: "🛒 Need", low: "⏳ Running low", have: "✅ Have" };
  box.innerHTML = `<div class="statusboxes">${Object.keys(ORDER).map((st) => {
    const list = state.inv.filter((i) => i.status === st && !isBuying(i));
    return `<details class="statusbox sb-${st}" data-box="${st}" ${openBoxes.has(st) ? "open" : ""}>
      <summary><h4>${ORDER[st]} <span>${list.length}</span></h4><span class="secarrow" aria-hidden="true"></span></summary>
      ${list.length ? list.map((i) => `
        <div class="invrow s-${i.status}">
          <span class="invname">${i.pid ? productPic(i.pid, i.cat, i.name) : productIcon(i.cat, i.name)}<span>${esc(i.name)}<small>${esc(i.cat)}</small>
            ${shadePicker("item:" + i.key, shadesFor(i.pid, i.cat), i.shade, "Shade for " + i.name)}</span></span>
          <div class="statusbtns" role="group" aria-label="Move ${esc(i.name)} to">
            ${["need", "low", "have"].map((x) => `<button type="button" class="stbtn st-${x} ${i.status === x ? "on" : ""}" data-st="${x}" data-st-item="${i.key}" aria-pressed="${i.status === x}">${STATUS[x]}</button>`).join("")}
          </div>
          <button type="button" class="x" data-remove-inv="${i.key}" aria-label="Remove ${esc(i.name)}">×</button>
        </div>`).join("") : `<p class="empty small">${st !== "have" && state.inv.some((i) => i.status === st && isBuying(i)) ? "Everything here is in What I'm buying." : "Nothing here yet."}</p>`}
    </details>`;
  }).join("")}</div>`;
}

// The Dupes section: one card per product you need or are running low on.
function renderDupeList() {
  const needs = state.inv.filter(wanted);
  $("dupesCount").textContent = needs.length;
  $("makeupCount").textContent = state.inv.length;
  if (!needs.length) {
    $("dupeList").innerHTML = `<p class="empty">Nothing here yet. In <button type="button" class="linkbtn" data-tab-go="makeup">My makeup</button>, tap <b>Need</b> or <b>Running low</b> on a product and it shows up here.</p>`;
    return;
  }
  $("dupeList").innerHTML = `<div class="dupecards">${needs.map((i) => {
    const low = cheapestFor(i);
    const buying = isBuying(i);
    return `<button type="button" class="dupecard ${buying ? "done" : ""}" data-dupes="${i.key}">
      ${i.pid ? productPic(i.pid, i.cat, i.name) : productIcon(i.cat, i.name)}
      <span class="dctext"><b>${esc(i.name)}</b>
        <small>${STATUS[i.status]}${i.shade ? ` · ${esc(i.shade.name)}` : ""}</small>
        <small class="dcfrom">${buying ? "✓ Picked, in What I'm buying" : low != null ? `Dupes from ${money(low)}` : "No dupes listed yet"}</small></span>
      <span class="dcgo" aria-hidden="true">→</span>
    </button>`;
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
function pickBtn(kind, key, itemKey, chosen, disabledText, sub) {
  const label = kind === "online" ? "💻 Buy online" : "🏬 Buy in store";
  if (disabledText) return `<button type="button" class="pick big" disabled><b>${label}</b><small>${disabledText}</small></button>`;
  return `<button type="button" class="pick big ${chosen ? "chosen" : ""}" data-pick="${kind}" data-key="${key}" data-for="${itemKey}" aria-pressed="${chosen}">
    <b>${chosen ? "✓ " + (kind === "online" ? "Buying online" : "Buying in store") : label}</b>${sub ? `<small>${sub}</small>` : ""}</button>`;
}
// The two big buttons on a dupe, with the best option under each.
function buyButtons(d, key, itemKey, where) {
  const onSub = d.online ? `${money(d.online.price)} at ${esc(d.online.at)}` : "compare prices online";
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

    const cards = list.map(({ d, i, price }) => {
      const key = dupeKey(id, i);
      const src = SOURCES[d.src];
      const inCart = state.cart.some((c) => c.key === key);
      const ok = fits(price);
      const saving = p.price ? cents(p.price - price) : null;
      const over = cents(withTax(subtotal() + price) - budget());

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
        ${buyButtons(d, key, item.key, where)}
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
      ${cards}
    </div>`;
  }).join("");
}

// ---------- cart ----------
function addToCart(item) {
  if (!(item.price >= 0)) { flash("Enter a price first."); return false; }
  if (!fits(item.price)) {
    const over = cents(withTax(subtotal() + item.price) - budget());
    flash(`Not added. ${item.label} would put you ${money(over)} over your budget. You have ${money(Math.max(0, left()))} left.`);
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

  const sub = subtotal();
  $("subtotal").textContent = money(sub);
  $("taxAmt").textContent = money(total() - sub);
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
  const mode = (it) => (state.mode && state.mode[it.key]) || "auto";

  const other = items.filter((it) => !it.dupe);
  const storeItems = items.filter((it) => it.dupe && it.chains.length && mode(it) !== "online");
  const online = items.filter((it) => it.dupe && !storeItems.includes(it));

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
  const sites = [];
  online.forEach((it) => {
    const name = it.dupe.online ? it.dupe.online.at : "Online (compare prices)";
    let g = sites.find((x) => x.name === name);
    if (!g) sites.push((g = { name, items: [] }));
    g.items.push(it);
  });
  return { stops, sites, other, storeCount: storeItems.length, onlineCount: online.length };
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
  const orig = c && c.forItem ? state.inv.find((i) => i.key === c.forItem)
    : it.dupe ? state.inv.find((i) => i.pid && it.key.startsWith(i.pid + ":")) : null;
  return `<li><span class="cl">${esc(it.label)}${orig ? `<small class="instead">instead of ${esc(orig.name)}${orig.shade ? ` · get the shade closest to <b>${esc(orig.shade.name)}</b>` : ""}</small>` : ""}
      <span class="rowlinks">${sw}${orig ? `<button type="button" class="swap" data-dupes="${orig.key}">change</button>` : ""}</span></span>
    <span>${money(it.price)}</span>
    <button type="button" class="x" data-remove-cart="${it.n}" aria-label="Not buying ${esc(it.label)}" title="Not buying">×</button></li>`;
}


// ---------- shopping online with your own store accounts ----------
// Each store's own sign-in page and search. You sign in on the store's site;
// this site never sees or keeps your password.
const STORE_ACCOUNTS = [
  { match: "target", name: "Target", signin: "https://www.target.com/account", search: "https://www.target.com/s?searchTerm=" },
  { match: "walmart", name: "Walmart", signin: "https://www.walmart.com/account/login", search: "https://www.walmart.com/search?q=" },
  { match: "ulta", name: "Ulta", signin: "https://www.ulta.com/account", search: "https://www.ulta.com/search?search=" },
  { match: "kohls", name: "Kohl's", signin: "https://www.kohls.com/myaccount/kohls_login.jsp", search: "https://www.kohls.com/search.jsp?search=" },
  { match: "yesstyle", name: "YesStyle", signin: "https://www.yesstyle.com/", search: "https://www.yesstyle.com/en/list.html?q=" },
  { match: "dodoskin", name: "Dodoskin", signin: "https://www.dodoskin.com/account/login", search: "https://www.dodoskin.com/search?q=" },
  { match: "fred meyer", name: "Fred Meyer", signin: "https://www.fredmeyer.com/signin", search: "https://www.fredmeyer.com/search?query=" }
];
const accountsFor = (siteName) => STORE_ACCOUNTS.filter((a) => siteName.toLowerCase().includes(a.match));

// The optional, closed-by-default box under each website in "Buying online".
function shopWithAccount(g) {
  const accts = accountsFor(g.name);
  if (!accts.length) return "";
  state.addedOnline = state.addedOnline || {};
  const label = accts.map((a) => a.name).join(" or ");
  const done = g.items.filter((it) => state.addedOnline[it.key]).length;
  return `<details class="acctbox" data-acct="${esc(g.name)}" ${openAccts.has(g.name) ? "open" : ""}>
    <summary>🔐 Shop this list on ${esc(label)} with my account <small>${done}/${g.items.length} added</small><span class="secarrow" aria-hidden="true"></span></summary>
    <div class="acctbody">
      <ol class="accsteps">
        <li>Sign in, or make an account, on the store's own site:
          ${accts.map((a) => `<a class="btn small" href="${a.signin}" target="_blank" rel="noopener">Sign in to ${esc(a.name)} ↗</a>`).join(" ")}</li>
        <li>Open each item and add it to your ${esc(label)} cart there, then tick it off here:</li>
      </ol>
      <ul class="acctlist">${g.items.map((it) => {
        const full = it.dupe.brand + " " + it.dupe.name;
        const c = state.cart[it.n];
        const orig = c && c.forItem ? state.inv.find((i) => i.key === c.forItem) : null;
        return `<li class="${state.addedOnline[it.key] ? "got" : ""}">
          <label><input type="checkbox" data-added-online="${it.key}" ${state.addedOnline[it.key] ? "checked" : ""}>
            <span>${esc(full)} <small>${money(it.price)}${orig && orig.shade ? ` · closest to your ${esc(orig.shade.name)}` : ""}</small></span></label>
          <span class="acctopen">${accts.map((a) => `<a href="${a.search}${encodeURIComponent(full)}" target="_blank" rel="noopener">Open on ${esc(a.name)} ↗</a>`).join("")}</span>
        </li>`;
      }).join("")}</ul>
      <button type="button" class="linkbtn" data-copy-list="${esc(g.name)}">📋 Copy this list</button>
      <p class="hint small">Stores don't let other websites put things in your cart, so each link opens the product on the store's site for you to add. You only ever type your password on the store's site.</p>
    </div>
  </details>`;
}

function renderCartGroups() {
  const box = $("cartGroups");
  $("buyingCount").textContent = state.cart.length;
  if (!state.cart.length) {
    box.innerHTML = `<p class="empty">Nothing yet. In <button type="button" class="linkbtn" data-tab-go="makeup">My makeup</button>, tap <b>Find dupes</b> on something you need, then pick <b>Buy online</b> or <b>Buy in store</b>.</p>`;
    return;
  }
  const { stops, sites, other, storeCount, onlineCount } = cartPlan();
  const sum = (its) => money(its.reduce((s, it) => s + it.price, 0));
  const count = (n) => `${n} item${n === 1 ? "" : "s"}`;

  let storeHtml = "";
  if (storeCount) {
    storeHtml = `<section class="carea">
      <h3>🏬 In stores <span>${count(storeCount)} · ${sum(stops.flatMap((s) => s.items))}</span></h3>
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
      <h3>💻 Online <span>${count(onlineCount)} · ${sum(sites.flatMap((s) => s.items))}</span></h3>
      ${sites.map((g) => `<div class="pstop online-stop">
          <p class="pname2"><b>${esc(g.name)}</b><span>${count(g.items.length)}</span></p>
          <ul class="cartlist">${g.items.map((it) => cartRow(it, "online")).join("")}</ul>
          ${shopWithAccount(g)}
        </div>`).join("")}
      <p class="hint">Shipping can add to the price online. Check before you check out.</p>
    </section>`;
  }

  const otherHtml = other.length ? `<section class="carea">
      <h3>🛍️ Your own items <span>${count(other.length)} · ${sum(other)}</span></h3>
      <ul class="cartlist">${other.map((it) => cartRow(it, "other")).join("")}</ul>
    </section>` : "";

  box.innerHTML = storeHtml + webHtml + otherHtml;
}

// ---------- screens: log in → my collections → a collection → dupes ----------
function go(screen, extra) {
  nav = Object.assign({}, nav, { screen }, extra || {});
  render();
  const top = $("solTitle");
  if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
}

function openCollection(id) {
  const c = cols.find((x) => x.id === id);
  if (!c) return;
  state = c;
  ["near", "loc", "mode", "prices", "inv", "cart"].forEach((k) => { if (state[k] === undefined) state[k] = blankCollection("")[k]; });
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
    ? `<span>Signed in as <b>${esc(Accounts.displayName(user))}</b></span> <button type="button" class="btn ghost small" id="logOut">Log out</button>`
    : "";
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

function renderCollections() {
  const box = $("collectionList");
  if (!cols.length) {
    box.innerHTML = `<p class="empty">You don't have any collections yet. Name your first one below.</p>`;
    return;
  }
  box.innerHTML = cols.slice().sort((a, b) => b.updated - a.updated).map((c) => {
    const n = (st) => c.inv.filter((i) => i.status === st).length;
    const cartTotal = cents(c.cart.reduce((s, i) => s + i.price, 0) * (1 + (Number(c.tax) || 0) / 100));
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
    renderDupeList();
    renderDupes();
    renderCart();
  }
}

function update() {
  save();
  render();
}

// ---------- pages: start screen, solution, takeaways ----------
function showView() {
  const h = location.hash;
  const id = h === "#solution" ? "solution" : "start";
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== id));
  const take = h === "#takeaways" || h === "#results";
  document.querySelectorAll(".top nav a").forEach((a) => {
    const href = a.getAttribute("href");
    a.setAttribute("aria-current", (take ? href === "#takeaways" : href === "#" + id) ? "page" : "false");
  });
  if (take) {
    // Takeaways live in a dropdown on the start screen: open it and scroll to it.
    const d = $("takeaways");
    d.open = true;
    d.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    window.scrollTo(0, 0);
  }
}
window.addEventListener("hashchange", showView);

// ---------- events ----------
function signedIn(u) {
  user = u;
  cols = Accounts.collections(u);
  importOld();
  let open = null;
  try { open = sessionStorage.getItem("scoop.open"); } catch (e) {}
  if (open && cols.some((c) => c.id === open)) openCollection(open);
  else go("collections");
}

function init() {
  fillPickers();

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
    if (e.target.dataset && e.target.dataset.acct) {
      if (e.target.open) openAccts.add(e.target.dataset.acct); else openAccts.delete(e.target.dataset.acct);
      return;
    }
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
    if (t.id === "logOut") {
      Accounts.logOut();
      try { sessionStorage.removeItem("scoop.open"); } catch (err) {}
      user = null; cols = []; state = blankCollection("");
      go("auth");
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
    } else if (d.copyList) {
      const g = cartPlan().sites.find((x) => x.name === d.copyList);
      if (g) {
        const text = `My ${g.name} list (from The Scoop on the Dupes):\n` + g.items.map((it) => `- ${it.dupe.brand} ${it.dupe.name} (${money(it.price)})`).join("\n");
        const done = () => toast("List copied. Paste it anywhere.");
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => prompt("Copy your list:", text));
        else prompt("Copy your list:", text);
      }
    } else if (d.st && d.stItem) {
      const item = state.inv.find((i) => i.key === d.stItem);
      if (item && item.status !== d.st) {
        item.status = d.st;
        openBoxes.add(d.st);
        if (wanted(item)) toast(`Moved to <b>${STATUS[d.st]}</b>. It's now in <button type="button" class="linkbtn" data-tab-go="dupes">Dupes</button> too.`);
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
      state.mode = state.mode || {};
      if (d.pick === "online") state.mode[d.key] = "online"; else delete state.mode[d.key];
      if (state.cart.some((c) => c.key === d.key)) { update(); return; }
      const [pid, i] = d.key.split(":");
      const p = productById(pid);
      const dupe = p.dupes[i];
      if (!duplicateOk(p.type, d.for)) { update(); return; }
      if (!addToCart({ key: d.key, label: `${dupe.brand} ${dupe.name}`, price: cents(dupePrice(pid, i)), forItem: d.for })) update();
    } else if (d.add) {
      const [pid, i] = d.add.split(":");
      const p = productById(pid);
      const dupe = p.dupes[i];
      if (!duplicateOk(p.type, d.for)) return;
      addToCart({ key: d.add, label: `${dupe.brand} ${dupe.name}`, price: cents(dupePrice(pid, i)), forItem: d.for });
    } else if (d.removeCart !== undefined) {
      state.cart.splice(Number(d.removeCart), 1);
      $("warn").classList.remove("show");
      update();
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
    const ao = e.target.dataset && e.target.dataset.addedOnline;
    if (ao) {
      state.addedOnline = state.addedOnline || {};
      if (e.target.checked) state.addedOnline[ao] = true; else delete state.addedOnline[ao];
      update();
      return;
    }
    const sf = e.target.dataset && e.target.dataset.statusFor;
    if (sf) {
      const item = state.inv.find((i) => i.key === sf);
      if (item) item.status = e.target.value;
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

  $("clearCart").addEventListener("click", () => {
    state.cart = [];
    $("warn").classList.remove("show");
    update();
  });

  showView();
  const u = Accounts.current();
  if (u) signedIn(u); else go("auth");
}

init();
