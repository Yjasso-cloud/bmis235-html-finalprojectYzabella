// Real product photos, linked from the stores' own image servers
// (Walmart, Ulta, Sephora, Kroger/Fred Meyer, Amazon and a few brand sites).
// The shade shown may differ from yours. If a photo ever stops loading,
// the site shows the drawn picture from icons.js instead.
// Keys: product id for the originals, "Brand Name" for the dupes.

const W = (u) => u + (u.includes("?") ? "" : "?odnHeight=300&odnWidth=300&odnBg=FFFFFF");

const PRODUCT_IMAGES = {
  // originals
  "tf-btw": W("https://i5.walmartimages.com/seo/Too-Faced-Born-This-Way-Super-Coverage-Multi-Use-Longwear-Concealer-Butterscotch_fad8e1e7-c305-4f29-8bda-e42ee54a2bd5.d6ee383f93895699b9995c81fdf0597d.jpeg"),
  "tarte-shape": W("https://i5.walmartimages.com/seo/Tarte-Double-Duty-Beauty-Shape-Tape-Contour-Concealer-Fair-Neutral_14ca7722-c322-4096-a036-25fedfedf812.a39aaa0914cf31e099c6c0ed4c5c7e1c.jpeg"),
  "rare-blush": "https://m.media-amazon.com/images/I/61huYGrgbBL._SL500_.jpg",
  "nars-orgasm": "https://m.media-amazon.com/images/I/613GdQKtI3L.jpg",
  "dior-lipoil": "https://media.sephora.eu/content/dam/gdam/europe/digital/pim/published/D/DIOR/P10063578/107923-media_principal-0.jpeg?scaleWidth=400&scaleHeight=400&scaleMode=fit",
  "mac-ruby": "https://m.media-amazon.com/images/I/91BDUEyJJ1L._SL500_.jpg",
  "lm-powder": W("https://i5.walmartimages.com/seo/Laura-Mercier-Translucent-Loose-Setting-Powder-Translucent-Medium-Deep-29g-1oz_52bec147-37b7-4d85-a674-bbac6af604eb.237f9f9d5c65388ec0b3991c0c6a1493.jpeg"),
  "ud-allnighter": W("https://i5.walmartimages.com/seo/Urban-Decay-All-Nighter-Long-Lasting-Makeup-Setting-Spray-118ml-4oz_0875fb9e-7d61-4d06-91fe-84b39da063fc.d534692cc83d9183945654059e932036.jpeg"),
  "ct-spray": W("https://i5.walmartimages.com/seo/Charlotte-Tilbury-Airbrush-Flawless-Setting-Spray-100ml-3-3oz_73087e92-f75b-4d4b-946e-c67cc084b0bf.dd676af23722e2188cd091a0765391a4.jpeg"),
  "armani-silk": W("https://i5.walmartimages.com/seo/Giorgio-Armani-Luminous-Silk-Foundation-5-1-1-oz-Foundation_3c32e4fb-c262-47cb-904f-2a6dcd9568da.1b9a1af1b93623ac0557c59adabf8f97.jpeg"),
  "ysl-touche": "https://m.media-amazon.com/images/I/61VvUj-e6+L._SL500_.jpg",
  "tf-bts": W("https://i5.walmartimages.com/seo/Too-Faced-Better-Than-Sex-Waterproof-Mascara-0-27-Oz_49a2141c-76a0-4ebd-95d6-0ae0d6d048b4.6b17d0e3b826ac4a5c875f6ead92e4bf.jpeg"),
  "kvd-liner": W("https://i5.walmartimages.com/seo/Kat-Von-D-Tattoo-Liner_73acc753-37b2-43b0-8c21-60ab3887b9b8.44093dc3a032a1d40fba323cb5f4e799.jpeg"),
  "benefit-hoola": W("https://i5.walmartimages.com/seo/Benefit-Hoola-Light-Matte-Bronzer-Hoola-Lite-8g-0-28oz_2f6269e8-772d-47a9-a57f-78d7ffaebeea.3035e786f54f37d802e414554ac90df7.jpeg"),
  "abh-browwiz": "https://media.ulta.com/i/ulta/2162560cm_alt04?w=300&h=300&fmt=auto",

  // dupes
  "e.l.f. Hydrating Camo Concealer": W("https://i5.walmartimages.com/seo/e-l-f-Cosmetics-Hydrating-Camo-Concealer-Medium-Beige_6817c005-0517-42d2-92d0-c332a326a7e3.33cf0415965d9e952282899c4e4563be.jpeg"),
  "MCoBeauty Brighten & Perfect Cream Concealer": "https://www.kroger.com/product/images/large/front/0933188002573",
  "Sephora Collection Best Skin Ever Full Coverage Multi-Use Concealer": "https://www.sephora.com/productimages/sku/s2710432-main-zoom.jpg?imwidth=315",
  "Rimmel Stay Matte Concealer": W("https://i5.walmartimages.com/seo/Rimmel-Stay-Matte-Concealer-Ivory_6e6d70ce-aa1d-45ef-9273-d33d71f51712_1.777ca791c01585a6193b809d3ae4ab66.jpeg"),
  "e.l.f. 16HR Camo Concealer": W("https://i5.walmartimages.com/seo/e-l-f-16HR-Camo-Concealer-Light-Ivory_e2ca2300-d1aa-4451-a31b-c86de2bafff4_1.98303d302a4acc035ee6c5a62ae91800.jpeg"),
  "Wet n Wild Photo Focus Concealer": W("https://i5.walmartimages.com/seo/wet-n-wild-Photo-Focus-Concealer-Light-Honey-Under-Eyes-Makeup-Blemish-Full-Coverage-Lightweight-EH6_a975911a-3799-4f35-862a-c68a263d08e9.5999f874fa0a72d350792c45847efc39.jpeg"),
  "L'Oréal Infallible Full Wear Concealer": W("https://i5.walmartimages.com/seo/L-Oreal-Paris-Infallible-Full-Wear-Concealer-up-to-24H-Full-Coverage-Waterproof-0-33-fl-oz_d6832a60-a949-4bcc-b7be-7cae4f21b411.77d2ac17493dd18075f5697d7b4dc44b.jpeg"),
  "lilybyred Dewy Drop Cheek": "https://s-beautyproducts.com/cdn/shop/files/IMG-2953_c4a324f2-9e33-42e9-a540-b6eda5c116e8.jpg?v=1763678322&width=400",
  "Makeup Revolution Blush Bomb Cream Blush": "https://m.media-amazon.com/images/I/71b5xEZkaKL._AC_SL500_.jpg",
  "3CE Sheer Liquid Blusher": "https://www.3cecosmetics.com/-/media/project/loreal/brand-sites/tce/apac/int/en-image-assets/all-prouducts/cheeks/blush/sheer-liquid-blusher/rich-contents-low/sheer_liquid_blusher_rc_02.jpg?rev=5ba5c85feb9546818bface13f76f68d7&hash=3D14E39D34A278406980C9A8AC0CA050",
  "Sleek MakeUP Blush in Rose Gold": "https://m.media-amazon.com/images/I/71IzjoTttBL._AC_SY300_SX300_QL70_ML2_.jpg",
  "Milani Fruit Fetish Lip Oil": W("https://i5.walmartimages.com/seo/Milani-Fruit-Fetish-Lip-Oil-Blackberry-Agave_efa16929-80fb-4ad3-a436-944dcea4481d.17fae84d73418089a977687fbd671774.jpeg"),
  "Rare Beauty Soft Pinch Tinted Lip Oil": "https://media.ulta.com/i/ulta/2647852?w=300&h=300&fmt=auto",
  "Kosas Wet Lip Oil Gloss": "https://www.sephora.com/productimages/sku/s2486769-main-zoom.jpg?imwidth=315",
  "Barry M Satin Slick Lip Paint in Red My Lips": "https://m.media-amazon.com/images/I/61RkAGngCcL._AC_SL500_.jpg",
  "CoverGirl Clean Invisible Loose Setting Powder": W("https://i5.walmartimages.com/seo/3-pack-COVERGIRL-Clean-Invisible-Loose-Powder-105-Translucent-Fair-0-63-oz_dfe19d16-5f61-417e-970e-af64b1b43a91.25ebaf25c78789df4d0b64c8d971177b.jpeg"),
  "NYX Mineral Matte Finishing Powder": "https://www.kroger.com/product/images/large/front/0080089781545",
  "e.l.f. Stay All Night Micro-Fine Setting Mist": W("https://i5.walmartimages.com/seo/e-l-f-Cosmetics-Stay-All-Night-Micro-Fine-Setting-Mist_aba1baea-7078-4f5c-a15d-1ec9c87a226d.6832280ff2dc8a8cbdf41f21a153a4d0.jpeg"),
  "L'Oréal True Match Liquid Foundation": W("https://i5.walmartimages.com/seo/L-Oreal-Paris-True-Match-Super-Blendable-Liquid-Foundation-Makeup-N9-Mahogany-1-fl-oz-Old-Version_bb5dd369-2880-4905-aea4-09a770f6811d.7a1a0fc54950220a314285019b28f50f.jpeg"),
  "Maybelline Dream Lumi Highlighting Concealer": W("https://i5.walmartimages.com/seo/Maybelline-New-York-Dream-Lumi-Touch-Highlighting-Concealer-Nude_1ba102a4-df90-4974-a416-a7fa4724e711.fb0cca77909903a24186b1961bae0c1a.jpeg"),
  "L'Oréal Voluminous Lash Paradise Mascara": W("https://i5.walmartimages.com/seo/L-Oreal-Paris-Voluminous-Lash-Paradise-Waterproof-Mascara-203-Black_24d7f51f-9be4-447a-b677-c00d62964248.3b86129f83f7527156d206c6a6a1272a.jpeg"),
  "Maybelline Master Precise Liquid Eyeliner": W("https://i5.walmartimages.com/seo/Maybelline-EyeStudio-Master-Precise-All-Day-Liquid-Eyeliner-Makeup-Matte-Black_fa6cb88a-77a0-47ac-9023-5ab617ac553e.45e14ae599a78bf266c65bfd20371299.jpeg"),
  "NYC Smooth Skin Bronzer in Sunny": "https://i.ebayimg.com/images/g/fyIAAOxy0x1TSpXj/s-l400.jpg",
  "NYX Micro Brow Pencil": W("https://i5.walmartimages.com/seo/NYX-Professional-Makeup-Micro-Vegan-Eyebrow-Pencil-Auburn-0-003-oz_71aee2ce-93fd-46e6-b045-76ae20f73603.62c55e1438ac18f3cdafb9af913e1a19.jpeg")
};

// Real photo if we have one, otherwise the drawing. A photo that fails to
// load swaps itself for the drawing (see app.js).
function productPic(key, type, label) {
  const src = PRODUCT_IMAGES[key];
  const drawing = productIcon(type, label);
  if (!src) return drawing;
  const safeLabel = String(label).replace(/"/g, "");
  return `<span class="pphoto" data-type="${type}" data-label="${safeLabel}"><img src="${src}" alt="${safeLabel}" loading="lazy" referrerpolicy="no-referrer" onerror="photoFailed(this)"></span>`;
}
function photoFailed(img) {
  const box = img.parentElement;
  box.outerHTML = productIcon(box.dataset.type, box.dataset.label);
}
