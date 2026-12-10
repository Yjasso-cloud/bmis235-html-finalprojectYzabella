// Makeup products and their reported dupes.
// Prices are what each source reported at the time it was written, so they
// may be out of date. The site lets you change any price before adding it.
// "match" is Skinsort's similarity score when one exists.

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

const PRODUCTS = [
  {
    id: "tf-btw",
    brand: "Too Faced",
    name: "Born This Way Super Coverage Concealer",
    type: "Concealer",
    price: 36,
    dupes: [
      { brand: "e.l.f.", name: "Hydrating Camo Concealer", price: 8, match: 77, src: "skinsortBTW" },
      { brand: "MCoBeauty", name: "Brighten & Perfect Cream Concealer", price: 12, match: 63, src: "skinsortBTW" },
      { brand: "Sephora Collection", name: "Best Skin Ever Full Coverage Multi-Use Concealer", price: 16, match: 73, src: "skinsortBTW" }
    ]
  },
  {
    id: "tarte-shape",
    brand: "Tarte",
    name: "Shape Tape Concealer",
    type: "Concealer",
    price: 31,
    dupes: [
      { brand: "Rimmel", name: "Stay Matte Concealer", price: 5.79, src: "yahooShapeTape" },
      { brand: "e.l.f.", name: "16HR Camo Concealer", price: 7, src: "yahooShapeTape" },
      { brand: "Wet n Wild", name: "Photo Focus Concealer", price: 7.90, src: "yahooShapeTape" },
      { brand: "L'Oréal", name: "Infallible Full Wear Concealer", price: 13.99, src: "yahooShapeTape" }
    ]
  },
  {
    id: "rare-blush",
    brand: "Rare Beauty",
    name: "Soft Pinch Liquid Blush",
    type: "Blush",
    price: 25,
    dupes: [
      { brand: "lilybyred", name: "Dewy Drop Cheek", price: 5, match: 78, src: "skinsortRare" },
      { brand: "Makeup Revolution", name: "Blush Bomb Cream Blush", price: 9, src: "britRare" },
      { brand: "3CE", name: "Sheer Liquid Blusher", price: 16, match: 79, src: "skinsortRare" }
    ]
  },
  {
    id: "nars-orgasm",
    brand: "NARS",
    name: "Blush in Orgasm",
    type: "Blush",
    price: 30,
    dupes: [
      { brand: "Sleek MakeUP", name: "Blush in Rose Gold", price: 13, src: "www" }
    ]
  },
  {
    id: "dior-lipoil",
    brand: "Dior",
    name: "Addict Lip Glow Oil",
    type: "Lip",
    price: 40,
    dupes: [
      { brand: "Ulta Beauty", name: "Fruit Fetish Lip Oil", price: 9.99, src: "aolDior" },
      { brand: "Rare Beauty", name: "Soft Pinch Tinted Lip Oil", price: 20, src: "aolDior" },
      { brand: "Kosas", name: "Wet Lip Oil Gloss", price: 22, src: "aolDior" }
    ]
  },
  {
    id: "mac-ruby",
    brand: "MAC",
    name: "Matte Lipstick in Ruby Woo",
    type: "Lip",
    price: 19,
    dupes: [
      { brand: "Barry M", name: "Satin Slick Lip Paint in Red My Lips", price: 9, src: "www" }
    ]
  },
  {
    id: "lm-powder",
    brand: "Laura Mercier",
    name: "Translucent Loose Setting Powder",
    type: "Powder",
    price: null,
    dupes: [
      { brand: "CoverGirl", name: "Clean Invisible Loose Setting Powder", price: 8.99, src: "yahooMercier" },
      { brand: "NYX", name: "Mineral Matte Finishing Powder", price: 9.99, src: "yahooMercier" }
    ]
  },
  {
    id: "ud-allnighter",
    brand: "Urban Decay",
    name: "All Nighter Setting Spray",
    type: "Setting spray",
    price: 36,
    dupes: [
      { brand: "e.l.f.", name: "Stay All Night Micro-Fine Setting Mist", price: 10, src: "hudaSpray" }
    ]
  },
  {
    id: "ct-spray",
    brand: "Charlotte Tilbury",
    name: "Airbrush Flawless Setting Spray",
    type: "Setting spray",
    price: 36,
    dupes: [
      { brand: "e.l.f.", name: "Stay All Night Micro-Fine Setting Mist", price: 10, src: "hudaSpray" }
    ]
  },
  {
    id: "armani-silk",
    brand: "Giorgio Armani",
    name: "Luminous Silk Foundation",
    type: "Foundation",
    price: 64,
    dupes: [
      { brand: "L'Oréal", name: "True Match Liquid Foundation", price: 8, src: "www" }
    ]
  },
  {
    id: "ysl-touche",
    brand: "Yves Saint Laurent",
    name: "Touche Éclat Brightening Pen",
    type: "Concealer",
    price: 35,
    dupes: [
      { brand: "Maybelline", name: "Dream Lumi Highlighting Concealer", price: 9, src: "www" }
    ]
  },
  {
    id: "tf-bts",
    brand: "Too Faced",
    name: "Better Than Sex Mascara",
    type: "Mascara",
    price: 23,
    dupes: [
      { brand: "L'Oréal", name: "Voluminous Lash Paradise Mascara", price: 7, src: "bustle" }
    ]
  },
  {
    id: "kvd-liner",
    brand: "Kat Von D",
    name: "Tattoo Liner",
    type: "Eyeliner",
    price: 20,
    dupes: [
      { brand: "Maybelline", name: "Master Precise Liquid Eyeliner", price: 6, src: "www" }
    ]
  },
  {
    id: "benefit-hoola",
    brand: "Benefit",
    name: "Hoola Matte Bronzer",
    type: "Bronzer",
    price: 29,
    dupes: [
      { brand: "NYC", name: "Smooth Skin Bronzer in Sunny", price: 4, src: "bustle" }
    ]
  },
  {
    id: "abh-browwiz",
    brand: "Anastasia Beverly Hills",
    name: "Brow Wiz",
    type: "Brow",
    price: 21,
    dupes: [
      { brand: "NYX", name: "Micro Brow Pencil", price: 10, src: "bustle" }
    ]
  }
];

// Spokane, WA combined sales tax (state 6.5% + city 2.6%), November 2026.
// Source: https://trykintsugi.com/sales-tax-guides/usa/washington/spokane
// Rates in Spokane ZIP codes range from about 8.9% to 9.2%.
const DEFAULT_TAX = 9.1;
