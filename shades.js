// Shades for each product, so people can pick the exact one they have or want.
// Shade names come from the brands and stores that sell them (Ulta, Sephora,
// John Lewis, Cult Beauty, Space NK, NARS, Laura Mercier; checked Dec 2026).
// The swatch colors are close matches drawn for this site, not the brand's own
// colors, so always check the real swatch in the store.

// Skin-tone colors from lightest to deepest, used to draw foundation,
// concealer and powder swatches.
const SKIN_RAMP = ["#f7e6d9", "#f1d3bd", "#e8c1a1", "#ddab86", "#cc946b", "#b67b53", "#9a6340", "#7d4c2f", "#5f3822", "#432618", "#2f1b12"];

function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function rgbToHex(r) { return "#" + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); }

// t goes from 0 (lightest) to 1 (deepest). tone nudges the undertone:
// "cool" pinker, "warm" peachier, "golden"/"honey" more yellow, "olive" greener.
function skinAt(t, tone) {
  const x = Math.max(0, Math.min(1, t)) * (SKIN_RAMP.length - 1);
  const i = Math.min(Math.floor(x), SKIN_RAMP.length - 2);
  const a = hexToRgb(SKIN_RAMP[i]), b = hexToRgb(SKIN_RAMP[i + 1]), f = x - i;
  let c = a.map((v, k) => v + (b[k] - v) * f);
  const shift = { cool: [6, -6, 4], warm: [8, 0, -10], golden: [4, 4, -18], honey: [6, 2, -14], olive: [-4, 4, -10], sand: [2, 2, -6] }[tone];
  if (shift) c = c.map((v, k) => v + shift[k]);
  return rgbToHex(c);
}

// Turn a list of names (lightest to deepest) into shades with swatches.
function skinShades(list) {
  return list.map((s, i) => {
    const [name, note, tone] = Array.isArray(s) ? s : [s, "", ""];
    return { name, note, hex: skinAt(list.length > 1 ? i / (list.length - 1) : 0.4, tone) };
  });
}

// Tarte codes end in a letter that tells the undertone: B beige, N neutral,
// S sand, H honey, G golden, W warm.
const TARTE_TONE = { B: "cool", N: "", S: "sand", H: "honey", G: "golden", W: "warm" };
const tarte = (list) => list.map(([code, desc]) => {
  const depth = parseInt(code, 10);
  return { name: `${code} ${desc}`, note: "", hex: skinAt((depth - 8) / (64 - 8), TARTE_TONE[code.slice(-1)]) };
});

const SHADES = {
  "tf-btw": skinShades([
    "Cloud", "Marshmallow", "Snow", "Cream Puff", "Seashell", "Pearl", "Porcelain", "Almond", "Vanilla", "Swan",
    ["Nude", "", "cool"], ["Light Beige", "", "cool"], ["Taffy", "", "cool"], ["Shortbread", "", "warm"], ["Golden Beige", "", "golden"],
    "Sand", "Latte", "Cookie", "Natural Beige", ["Warm Beige", "", "warm"], ["Golden", "", "golden"], ["Honey", "", "honey"],
    ["Warm Sand", "", "warm"], ["Butterscotch", "", "golden"], "Mocha", ["Maple", "", "warm"], ["Spiced Rum", "", "warm"], "Chai",
    "Mahogany", "Chestnut", ["Caramel", "", "golden"], "Toffee", "Sable", "Cocoa", "Ganache"
  ]),
  "tarte-shape": tarte([
    ["8B", "porcelain beige"], ["12B", "fair beige"], ["12N", "fair neutral"], ["12S", "fair"], ["16N", "fair-light neutral"],
    ["20B", "light"], ["20S", "light sand"], ["22B", "light beige"], ["22N", "light neutral"], ["27B", "light-medium beige"],
    ["27H", "light-medium honey"], ["27S", "light-medium sand"], ["29N", "light-medium"], ["34S", "medium sand"], ["35H", "medium honey"],
    ["35N", "medium"], ["36S", "medium-tan sand"], ["37G", "medium-tan golden"], ["38N", "medium-tan neutral"], ["42S", "tan sand"],
    ["44H", "tan honey"], ["47H", "tan-deep honey"], ["47S", "tan-deep sand"], ["48G", "tan-deep golden"], ["49W", "tan-deep warm"],
    ["51H", "deep honey"], ["53G", "deep golden"], ["53H", "deep honey"], ["53N", "deep"], ["53S", "deep sand"], ["54H", "deep honey"],
    ["55W", "rich warm"], ["57G", "rich golden"], ["57H", "rich honey"], ["57N", "rich"], ["57S", "rich sand"], ["59H", "rich honey"],
    ["59W", "rich warm"], ["60H", "mahogany honey"], ["60N", "mahogany"], ["60W", "mahogany warm"], ["61G", "espresso golden"],
    ["61H", "espresso honey"], ["61N", "espresso neutral"], ["62H", "espresso honey"], ["62W", "espresso warm"], ["63N", "espresso neutral"],
    ["64W", "espresso warm"]
  ]),
  "rare-blush": [
    { name: "Hope", note: "nude mauve, dewy", hex: "#c47f80" },
    { name: "Encourage", note: "soft neutral pink, dewy", hex: "#d9888b" },
    { name: "Virtue", note: "beige peach, dewy", hex: "#d99a7e" },
    { name: "Joy", note: "muted peach, dewy", hex: "#e58a6f" },
    { name: "Happy", note: "cool pink, dewy", hex: "#e46a95" },
    { name: "Lucky", note: "dewy", hex: "#ef6d86" },
    { name: "Believe", note: "dewy", hex: "#c95c7c" },
    { name: "Worth", note: "dewy", hex: "#a9455b" },
    { name: "Grateful", note: "true red, dewy", hex: "#cf2f3d" },
    { name: "Bliss", note: "matte", hex: "#d97a86" },
    { name: "Love", note: "terracotta, matte", hex: "#b85a45" },
    { name: "Grace", note: "matte", hex: "#a8576a" },
    { name: "Faith", note: "matte", hex: "#8e3a4c" },
    { name: "Spirited", note: "", hex: "#e0577a" },
    { name: "Adore", note: "", hex: "#cf6f86" },
    { name: "Resilience", note: "", hex: "#9c4a56" }
  ],
  "nars-orgasm": [
    { name: "777 Orgasm", note: "peachy pink with golden shimmer", hex: "#e48f86" },
    { name: "778 Orgasm Edge", note: "matte peachy pink", hex: "#dd8d84" },
    { name: "776 Orgasm X", note: "shimmering deep coral with gold pearl", hex: "#d4614f" },
    { name: "775 Orgasm Rush", note: "deep rose bronze with shimmer", hex: "#a85c4c" }
  ],
  "dior-lipoil": [
    { name: "000 Universal Clear", note: "", hex: "#f3eee9" },
    { name: "001 Pink", note: "light pink", hex: "#f2a0b8" },
    { name: "004 Coral", note: "bright coral", hex: "#f2846f" },
    { name: "006 Berry", note: "plum", hex: "#9c2f55" },
    { name: "007 Raspberry", note: "raspberry pink", hex: "#d2386b" },
    { name: "012 Rosewood", note: "rosewood", hex: "#b8636b" },
    { name: "015 Cherry", note: "fresh red", hex: "#d1283a" },
    { name: "020 Mahogany", note: "", hex: "#7c3a33" },
    { name: "031 Strawberry", note: "", hex: "#e04a5c" },
    { name: "041 Peachy", note: "", hex: "#f2a184" },
    { name: "046 Cranberry", note: "", hex: "#9e2238" },
    { name: "061 Poppy Coral", note: "pinkish coral", hex: "#ef6f6a" },
    { name: "062 Bronzed Glow", note: "warm brown", hex: "#a86a4e" },
    { name: "063 Pink Lilac", note: "soft purple", hex: "#c89ac8" },
    { name: "074 Jelly", note: "", hex: "#e0517e" },
    { name: "077 Rosy Candy", note: "", hex: "#f07ca0" },
    { name: "081 Latte", note: "", hex: "#b88a72" },
    { name: "085 Cupcake", note: "", hex: "#f4b6c8" },
    { name: "086 Minty", note: "", hex: "#cfe8dc" },
    { name: "087 Spicy", note: "", hex: "#c0473a" },
    { name: "088 Mocha", note: "", hex: "#7e5244" },
    { name: "104 Black Cherry", note: "", hex: "#4e1424" }
  ],
  "mac-ruby": [
    { name: "Ruby Woo", note: "retro matte blue-red", hex: "#b3172e" }
  ],
  "lm-powder": [
    { name: "Translucent", note: "fair to medium", hex: "#f2e3d3" },
    { name: "Translucent Honey", note: "medium with olive, warm or golden undertones", hex: "#e3c08f" },
    { name: "Translucent Medium Deep", note: "medium-deep to deep", hex: "#b98559" }
  ],
  "armani-silk": skinShades([
    "1", "2", "3", ["3.5", "", "warm"], "3.75", "4", "4.25", "4.5", "4.75", "5", "5.15", "5.25", "5.5", ["5.75", "", "warm"],
    ["5.8", "", "warm"], "5.9", "5.95", "6", ["6.25", "", "warm"], "6.5", "7", "7.5", "8", ["8.25", "", "cool"], "8.5", "9", "9.5", "10",
    "10.1", "10.5", "11", ["11.4", "", "warm"], "11.5", "11.75", ["11.8", "", "warm"], "12", ["12.1", "", "cool"], "12.5", "13", "13.25",
    "14", "15", "15.5", "15.8"
  ]),
  "ysl-touche": skinShades([
    "0 Luminous Milk", "1 Luminous Radiance", "1.5 Luminous Silk", "2 Luminous Ivory", "2.5 Luminous Vanilla", ["3 Luminous Peach", "", "warm"],
    "3.5 Luminous Almond", "4 Luminous Toffee", "4.5 Luminous Sand", ["5 Luminous Honey", "", "honey"], "5.5 Luminous Praline", "6",
    "6.5 Luminous Toffee", "7 Luminous Mocha", "7.5", "8"
  ]),
  "tf-bts": [
    { name: "Black", note: "", hex: "#1b1416" }
  ],
  "kvd-liner": [
    { name: "Trooper Black", note: "", hex: "#151214" },
    { name: "Mad Max Brown", note: "", hex: "#4a2e22" }
  ],
  "benefit-hoola": [
    { name: "Hoola Lite", note: "light", hex: "#c99572" },
    { name: "Hoola", note: "medium (the original)", hex: "#ad7854" },
    { name: "Hoola Caramel", note: "medium-deep", hex: "#8f5c3c" },
    { name: "Hoola Toasted", note: "deep", hex: "#6a3f28" }
  ],
  "abh-browwiz": [
    { name: "Blonde", note: "blonde hair, warm/gold undertone", hex: "#a8835c" },
    { name: "Taupe", note: "blonde hair, cool/ash undertone", hex: "#8b7765" },
    { name: "Strawburn", note: "light red hair, warm undertone", hex: "#a5603f" },
    { name: "Caramel", note: "red hair, light undertone", hex: "#8a5a3a" },
    { name: "Auburn", note: "red hair, dark undertone", hex: "#71392b" },
    { name: "Soft Brown", note: "light brown hair", hex: "#7a5a44" },
    { name: "Chocolate", note: "medium brown hair, warm/gold undertone", hex: "#5e3f2c" },
    { name: "Medium Brown", note: "medium brown hair, cool/ash undertone", hex: "#5a4637" },
    { name: "Ash Brown", note: "grey hair, cool/ash undertone", hex: "#6b6058" },
    { name: "Dark Brown", note: "dark brown hair, warm undertone", hex: "#3f2a1f" },
    { name: "Ebony", note: "black hair, warm undertone", hex: "#2a1d17" },
    { name: "Granite", note: "black hair, cool undertone", hex: "#2b2a2b" }
  ]
};

// For makeup people add themselves: a simple set of colors by type.
const GENERIC_SHADES = {
  Foundation: skinShades(["Fair", "Light", "Light-medium", "Medium", "Tan", "Deep", "Rich"]),
  Concealer: skinShades(["Fair", "Light", "Light-medium", "Medium", "Tan", "Deep", "Rich"]),
  Powder: [
    { name: "Translucent", note: "", hex: "#f2e9df" }, ...skinShades(["Light", "Medium", "Tan", "Deep"])
  ],
  Blush: [
    { name: "Pink", note: "", hex: "#ec8aa5" }, { name: "Peach", note: "", hex: "#f0a07e" }, { name: "Coral", note: "", hex: "#ef7562" },
    { name: "Mauve", note: "", hex: "#b9787f" }, { name: "Berry", note: "", hex: "#a33e5d" }, { name: "Red", note: "", hex: "#c9343e" }
  ],
  Lip: [
    { name: "Clear", note: "", hex: "#f3eee9" }, { name: "Nude", note: "", hex: "#c99583" }, { name: "Pink", note: "", hex: "#e5779b" },
    { name: "Coral", note: "", hex: "#ee7462" }, { name: "Red", note: "", hex: "#be1f32" }, { name: "Berry", note: "", hex: "#8f2a4c" },
    { name: "Brown", note: "", hex: "#7d4a3a" }
  ],
  Bronzer: [
    { name: "Light", note: "", hex: "#c99572" }, { name: "Medium", note: "", hex: "#ad7854" }, { name: "Deep", note: "", hex: "#6a3f28" }
  ],
  Brow: [
    { name: "Blonde", note: "", hex: "#a8835c" }, { name: "Light brown", note: "", hex: "#7a5a44" }, { name: "Medium brown", note: "", hex: "#5a4637" },
    { name: "Dark brown", note: "", hex: "#3f2a1f" }, { name: "Black", note: "", hex: "#1e1a19" }, { name: "Auburn", note: "", hex: "#71392b" }
  ],
  Eyeliner: [{ name: "Black", note: "", hex: "#151214" }, { name: "Brown", note: "", hex: "#4a2e22" }],
  Mascara: [{ name: "Black", note: "", hex: "#1b1416" }, { name: "Brown", note: "", hex: "#4a2e22" }]
};

// The shades to offer for an item: the product's own, or the simple set for its type.
function shadesFor(pid, cat) {
  if (pid && SHADES[pid]) return SHADES[pid];
  if (pid) return null;                // listed products without shades (like setting sprays)
  return GENERIC_SHADES[cat] || null;
}
