# BSE Tracker — Updates & Track Record

| Version | Date | Area | Summary |
| :--- | :--- | :--- | :--- |
| `v1.0.2` | 2026-11-30 | `updates.js` | Normalized `TURN` → `TURNSTAR` and added Turnstar semi-annual dividend schedule (`P0.10/sh`, ex-date `2026-11-26`, pay date `2026-12-10`, Dec payout). |
| `v1.0.1` | 2026-11-29 | Supabase & `app.js` | Enabled public read access on `xnews_disclosures` and added on-screen sync status/error banners. |
| `v1.0.0` | 2026-11-26 | GitHub Actions | Automated hourly sync for BSE stock prices (`bse_tickers`) and disclosures (`xnews_disclosures`). |
    {
        version: "v1.0.3",
        date: "2026-11-30",
        summary: "Auto-hide Stanbic IPO countdown card after close date",
        details: "Automatically hides the Stanbic IPO banner once 2026-11-27T17:00:00 has passed."
    }
| `v1.0.3` | 2026-11-30 | `updates.js` | Automatically hides the Stanbic IPO countdown card once the offer closing timestamp (`2026-11-27T17:00:00`) has passed. |
