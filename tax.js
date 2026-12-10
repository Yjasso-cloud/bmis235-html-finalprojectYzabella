// Sets the sales tax automatically from your ZIP code or location.
//
// 1. Spokane County ZIP codes: exact combined rate for that ZIP
//    (Kintsugi's Spokane County table, as of November 2026:
//    https://trykintsugi.com/sales-tax-guides/usa/washington/spokane-county).
// 2. Anywhere else in Washington: the Washington Department of Revenue's free
//    rate lookup by map location (https://dor.wa.gov/wa-sales-tax-rate-latitudelongitude-lookup-url-interface).
// 3. Other states (or if Washington's lookup doesn't answer): that state's
//    average combined state + local rate (Tax Foundation, as of July 1, 2026:
//    https://taxfoundation.org/data/all/state/2026-sales-tax-rates-midyear/).
//    Local rates differ inside a state, so this one is an estimate.

const SPOKANE_ZIP_TAX = {
  "99001": 9.2, "99003": 8.1, "99004": 8.9, "99005": 8.9, "99006": 8.1, "99009": 8.1, "99011": 8.9,
  "99012": 8.1, "99014": 8.9, "99016": 9.0, "99018": 8.1, "99019": 9.0, "99020": 8.1, "99021": 8.9,
  "99022": 8.9, "99023": 8.1, "99025": 8.1, "99027": 9.0, "99030": 8.1, "99031": 8.1, "99036": 8.1,
  "99037": 9.0, "99039": 8.1, "99201": 9.1, "99202": 9.1, "99203": 9.1, "99204": 9.1, "99205": 9.1,
  "99206": 9.0, "99207": 9.1, "99208": 9.1, "99209": 9.1, "99210": 9.1, "99211": 9.0, "99212": 9.1,
  "99213": 9.0, "99214": 9.0, "99215": 9.0, "99216": 9.0, "99217": 9.1, "99218": 9.1, "99219": 9.1,
  "99220": 9.1, "99223": 9.1, "99224": 9.2, "99228": 8.9, "99251": 8.9, "99252": 9.1, "99256": 9.1,
  "99258": 9.1, "99260": 9.1
};

const STATE_AVG_TAX = {
  AL: 9.46, AK: 1.82, AZ: 8.54, AR: 9.48, CA: 9.03, CO: 7.89, CT: 6.35, DE: 0, DC: 6.0, FL: 6.98,
  GA: 7.56, HI: 4.5, ID: 6.03, IL: 8.98, IN: 7.0, IA: 6.94, KS: 8.71, KY: 6.0, LA: 10.13, ME: 5.5,
  MD: 6.0, MA: 6.25, MI: 6.0, MN: 8.14, MS: 7.06, MO: 8.44, MT: 0, NE: 6.98, NV: 8.24, NH: 0,
  NJ: 6.6, NM: 7.68, NY: 8.54, NC: 7.1, ND: 7.09, OH: 7.29, OK: 9.06, OR: 0, PA: 6.34, RI: 7.0,
  SC: 7.49, SD: 6.11, TN: 9.61, TX: 8.2, UT: 7.42, VT: 6.43, VA: 5.77, WA: 9.57, WV: 6.6, WI: 5.72, WY: 5.39
};

const STATE_NAMES = {
  "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO",
  "Connecticut": "CT", "Delaware": "DE", "District of Columbia": "DC", "Florida": "FL", "Georgia": "GA",
  "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS",
  "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA",
  "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO", "Montana": "MT",
  "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM",
  "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK",
  "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD",
  "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA", "Washington": "WA",
  "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"
};

const Tax = (() => {
  // Washington's own lookup by map location. Returns a percent, or null.
  async function washington(spot) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 8000);
      const url = `https://webgis.dor.wa.gov/webapi/LatLongRates.aspx?output=text&latitude=${spot.lat}&longitude=${spot.lon}`;
      const r = await fetch(url, { signal: ctl.signal });
      clearTimeout(timer);
      const m = (await r.text()).match(/Rate=([0-9.]+)/);
      const rate = m ? parseFloat(m[1]) : NaN;
      return rate > 0 && rate < 0.2 ? Math.round(rate * 1000) / 10 : null;
    } catch (e) {
      return null; // blocked or offline: fall back to the table
    }
  }

  // Returns { rate, note } where rate is a percent, or null if we can't tell.
  async function forSpot(spot) {
    const zip = spot.zip;
    if (zip && SPOKANE_ZIP_TAX[zip] != null) {
      return { rate: SPOKANE_ZIP_TAX[zip], note: `exact rate for ZIP ${zip} (Spokane County, Nov 2026)` };
    }
    if (spot.state === "WA") {
      const wa = await washington(spot);
      if (wa != null) return { rate: wa, note: "exact rate from the Washington Department of Revenue" };
    }
    if (spot.state && STATE_AVG_TAX[spot.state] != null) {
      const avg = STATE_AVG_TAX[spot.state];
      return { rate: avg, note: avg === 0 ? `${spot.state} has no sales tax` : `${spot.state} average (July 2026), your exact local rate may be a little different` };
    }
    return { rate: null, note: "" };
  }

  return { forSpot };
})();
