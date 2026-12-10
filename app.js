// Dupe Budget: budget, owned makeup, dupes and a cart that can't go over budget.

const $ = (id) => document.getElementById(id);
const money = (n) => "$" + (Math.round(n * 100) / 100).toFixed(2);
const cents = (n) => Math.round(n * 100) / 100;

// ---------- saved state (stays in this browser only) ----------
const KEY = "dupeBudget.v1";
let state = { budget: 30, tax: DEFAULT_TAX, owned: [], cart: [], prices: {} };

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) state = Object.assign(state, saved);
  } catch (e) { /* storage blocked: start fresh */ }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

// ---------- math ----------
const rate = () => (Number(state.tax) || 0) / 100;
const budget = () => Math.max(0, Number(state.budget) || 0);
const subtotal = () => cents(state.cart.reduce((s, i) => s + i.price, 0));
const withTax = (amount) => cents(amount * (1 + rate()));
const total = () => withTax(subtotal());
const left = () => cents(budget() - total());

// Would adding this price keep the total at or under the budget?
function fits(price) {
  return withTax(subtotal() + price) <= budget() + 0.001;
}

// ---------- helpers ----------
const productById = (id) => PRODUCTS.find((p) => p.id === id);
const dupeKey = (pid, i) => pid + ":" + i;
function dupePrice(pid, i) {
  const k = dupeKey(pid, i);
  return k in state.prices ? state.prices[k] : productById(pid).dupes[i].price;
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function flash(msg) {
  const w = $("warn");
  w.textContent = msg;
  w.classList.add("show");
  clearTimeout(flash.t);
  flash.t = setTimeout(() => { if (total() <= budget()) w.classList.remove("show"); }, 5000);
}

// ---------- step 2: owned makeup ----------
function fillPicker() {
  const sel = $("productPick");
  const byType = {};
  PRODUCTS.forEach((p) => (byType[p.type] = byType[p.type] || []).push(p));
  sel.innerHTML = Object.keys(byType).sort().map((t) =>
    `<optgroup label="${esc(t)}">` +
    byType[t].map((p) => `<option value="${p.id}">${esc(p.brand)} ${esc(p.name)}</option>`).join("") +
    `</optgroup>`
  ).join("");
}

function renderOwned() {
  const box = $("owned");
  if (!state.owned.length) {
    box.innerHTML = `<p class="empty">Nothing added yet. Try your Too Faced concealer.</p>`;
    return;
  }
  box.innerHTML = state.owned.map((id) => {
    const p = productById(id);
    const price = p.price ? ` · about ${money(p.price)}` : "";
    return `<span class="chip">${esc(p.brand)} ${esc(p.name)}<small>${price}</small>
      <button type="button" data-remove-owned="${id}" aria-label="Remove ${esc(p.name)}">×</button></span>`;
  }).join("");
}

// ---------- step 3: dupes ----------
function renderDupes() {
  const box = $("dupes");
  if (!state.owned.length) {
    box.innerHTML = `<p class="empty">Add something you own in step 2 to see its dupes here.</p>`;
    return;
  }
  box.innerHTML = state.owned.map((id) => {
    const p = productById(id);
    const list = p.dupes
      .map((d, i) => ({ d, i, price: dupePrice(id, i) }))
      .sort((a, b) => a.price - b.price);

    const cards = list.map(({ d, i, price }) => {
      const key = dupeKey(id, i);
      const src = SOURCES[d.src];
      const inCart = state.cart.some((c) => c.key === key);
      const ok = fits(price);
      const after = withTax(price);
      const saving = p.price ? cents(p.price - price) : null;
      const over = cents(withTax(subtotal() + price) - budget());

      let badge;
      if (inCart) badge = `<span class="badge in">In your cart</span>`;
      else if (ok) badge = `<span class="badge ok">Fits your budget</span>`;
      else badge = `<span class="badge no">${money(over)} over budget</span>`;

      const rating = d.match
        ? `<span class="match">${d.match}% similar on Skinsort</span>`
        : `<span class="match">Recommended dupe</span>`;

      return `<article class="dupe ${!ok && !inCart ? "dim" : ""}">
        <div class="dupe-main">
          <p class="dbrand">${esc(d.brand)}</p>
          <h4>${esc(d.name)}</h4>
          <p class="meta">${rating} · <a href="${src.url}" target="_blank" rel="noopener">${esc(src.label)}, ${esc(src.year)}</a></p>
          ${badge}
        </div>
        <div class="dupe-buy">
          <label class="pricefield">Price
            <span class="money"><span>$</span><input type="number" min="0" step="0.01" value="${price}" data-price="${key}" aria-label="Price for ${esc(d.name)}"></span>
          </label>
          <p class="aftertax">${money(after)} with tax</p>
          ${saving !== null && saving > 0 ? `<p class="save">Save ${money(saving)}</p>` : ""}
          <button class="btn" type="button" data-add="${key}" ${inCart ? "disabled" : ""}>${inCart ? "Added" : "Add to cart"}</button>
        </div>
      </article>`;
    }).join("");

    return `<div class="group">
      <h3>Instead of ${esc(p.brand)} ${esc(p.name)}${p.price ? ` <span>(about ${money(p.price)})</span>` : ""}</h3>
      ${cards}
    </div>`;
  }).join("");
}

// ---------- cart ----------
function addToCart(item) {
  if (!(item.price >= 0)) { flash("Enter a price first."); return; }
  if (!fits(item.price)) {
    const over = cents(withTax(subtotal() + item.price) - budget());
    flash(`Not added. ${item.label} would put you ${money(over)} over your budget. You have ${money(Math.max(0, left()))} left.`);
    return;
  }
  state.cart.push(item);
  $("warn").classList.remove("show");
  update();
}

function renderCart() {
  const list = $("cartList");
  list.innerHTML = state.cart.length
    ? state.cart.map((c, n) => `<li><span>${esc(c.label)}</span><span>${money(c.price)}</span>
        <button type="button" data-remove-cart="${n}" aria-label="Remove ${esc(c.label)}">×</button></li>`).join("")
    : `<li class="empty">Your cart is empty.</li>`;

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

function update() {
  save();
  renderOwned();
  renderDupes();
  renderCart();
}

// ---------- events ----------
function init() {
  load();
  fillPicker();
  $("budget").value = state.budget;
  $("tax").value = state.tax;

  $("budget").addEventListener("input", (e) => { state.budget = e.target.value; $("warn").classList.remove("show"); update(); });
  $("tax").addEventListener("input", (e) => { state.tax = e.target.value; update(); });

  $("addOwned").addEventListener("click", () => {
    const id = $("productPick").value;
    if (!state.owned.includes(id)) state.owned.push(id);
    update();
  });

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.removeOwned) {
      state.owned = state.owned.filter((id) => id !== t.dataset.removeOwned);
      update();
    } else if (t.dataset.add) {
      const [pid, i] = t.dataset.add.split(":");
      const d = productById(pid).dupes[i];
      addToCart({ key: t.dataset.add, label: `${d.brand} ${d.name}`, price: cents(dupePrice(pid, i)) });
    } else if (t.dataset.removeCart !== undefined) {
      state.cart.splice(Number(t.dataset.removeCart), 1);
      $("warn").classList.remove("show");
      update();
    }
  });

  // Edited price: save it, update badges when the field loses focus.
  document.addEventListener("change", (e) => {
    const k = e.target.dataset && e.target.dataset.price;
    if (!k) return;
    const v = parseFloat(e.target.value);
    if (v >= 0) state.prices[k] = cents(v); else delete state.prices[k];
    update();
  });

  $("customForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("customName").value.trim();
    const price = parseFloat($("customPrice").value);
    if (!name) return;
    const before = state.cart.length;
    addToCart({ key: "custom:" + Date.now(), label: name, price: cents(price) });
    if (state.cart.length > before) e.target.reset();
  });

  $("clearCart").addEventListener("click", () => {
    state.cart = [];
    $("warn").classList.remove("show");
    update();
  });

  update();
}

init();

// ---------- problem tabs ----------
(function () {
  const tabs = [...document.querySelectorAll(".ptab")];
  function show(tab) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t));
    t.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      const next = tabs[(i + d + tabs.length) % tabs.length];
      show(next); next.focus();
    });
  });
})();
