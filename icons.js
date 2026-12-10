// Simple drawings of each kind of product, so every option has a picture.
// They show what the product type looks like, not the exact brand packaging.

const ICON_COLORS = {
  Foundation: "#e3b48f", Concealer: "#efc9a6", Powder: "#f3e2d0", "Setting spray": "#cfe3ea",
  Primer: "#f2d7dd", Blush: "#e98a9a", Bronzer: "#c58b5c", Eyeshadow: "#b98ab0",
  Eyeliner: "#2b1d22", Mascara: "#2b1d22", Brow: "#7a5340", Lip: "#b4283f", Other: "#d9b8c0"
};

function productIcon(type, label) {
  const c = ICON_COLORS[type] || ICON_COLORS.Other;
  const k = "#6e1f36"; // burgundy packaging
  const shapes = {
    Concealer: `<rect x="25" y="26" width="14" height="30" rx="4" fill="${c}"/><rect x="27" y="6" width="10" height="21" rx="3" fill="${k}"/>`,
    Foundation: `<rect x="16" y="24" width="32" height="34" rx="6" fill="${c}"/><rect x="26" y="14" width="12" height="10" fill="${k}"/><rect x="24" y="8" width="20" height="6" rx="2" fill="${k}"/>`,
    Powder: `<ellipse cx="32" cy="44" rx="22" ry="10" fill="${c}"/><rect x="10" y="30" width="44" height="14" fill="${c}"/><ellipse cx="32" cy="30" rx="22" ry="10" fill="${k}"/>`,
    "Setting spray": `<rect x="20" y="22" width="24" height="36" rx="6" fill="${c}" stroke="${k}" stroke-width="2"/><rect x="27" y="12" width="10" height="10" fill="${k}"/><circle cx="48" cy="12" r="1.8" fill="${k}"/><circle cx="53" cy="8" r="1.5" fill="${k}"/><circle cx="54" cy="15" r="1.5" fill="${k}"/>`,
    Primer: `<path d="M22 8h20l-3 44h-14z" fill="${c}"/><rect x="24" y="50" width="16" height="8" rx="2" fill="${k}"/>`,
    Blush: `<circle cx="32" cy="34" r="22" fill="${k}"/><circle cx="32" cy="34" r="16" fill="${c}"/><circle cx="26" cy="29" r="4" fill="#fff" opacity=".35"/>`,
    Bronzer: `<rect x="10" y="14" width="44" height="40" rx="8" fill="${k}"/><rect x="16" y="20" width="32" height="28" rx="5" fill="${c}"/>`,
    Eyeshadow: `<rect x="8" y="16" width="48" height="34" rx="5" fill="${k}"/><rect x="13" y="21" width="11" height="11" rx="2" fill="#e9c3a5"/><rect x="26.5" y="21" width="11" height="11" rx="2" fill="${c}"/><rect x="40" y="21" width="11" height="11" rx="2" fill="#8a5a6c"/><rect x="13" y="34" width="11" height="11" rx="2" fill="#c98a6b"/><rect x="26.5" y="34" width="11" height="11" rx="2" fill="#d7a9b9"/><rect x="40" y="34" width="11" height="11" rx="2" fill="#5b3a3f"/>`,
    Eyeliner: `<g transform="rotate(35 32 32)"><rect x="28" y="4" width="8" height="40" rx="3" fill="${k}"/><path d="M28 44h8l-4 14z" fill="${c}"/></g>`,
    Mascara: `<rect x="18" y="20" width="12" height="38" rx="4" fill="${k}"/><rect x="38" y="6" width="4" height="30" fill="#8a6b72"/><rect x="35" y="32" width="10" height="22" rx="4" fill="${c}"/>`,
    Brow: `<g transform="rotate(35 32 32)"><rect x="28" y="4" width="8" height="42" rx="2" fill="${c}"/><path d="M28 46h8l-4 10z" fill="#3b2a22"/></g>`,
    Lip: `<rect x="22" y="34" width="20" height="24" rx="3" fill="${k}"/><rect x="25" y="24" width="14" height="12" fill="#d8b0b9"/><path d="M25 24 L25 12 Q32 4 39 10 L39 24z" fill="${c}"/>`,
    Other: `<rect x="16" y="22" width="32" height="34" rx="6" fill="${c}"/><rect x="14" y="14" width="36" height="10" rx="3" fill="${k}"/>`
  };
  return `<svg class="picon" viewBox="0 0 64 64" role="img" aria-label="${label ? label.replace(/"/g, "") + " (drawing)" : type}">
    <rect width="64" height="64" rx="14" fill="#f6dde2"/>${shapes[type] || shapes.Other}</svg>`;
}
