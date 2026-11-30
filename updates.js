// --- BSE TRACKER UPDATES & CHANGE TRACK RECORD ---
window.BSE_UPDATES_RECORD = [
    {
        version: "v1.0.2",
        date: "2026-11-30",
        summary: "Turnstar dividend schedule & ticker alias normalization",
        details: "Mapped TURN -> TURNSTAR, set Turnstar semi-annual dividend (P0.10/sh, ex-date 2026-11-26, pay date 2026-12-10, Dec payMonth 11), and preserved reference dividend metadata during live price syncs."
    },
    {
        version: "v1.0.1",
        date: "2026-11-29",
        summary: "Supabase xnews_disclosures read permissions & sync status banner",
        details: "Added table grants/RLS read support for xnews_disclosures and on-screen sync error/status banners in the frontend."
    },
    {
        version: "v1.0.0",
        date: "2026-11-26",
        summary: "Automated Mansa API price sync + Playwright BSE disclosure workflow",
        details: "Configured hourly GitHub Actions sync pushing live BSE prices to bse_tickers and disclosures to xnews_disclosures."
    }
];

const EXTRA_TICKER_ALIASES = {
    "TURN": "TURNSTAR",
    "LUCARA": "LUC",
    "RDC": "RDCP",
    "STANBIC": "STANCHART"
};

const DIVIDEND_OVERRIDES = {
    "TURNSTAR": {
        name: "Turnstar Holdings Limited",
        type: "Domestic Equity",
        divYield: 0.0971,
        divAmount: 0.10,
        divDate: "2026-10-29",
        exDate: "2026-11-26",
        recordDate: "2026-11-30",
        payDate: "2026-12-10",
        payMonth: 11
    }
    // Add future dividend or metadata overrides here by ticker symbol:
    // "LETSHEGO": { divAmount: 0.0675, exDate: "2026-04-30", payDate: "2026-05-22", payMonth: 4 }
};

(function applyUpdatesPatch() {
    if (typeof normalizeTicker === "function" && typeof TICKER_ALIASES === "object") {
        Object.assign(TICKER_ALIASES, EXTRA_TICKER_ALIASES);
    }

    if (typeof STOCKS !== "undefined" && Array.isArray(STOCKS)) {
        Object.entries(DIVIDEND_OVERRIDES).forEach(([sym, patch]) => {
            const targetSym = (typeof normalizeTicker === "function") ? normalizeTicker(sym) : sym;
            const existing = STOCKS.find(s => ((typeof normalizeTicker === "function") ? normalizeTicker(s.symbol) : s.symbol) === targetSym);

            if (existing) {
                Object.assign(existing, patch);
            } else {
                STOCKS.push({
                    symbol: targetSym,
                    name: patch.name || targetSym,
                    type: patch.type || "Domestic Equity",
                    price: patch.price || 1.0,
                    divYield: patch.divYield || 0,
                    divAmount: patch.divAmount || 0,
                    divDate: patch.divDate || "-",
                    exDate: patch.exDate || "-",
                    recordDate: patch.recordDate || "-",
                    payDate: patch.payDate || "-",
                    payMonth: patch.payMonth !== undefined ? patch.payMonth : -1
                });
            }

            if (typeof REFERENCE_STOCKS_MAP !== "undefined" && REFERENCE_STOCKS_MAP instanceof Map) {
                const ref = REFERENCE_STOCKS_MAP.get(targetSym) || {};
                REFERENCE_STOCKS_MAP.set(targetSym, { ...ref, ...patch, symbol: targetSym });
            }
        });
    }

    // Wrap fetchLiveMarketData so dividend overrides & aliases stay applied after every Supabase sync
    if (typeof window.fetchLiveMarketData === "function" && !window.fetchLiveMarketData._hasUpdatesPatch) {
        const originalFetch = window.fetchLiveMarketData;
        window.fetchLiveMarketData = async function(manual = false) {
            const res = await originalFetch.apply(this, arguments);
            if (typeof STOCKS !== "undefined" && Array.isArray(STOCKS)) {
                Object.entries(DIVIDEND_OVERRIDES).forEach(([sym, patch]) => {
                    const targetSym = (typeof normalizeTicker === "function") ? normalizeTicker(sym) : sym;
                    const item = STOCKS.find(s => ((typeof normalizeTicker === "function") ? normalizeTicker(s.symbol) : s.symbol) === targetSym);
                    if (item) {
                        Object.assign(item, patch);
                    }
                });
                if (typeof saveAndRender === "function") {
                    saveAndRender();
                }
            }
            return res;
        };
        window.fetchLiveMarketData._hasUpdatesPatch = true;
    }

    // Helper you can call anytime from DevTools console: printUpdatesTrackRecord()
    window.printUpdatesTrackRecord = function() {
        console.table(window.BSE_UPDATES_RECORD);
        return window.BSE_UPDATES_RECORD;
    };

    if (typeof saveAndRender === "function") {
        saveAndRender();

        // --- FIGURE CARD STYLING FOR DASHBOARD & COUNTDOWN NUMBERS ---
(function applyFigureCardStyles() {
    if (!document.getElementById("bse-figure-card-style")) {
        const style = document.createElement("style");
        style.id = "bse-figure-card-style";
        style.textContent = `
            .figure-card {
                background: var(--input-bg);
                border: 1px solid var(--card-border);
                border-left: 3px solid var(--accent-orange);
                border-radius: 16px;
                padding: 12px 10px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
                transition: transform 0.18s ease, border-color 0.2s ease;
            }
            .figure-card:hover {
                transform: translateY(-1px);
                border-color: var(--accent-orange);
            }
            .figure-card strong {
                font-size: 1.08rem;
                font-weight: 700;
                line-height: 1.25;
                color: var(--text-main);
            }
            .figure-card span {
                font-size: 0.7rem;
                color: var(--text-muted);
                margin-top: 4px;
            }
            .summary-grid .figure-card strong,
            .metrics-grid .figure-card strong {
                color: var(--accent-orange);
            }
            #dash-total-pl.figure-value-positive {
                color: var(--success-color) !important;
            }
            #dash-total-pl.figure-value-negative {
                color: var(--danger-color) !important;
            }
        `;
        document.head.appendChild(style);
    }

    function enhanceFigureCards() {
        document.querySelectorAll(".cd-box, .countdown-unit").forEach(el => {
            el.classList.add("figure-card");
        });

        document.querySelectorAll(".stat-box, .metric-box").forEach(box => {
            box.classList.add("figure-card");
            const titleEl = box.querySelector(".stat-title") || box.querySelector("span");
            const valEl = box.querySelector(".stat-value") || box.querySelector("strong");
            if (titleEl && valEl && titleEl !== valEl) {
                // Ensure label sits cleanly on top and figure value is prominent below
                if (box.firstElementChild !== titleEl) {
                    box.prepend(titleEl);
                }
                if (box.lastElementChild !== valEl) {
                    box.append(valEl);
                }
            }
        });

        const plEl = document.getElementById("dash-total-pl");
        if (plEl) {
            const raw = (plEl.textContent || "").trim();
            plEl.classList.remove("figure-value-positive", "figure-value-negative");
            if (raw.startsWith("-")) {
                plEl.classList.add("figure-value-negative");
            } else {
                plEl.classList.add("figure-value-positive");
            }
        }
    }

    enhanceFigureCards();

    if (typeof window.saveAndRender === "function" && !window.saveAndRender._hasFigureCards) {
        const origSaveAndRender = window.saveAndRender;
        window.saveAndRender = function() {
            const result = origSaveAndRender.apply(this, arguments);
            enhanceFigureCards();
            return result;
        };
        window.saveAndRender._hasFigureCards = true;
    }
})();

        // --- AUTO-HIDE EXPIRED STANBIC IPO CARD ---
(function setupAutoHideIpoCard() {
    const IPO_CLOSE_TIMESTAMP = new Date("2026-11-27T17:00:00").getTime();

    function syncIpoBannerVisibility() {
        const isExpired = Date.now() >= IPO_CLOSE_TIMESTAMP;
        const countdownEls = [
            document.getElementById("ipo-days"),
            document.getElementById("ipo-hours"),
            document.getElementById("ipo-mins"),
            document.getElementById("ipo-secs")
        ];

        countdownEls.forEach(el => {
            if (!el) return;
            const parentCard = el.closest(".ipo-banner, .ipo-timer-card, .glass-card");
            if (!parentCard) return;

            if (isExpired) {
                parentCard.style.display = "none";
                parentCard.setAttribute("data-ipo-expired", "true");
            } else {
                parentCard.style.display = "";
                parentCard.removeAttribute("data-ipo-expired");
            }
        });
    }

    syncIpoBannerVisibility();
    setInterval(syncIpoBannerVisibility, 1000);
})();

    }
})();
