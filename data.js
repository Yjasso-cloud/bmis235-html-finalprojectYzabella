// Makeup products and their reported dupes.
// "price" is the price the site starts with (the cheapest online price we found
// when there is one). Anyone can change a price before adding it to the cart.
// "match" is Skinsort's similarity score when one exists.
//
// "stores": store chains that carry the dupe in person (keys from CHAINS below).
// "online": the cheapest online price we found (checked Dec 2026), or null if
//           we couldn't confirm one. Prices change, so always check the store.
// "onlineOnly": true when you can't buy it in a US store.

// What each website charges to ship a small order, checked Dec 2026.
// "fee": standard shipping. "min": orders this big ship free.
// Leave "fee" out when we couldn't confirm it, and the site asks you to type it.
// "pickup": true when you can order online and pick up at the store for free.
const ANY_SITE = "Online (compare prices)";
const SHIPPING = {
  "Walmart.com": { fee: 6.99, min: 35, member: "Walmart+ members ship free." },
  "Target.com": { fee: 5.99, min: 35, member: "Target Circle Card orders ship free.", pickup: true },   // target.com/help
  "Ulta.com": { fee: 6.95, min: 35, pickup: true },                                                      // ulta.com/guestservices
  "Kohls.com": { fee: 8.95, min: 49, pickup: true },                                                     // kohls.com/faq
  "Dodoskin": { fee: 6.9, min: 60 },                                                                     // dodoskin.com
  "YesStyle": { min: 35 },
  "Fred Meyer / Kroger online": { min: 35 }
};

const SOURCES = {
  skinsortBTW: {
    label: "Skinsort",
    url: "https://skinsort.com/products/too-faced/born-this-way-super-coverage-multi-use-concealer/dupes",
    year: "checked Dec 2026"
  },
  yahooShapeTape: {
    label: "Yahoo Lifestyle",
    url: "https://www.yahoo.com/lifestyle/7-drugstore-dupes-rival-tarte-203023469.html",
    year: "2023"
  },
  skinsortRare: {
    label: "Skinsort",
    url: "https://skinsort.com/products/rare-beauty/soft-pinch-liquid-blush/charm/dupes",
    year: "checked Dec 2026"
  },
  britRare: {
    label: "Brit + Co",
    url: "https://www.brit.co/rare-beauty-blush-dupe",
    year: "2023"
  },
  aolDior: {
    label: "AOL",
    url: "https://www.aol.com/dupes-might-better-viral-dior-025700778.html",
    year: "checked Dec 2026"
  },
  yahooMercier: {
    label: "Yahoo Lifestyle",
    url: "https://www.yahoo.com/lifestyle/under-15-dupes-laura-mercier-180046834.html",
    year: "2023"
  },
  hudaSpray: {
    label: "Huda Beauty blog",
    url: "https://hudabeauty.com/blogs/makeup/this-10-e-l-f-setting-spray-dupes-all-your-spenny-faves",
    year: "updated 2026"
  },
  www: {
    label: "Who What Wear",
    url: "https://www.whowhatwear.com/best-beauty-dupes",
    year: "checked Dec 2026"
  },
  bustle: {
    label: "Bustle",
    url: "https://www.bustle.com/p/16-drugstore-dupes-for-cult-favorite-high-end-makeup-69501",
    year: "2017"
  }
};

// Store chains you can walk into. "match" finds them on the map.
// "search" opens the store's own website search, where you can check
// "pick up in store" stock for a specific location.
const CHAINS = {
  walmart:   { label: "Walmart",    match: /walmart/i,      skip: /fuel|gas|tire|auto|vision|optical|money|pickup/i, search: "https://www.walmart.com/search?q=" },
  target:    { label: "Target",     match: /^target\b/i,    skip: /optical|pharmacy|mobile|starbucks/i,              search: "https://www.target.com/s?searchTerm=" },
  ulta:      { label: "Ulta Beauty",match: /\bulta\b/i,     skip: null,                                              search: "https://www.ulta.com/search?search=" },
  sephora:   { label: "Sephora",    match: /sephora/i,      skip: null,                                              search: "https://www.sephora.com/search?keyword=" },
  kohls:     { label: "Kohl's (Sephora inside)", match: /kohl'?s/i, skip: null,                                       search: "https://www.kohls.com/search.jsp?search=" },
  cvs:       { label: "CVS",        match: /\bcvs\b/i,      skip: /minuteclinic/i,                                   search: "https://www.cvs.com/search?searchTerm=" },
  walgreens: { label: "Walgreens",  match: /walgreens/i,    skip: null,                                              search: "https://www.walgreens.com/search/results.jsp?Ntt=" },
  fredmeyer: { label: "Fred Meyer", match: /fred meyer/i,   skip: /fuel|gas|jewel/i,                                 search: "https://www.fredmeyer.com/search?query=" }
};

// Common lists so each dupe doesn't repeat them.
const DRUGSTORE = ["walmart", "target", "ulta", "cvs", "walgreens", "fredmeyer"];
const SEPHORA_ONLY = ["sephora", "kohls"];

const PRODUCTS = [
  {
    id: "tf-btw",
    brand: "Too Faced",
    name: "Born This Way Super Coverage Concealer",
    type: "Concealer",
    price: 36,
    dupes: [
      { brand: "e.l.f.", name: "Hydrating Camo Concealer", price: 7, match: 77, src: "skinsortBTW",
        stores: DRUGSTORE, online: { at: "Target.com", url: "https://www.target.com/s?searchTerm=", price: 7, note: "Walmart.com has it for $8" } },
      { brand: "MCoBeauty", name: "Brighten & Perfect Cream Concealer", price: 12.79, match: 63, src: "skinsortBTW",
        stores: ["fredmeyer", "target"], online: { at: "Fred Meyer / Kroger online", url: "https://www.fredmeyer.com/search?query=", price: 12.79, note: "Target carries MCoBeauty too, but check this exact concealer" } },
      { brand: "Sephora Collection", name: "Best Skin Ever Full Coverage Multi-Use Concealer", price: 16, match: 73, src: "skinsortBTW",
        stores: SEPHORA_ONLY, online: null }
    ]
  },
  {
    id: "tarte-shape",
    brand: "Tarte",
    name: "Shape Tape Concealer",
    type: "Concealer",
    price: 31,
    dupes: [
      { brand: "Rimmel", name: "Stay Matte Concealer", price: 7.30, src: "yahooShapeTape",
        stores: ["walmart", "target", "cvs", "walgreens", "ulta"], online: { at: "Walmart.com", url: "https://www.walmart.com/search?q=", price: 7.30, note: "price changes by shade, about $7 to $13" } },
      { brand: "e.l.f.", name: "16HR Camo Concealer", price: 8, src: "yahooShapeTape",
        stores: DRUGSTORE, online: { at: "Walmart.com or Target.com", url: "https://www.walmart.com/search?q=", price: 8, note: "same price at both" } },
      { brand: "Wet n Wild", name: "Photo Focus Concealer", price: 7.90, src: "yahooShapeTape",
        stores: ["walmart", "target", "cvs", "walgreens", "ulta"], online: null },
      { brand: "L'Oréal", name: "Infallible Full Wear Concealer", price: 12.98, src: "yahooShapeTape",
        stores: DRUGSTORE, online: { at: "Walmart.com", url: "https://www.walmart.com/search?q=", price: 12.98, note: "some shades go on sale for about $8" } }
    ]
  },
  {
    id: "rare-blush",
    brand: "Rare Beauty",
    name: "Soft Pinch Liquid Blush",
    type: "Blush",
    price: 25,
    dupes: [
      { brand: "lilybyred", name: "Dewy Drop Cheek", price: 4.45, match: 78, src: "skinsortRare",
        stores: [], onlineOnly: true, online: { at: "YesStyle", url: "https://www.yesstyle.com/en/list.html?q=", price: 4.45, note: "clearance price; ships from Korea in 10 to 14 days, free shipping over $35" } },
      { brand: "Makeup Revolution", name: "Blush Bomb Cream Blush", price: 5, src: "britRare",
        stores: [], onlineOnly: true, online: { at: "Ulta.com", url: "https://www.ulta.com/search?search=", price: 5, note: "on sale, normally $10; online only" } },
      { brand: "3CE", name: "Sheer Liquid Blusher", price: 16.83, match: 79, src: "skinsortRare",
        stores: [], onlineOnly: true, online: { at: "Dodoskin", url: "https://www.dodoskin.com/search?q=", price: 16.83, note: "Korean brand, ships to the US" } }
    ]
  },
  {
    id: "nars-orgasm",
    brand: "NARS",
    name: "Blush in Orgasm",
    type: "Blush",
    price: 30,
    dupes: [
      { brand: "Sleek MakeUP", name: "Blush in Rose Gold", price: 13, src: "www",
        stores: [], onlineOnly: true, online: null, warning: "Hard to find in the US now. Some sellers say this shade was discontinued, so only buy from a seller with good reviews." }
    ]
  },
  {
    id: "dior-lipoil",
    brand: "Dior",
    name: "Addict Lip Glow Oil",
    type: "Lip",
    price: 40,
    dupes: [
      { brand: "Milani", name: "Fruit Fetish Lip Oil", price: 9.99, src: "aolDior",
        stores: ["ulta", "walmart", "target", "cvs", "walgreens"], online: null },
      { brand: "Rare Beauty", name: "Soft Pinch Tinted Lip Oil", price: 20, src: "aolDior",
        stores: SEPHORA_ONLY, online: null },
      { brand: "Kosas", name: "Wet Lip Oil Gloss", price: 18.75, src: "aolDior",
        stores: SEPHORA_ONLY, online: { at: "Kohls.com", url: "https://www.kohls.com/search.jsp?search=", price: 18.75, note: "on sale, normally $25 at Sephora" } }
    ]
  },
  {
    id: "mac-ruby",
    brand: "MAC",
    name: "Matte Lipstick in Ruby Woo",
    type: "Lip",
    price: 19,
    dupes: [
      { brand: "Barry M", name: "Satin Slick Lip Paint in Red My Lips", price: 9, src: "www",
        stores: [], onlineOnly: true, online: null, warning: "A UK brand, so in the US you'll mostly find it online through other sellers." }
    ]
  },
  {
    id: "lm-powder",
    brand: "Laura Mercier",
    name: "Translucent Loose Setting Powder",
    type: "Powder",
    price: null,
    dupes: [
      { brand: "CoverGirl", name: "Clean Invisible Loose Setting Powder", price: 5.97, src: "yahooMercier",
        stores: DRUGSTORE, online: { at: "Walmart.com", url: "https://www.walmart.com/search?q=", price: 5.97, note: "on sale, normally $6.78" } },
      { brand: "NYX", name: "Mineral Matte Finishing Powder", price: 11.99, src: "yahooMercier",
        stores: ["walmart", "target", "ulta", "cvs", "walgreens"], online: { at: "Walmart.com or Target.com", url: "https://www.target.com/s?searchTerm=", price: 11.99, note: "same price at both" } }
    ]
  },
  {
    id: "ud-allnighter",
    brand: "Urban Decay",
    name: "All Nighter Setting Spray",
    type: "Setting spray",
    price: 36,
    dupes: [
      { brand: "e.l.f.", name: "Stay All Night Micro-Fine Setting Mist", price: 10, src: "hudaSpray",
        stores: DRUGSTORE, online: { at: "Target.com", url: "https://www.target.com/s?searchTerm=", price: 10, note: "Walmart.com has it for $11" } }
    ]
  },
  {
    id: "ct-spray",
    brand: "Charlotte Tilbury",
    name: "Airbrush Flawless Setting Spray",
    type: "Setting spray",
    price: 36,
    dupes: [
      { brand: "e.l.f.", name: "Stay All Night Micro-Fine Setting Mist", price: 10, src: "hudaSpray",
        stores: DRUGSTORE, online: { at: "Target.com", url: "https://www.target.com/s?searchTerm=", price: 10, note: "Walmart.com has it for $11" } }
    ]
  },
  {
    id: "armani-silk",
    brand: "Giorgio Armani",
    name: "Luminous Silk Foundation",
    type: "Foundation",
    price: 64,
    dupes: [
      { brand: "L'Oréal", name: "True Match Liquid Foundation", price: 9.97, src: "www",
        stores: DRUGSTORE, online: { at: "Walmart.com", url: "https://www.walmart.com/search?q=", price: 9.97, note: "on sale, normally $13.99" } }
    ]
  },
  {
    id: "ysl-touche",
    brand: "Yves Saint Laurent",
    name: "Touche Éclat Brightening Pen",
    type: "Concealer",
    price: 35,
    dupes: [
      { brand: "Maybelline", name: "Dream Lumi Highlighting Concealer", price: 9, src: "www",
        stores: [], onlineOnly: true, online: null, warning: "This one appears to be discontinued. Stores don't carry it, and online sellers often charge more than it used to cost." }
    ]
  },
  {
    id: "tf-bts",
    brand: "Too Faced",
    name: "Better Than Sex Mascara",
    type: "Mascara",
    price: 23,
    dupes: [
      { brand: "L'Oréal", name: "Voluminous Lash Paradise Mascara", price: 10.97, src: "bustle",
        stores: DRUGSTORE, online: { at: "Walmart.com", url: "https://www.walmart.com/search?q=", price: 10.97, note: null } }
    ]
  },
  {
    id: "kvd-liner",
    brand: "Kat Von D",
    name: "Tattoo Liner",
    type: "Eyeliner",
    price: 20,
    dupes: [
      { brand: "Maybelline", name: "Master Precise Liquid Eyeliner", price: 8.99, src: "www",
        stores: DRUGSTORE, online: { at: "Target.com", url: "https://www.target.com/s?searchTerm=", price: 8.99, note: "Walmart sells a 2-pack, sometimes on sale" } }
    ]
  },
  {
    id: "benefit-hoola",
    brand: "Benefit",
    name: "Hoola Matte Bronzer",
    type: "Bronzer",
    price: 29,
    dupes: [
      { brand: "NYC", name: "Smooth Skin Bronzer in Sunny", price: 4, src: "bustle",
        stores: ["walmart", "cvs", "walgreens"], online: null, warning: "Getting harder to find. Walmart.com only had it from an outside seller at a much higher price, so check a drugstore first." }
    ]
  },
  {
    id: "abh-browwiz",
    brand: "Anastasia Beverly Hills",
    name: "Brow Wiz",
    type: "Brow",
    price: 21,
    dupes: [
      { brand: "NYX", name: "Micro Brow Pencil", price: 8.19, src: "bustle",
        stores: ["walmart", "target", "ulta", "cvs", "walgreens"], online: { at: "Target.com", url: "https://www.target.com/s?searchTerm=", price: 8.19, note: "sale price on some shades; most are about $11.89" } }
    ]
  }
];

// Spokane, WA combined sales tax (state 6.5% + city 2.6%), November 2026.
// Source: https://trykintsugi.com/sales-tax-guides/usa/washington/spokane
// Rates in Spokane ZIP codes range from about 8.9% to 9.2%.
const DEFAULT_TAX = 9.1;
