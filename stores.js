// Store finder: turns a ZIP code or city into a map spot, then looks up the
// closest Walmart, Target, Ulta, Sephora, Kohl's, CVS, Walgreens and Fred Meyer.
// Uses free, keyless services so it works on GitHub Pages:
//   - api.zippopotam.us for 5-digit ZIP codes
//   - OpenStreetMap Nominatim for city names
//   - OpenStreetMap Overpass for the store locations
// Store data comes from OpenStreetMap, so a brand-new or closed store may be off.

const Stores = (() => {
  const OVERPASS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter"
  ];

  async function geocode(text) {
    const q = text.trim();
    if (/^\d{5}$/.test(q)) {
      const r = await fetch("https://api.zippopotam.us/us/" + q);
      if (!r.ok) throw new Error("We couldn't find ZIP code " + q + ".");
      const j = await r.json();
      const p = j.places[0];
      return { label: `${p["place name"]}, ${p["state abbreviation"]} ${q}`, lat: +p.latitude, lon: +p.longitude,
        zip: q, state: p["state abbreviation"] };
    }
    const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&countrycodes=us&q=" + encodeURIComponent(q);
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    const j = r.ok ? await r.json() : [];
    if (!j.length) throw new Error(`We couldn't find "${q}". Try a 5-digit ZIP code.`);
    return Object.assign({ label: j[0].display_name.split(",").slice(0, 3).join(","), lat: +j[0].lat, lon: +j[0].lon },
      zipAndState(j[0].address));
  }

  // Pull the 5-digit ZIP and 2-letter state out of an OpenStreetMap address.
  function zipAndState(a) {
    a = a || {};
    const iso = (a["ISO3166-2-lvl4"] || "").replace("US-", "");
    const zip = (a.postcode || "").slice(0, 5);
    return { zip: /^\d{5}$/.test(zip) ? zip : null, state: iso || STATE_NAMES[a.state] || null };
  }

  // Current location: look up its ZIP and state so the tax can be set.
  async function reverse(spot) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${spot.lat}&lon=${spot.lon}`,
        { headers: { Accept: "application/json" } });
      if (r.ok) Object.assign(spot, zipAndState((await r.json()).address));
    } catch (e) { /* tax just won't change */ }
    return spot;
  }

  function miles(a, b) {
    const R = 3958.8, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function address(t) {
    const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
    return [street, t["addr:city"]].filter(Boolean).join(", ");
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // Main way: ask OpenStreetMap's search (Nominatim) for each store chain inside
  // a box around you. Its rules allow about one search per second, so this
  // takes around 10 seconds for all 8 chains.
  async function nearby(spot, radiusMiles, onProgress) {
    const dLat = radiusMiles / 69, dLon = radiusMiles / (69 * Math.cos(spot.lat * Math.PI / 180));
    const viewbox = [spot.lon - dLon, spot.lat + dLat, spot.lon + dLon, spot.lat - dLat].map((n) => n.toFixed(4)).join(",");
    const out = {};
    let answered = 0;
    const keys = Object.keys(CHAINS);
    for (const [n, key] of keys.entries()) {
      const c = CHAINS[key];
      const name = c.label.replace(/ \(.*\)/, "");
      out[key] = [];
      if (onProgress) onProgress(`Looking for ${name}… (${n + 1} of ${keys.length})`);
      try {
        const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=15&addressdetails=1&bounded=1" +
          "&viewbox=" + viewbox + "&q=" + encodeURIComponent(name);
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 12000);
        const r = await fetch(url, { headers: { Accept: "application/json" }, signal: ctl.signal });
        clearTimeout(timer);
        if (r.ok) {
          answered++;
          const seen = new Set();
          (await r.json()).forEach((x) => {
            const nm = x.name || "";
            if (!c.match.test(nm) || (c.skip && c.skip.test(nm))) return;
            const lat = +x.lat, lon = +x.lon;
            const id = lat.toFixed(3) + "," + lon.toFixed(3);
            if (seen.has(id)) return;
            seen.add(id);
            const a = x.address || {};
            const addr = [[a.house_number, a.road].filter(Boolean).join(" "), a.city || a.town || a.village || a.suburb].filter(Boolean).join(", ");
            out[key].push({ name: nm, addr, lat, lon, dist: miles(spot, { lat, lon }) });
          });
          out[key].sort((p, q) => p.dist - q.dist).splice(3);
        }
      } catch (e) { /* skip this chain */ }
      if (n < keys.length - 1) await wait(1100);
    }
    if (answered) return out;
    // Backup: the map servers, in case the search service is down.
    return nearbyOverpass(spot, radiusMiles);
  }

  async function nearbyOverpass(spot, radiusMiles) {
    // A box around the spot is much faster to search than a circle.
    const dLat = radiusMiles / 69, dLon = radiusMiles / (69 * Math.cos(spot.lat * Math.PI / 180));
    const bbox = [spot.lat - dLat, spot.lon - dLon, spot.lat + dLat, spot.lon + dLon].map((n) => n.toFixed(4)).join(",");
    const query = `[out:json][timeout:20][bbox:${bbox}];(
      nwr["brand"~"^(Walmart|Target|Ulta Beauty|Sephora|Kohl's|CVS Pharmacy|Walgreens|Fred Meyer)$"];
      nwr["name"~"^(Walmart|Target|Ulta|Sephora|Kohl's|CVS|Walgreens|Fred Meyer)"]["shop"];
      nwr["name"~"^(CVS|Walgreens)"]["amenity"="pharmacy"];
    );out center tags;`;

    // Free map servers go down sometimes, so try each one with a time limit.
    let data = null;
    for (const host of OVERPASS) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 15000);
      try {
        const r = await fetch(host, { method: "POST", body: "data=" + encodeURIComponent(query),
          headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: ctl.signal });
        const j = JSON.parse(await r.text());
        if (j && Array.isArray(j.elements)) { data = j; break; }
      } catch (e) { /* try the next server */ }
      finally { clearTimeout(timer); }
    }
    if (!data) throw new Error("The free store map isn't answering right now, so we can't measure distances. Use the map links below, or try again in a few minutes.");

    // Sort every store into its chain, nearest first, and drop duplicates.
    const out = {};
    Object.keys(CHAINS).forEach((k) => (out[k] = []));
    const seen = new Set();
    data.elements.forEach((el) => {
      const t = el.tags || {};
      const name = t.brand || t.name || "";
      const full = (t.name || "") + " " + (t.brand || "");
      const lat = el.lat ?? (el.center && el.center.lat);
      const lon = el.lon ?? (el.center && el.center.lon);
      if (lat == null) return;
      for (const [key, c] of Object.entries(CHAINS)) {
        if (!c.match.test(name) && !c.match.test(t.name || "")) continue;
        if (c.skip && c.skip.test(full)) continue;
        const id = key + ":" + lat.toFixed(3) + "," + lon.toFixed(3);
        if (seen.has(id)) break;
        seen.add(id);
        out[key].push({ name: t.name || c.label, addr: address(t), lat, lon, dist: miles(spot, { lat, lon }) });
        break;
      }
    });
    Object.values(out).forEach((list) => list.sort((a, b) => a.dist - b.dist).splice(3));
    return out;
  }

  function here() {
    return new Promise((ok, no) => {
      if (!navigator.geolocation) return no(new Error("Your browser can't share your location. Type a ZIP code instead."));
      navigator.geolocation.getCurrentPosition(
        (p) => ok(reverse({ label: "Your current location", lat: p.coords.latitude, lon: p.coords.longitude })),
        () => no(new Error("Location wasn't shared. Type a ZIP code instead.")),
        { timeout: 10000 }
      );
    });
  }

  const mapsUrl = (s) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`;
  // Backup when the store map is down: let Google Maps find the chain near you.
  const searchNear = (chainLabel, where) =>
    "https://www.google.com/maps/search/" + encodeURIComponent(chainLabel.replace(/ \(.*\)/, "") + " near " + where);

  return { geocode, nearby, here, mapsUrl, searchNear };
})();
