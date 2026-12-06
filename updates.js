// --- BSE TRACKER UPDATES & CHANGE TRACK RECORD ---
window.BSE_UPDATES_RECORD = [
    {
        version: "v1.0.7",
        date: "2026-12-04",
        summary: "Dynamic dividend status in app.js & BSE ticker cleanup",
        details: "Moved automatic PAID/UPCOMING dividend status and EST/PAID labels into app.js, filtered non-BSE/duplicate tickers, and removed DOM MutationObserver chart conflicts."
    },
    {
        version: "v1.0.6",
        date: "2026-12-01",
        summary: "Unfroze UI by removing MutationObserver & background intervals, kept safe ticker guard",
        details: "Eliminated MutationObserver loops and continuous polling intervals that froze mobile Chrome buttons; runs lightweight one-shot news tag resolution and sparkline rendering after render/fetch."
    },
    {
        version: "v1.0.5",
        date: "2026-12-01",
        summary: "Weak-ticker evidence guard, bad AND purge & FNBB top-card polish",
        details: "Added WEAK_TICKERS evidence checking so AND/ACCESS/ANG require explicit (TICKER) or company keyword proof, purged false AND tags, and removed STANBIC->STANCHART alias."
    },
    {
        version: "v1.0.4",
        date: "2026-11-30",
        summary: "Refined smart ticker resolution across all X-News & holdings items",
        details: "Replaces generic BSE and category tags (such as INTERIM, FINANCIAL, NOTICE, CAUTIONARY) with resolved company/project tickers."
    },
    {
        version: "v1.0.3",
        date: "2026-11-30",
        summary: "Figure cards, auto-hide expired IPO banner & interactive market sparklines",
        details: "Added figure-card styling for dashboard and countdown units, auto-hid the Stanbic IPO banner after 2026-11-27T17:00:00, and added clickable sparkline charts beside market symbols."
    },
    {
        version: "v1.0.2",
        date: "2026-11-30",
        summary: "Turnstar dividend schedule & ticker alias normalization",
        details: "Mapped TURN -> TURNSTAR, set Turnstar semi-annual dividend (P0.10/sh, ex-date 2026-11-26, pay date 2026-12-10, Dec payMonth 11)."
    },
    {
        version: "v1.0.1",
        date: "2026-11-29",
        summary: "Supabase xnews_disclosures read permissions & sync status banner",
        details: "Added table grants/RLS read support for xnews_disclosures and on-screen sync error/status banners."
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
    "ANG": "ANGLO",
    "BARC": "ABSA"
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
};

(function applyUpdatesPatch() {
    if (typeof normalizeTicker === "function" && typeof TICKER_ALIASES === "object") {
        Object.assign(TICKER_ALIASES, EXTRA_TICKER_ALIASES);
        if (TICKER_ALIASES["STANBIC"] === "STANCHART") {
            delete TICKER_ALIASES["STANBIC"];
        }
    }

    function applyOverridesToStocks() {
        if (typeof STOCKS === "undefined" || !Array.isArray(STOCKS)) return;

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

    applyOverridesToStocks();

    if (typeof window.fetchLiveMarketData === "function" && !window.fetchLiveMarketData._hasUpdatesPatch) {
        const originalFetch = window.fetchLiveMarketData;
        window.fetchLiveMarketData = async function() {
            const res = await originalFetch.apply(this, arguments);
            applyOverridesToStocks();
            setTimeout(() => {
                if (typeof window.enhanceFigureCards === "function") window.enhanceFigureCards();
                if (typeof window.renderMarketSymbolSparklines === "function") window.renderMarketSymbolSparklines();
                if (typeof window.resolveBseNewsTickers === "function") window.resolveBseNewsTickers();
            }, 150);
            return res;
        };
        window.fetchLiveMarketData._hasUpdatesPatch = true;
    }

    window.printUpdatesTrackRecord = function() {
        console.table(window.BSE_UPDATES_RECORD);
        return window.BSE_UPDATES_RECORD;
    };
})();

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
                if (box.firstElementChild !== titleEl) box.prepend(titleEl);
                if (box.lastElementChild !== valEl) box.append(valEl);
            }
        });

        const plEl = document.getElementById("dash-total-pl");
        if (plEl) {
            const raw = (plEl.textContent || "").trim();
            plEl.classList.remove("figure-value-positive", "figure-value-negative");
            plEl.classList.add(raw.startsWith("-") ? "figure-value-negative" : "figure-value-positive");
        }
    }

    window.enhanceFigureCards = enhanceFigureCards;
    setTimeout(enhanceFigureCards, 150);
})();

// --- AUTO-HIDE EXPIRED STANBIC IPO CARD ---
(function setupAutoHideIpoCard() {
    const IPO_CLOSE_TIMESTAMP = new Date("2026-11-27T17:00:00").getTime();

    function syncIpoBannerVisibility() {
        if (Date.now() < IPO_CLOSE_TIMESTAMP) return;
        const countdownEls = [
            document.getElementById("ipo-days"),
            document.getElementById("ipo-hours"),
            document.getElementById("ipo-mins"),
            document.getElementById("ipo-secs")
        ];

        countdownEls.forEach(el => {
            if (!el) return;
            const parentCard = el.closest(".ipo-banner, .ipo-timer-card, .glass-card");
            if (parentCard && parentCard.style.display !== "none") {
                parentCard.style.display = "none";
                parentCard.setAttribute("data-ipo-expired", "true");
            }
        });
    }

    syncIpoBannerVisibility();
    setTimeout(syncIpoBannerVisibility, 300);
})();

// --- INTERACTIVE MINI SPARKLINE LINK TO SIMULATED PRICE HISTORY ---
(function setupMarketSymbolSparklines() {
    const sparklineInstances = new Map();
    let detailChartInstance = null;
    let activeDetailContext = null;

    const TICKER_PROFILES = {
        "ANGLO":    { vol: 0.032, stepSize: 0.05,  trend: 0.04  },
        "AND":      { vol: 0.025, stepSize: 0.25,  trend: 0.02  },
        "ADBF":     { vol: 0.018, stepSize: 0.05,  trend: 0.015 },
        "BIHL":     { vol: 0.016, stepSize: 0.02,  trend: 0.025 },
        "ABSA":     { vol: 0.014, stepSize: 0.01,  trend: 0.02  },
        "FNBB":     { vol: 0.014, stepSize: 0.01,  trend: 0.03  },
        "ACCESS":   { vol: 0.015, stepSize: 0.01,  trend: -0.01 },
        "BBS":      { vol: 0.012, stepSize: 0.01,  trend: -0.015},
        "TURNSTAR": { vol: 0.011, stepSize: 0.01,  trend: 0.025 }
    };

    if (!document.getElementById("bse-symbol-sparkline-style")) {
        const style = document.createElement("style");
        style.id = "bse-symbol-sparkline-style";
        style.textContent = `
            .market-symbol-chart-wrap {
                width: 74px;
                height: 30px;
                flex-shrink: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                border-radius: 8px;
                padding: 2px;
                transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;
                background: rgba(255, 255, 255, 0.03);
                border: 1px solid transparent;
            }
            .market-symbol-chart-wrap:hover,
            .market-symbol-chart-wrap:active {
                transform: scale(1.06);
                background: var(--accent-glow);
                border-color: var(--accent-orange);
                box-shadow: 0 0 10px var(--accent-glow);
            }
            .market-symbol-chart-wrap canvas {
                width: 100% !important;
                height: 100% !important;
                pointer-events: none;
            }
            .bse-sim-history-overlay {
                position: fixed;
                inset: 0;
                background: rgba(0, 0, 0, 0.65);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                z-index: 6000;
            }
            .bse-sim-history-card {
                width: 100%;
                max-width: 480px;
                background: rgba(var(--card-rgb), 0.94);
                border: 1px solid var(--card-border);
                border-radius: 24px;
                padding: 18px;
                color: var(--text-main);
                box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
            }
            .bse-sim-stats-row {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
                margin: 12px 0;
            }
            .bse-sim-stat {
                background: var(--input-bg);
                border: 1px solid var(--card-border);
                border-radius: 12px;
                padding: 8px;
                text-align: center;
            }
            .bse-sim-stat span {
                display: block;
                font-size: 0.65rem;
                color: var(--text-muted);
                text-transform: uppercase;
            }
            .bse-sim-stat strong {
                display: block;
                font-size: 0.85rem;
                margin-top: 2px;
                color: var(--text-main);
            }
            .bse-sim-periods {
                display: flex;
                gap: 6px;
                justify-content: center;
                margin-bottom: 12px;
            }
            .bse-sim-periods button {
                padding: 6px 12px;
                font-size: 0.75rem;
                border-radius: 10px;
                width: auto;
            }
            .bse-sim-periods button.active {
                background: var(--accent-orange);
                color: #fff;
            }
            .bse-sim-periods button:not(.active) {
                background: var(--input-bg);
                color: var(--text-muted);
                border: 1px solid var(--card-border);
                box-shadow: none;
            }
        `;
        document.head.appendChild(style);
    }

    function hashSymbol(symbol) {
        let h = 2166136261;
        for (let i = 0; i < symbol.length; i++) {
            h ^= symbol.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return Math.abs(h);
    }

    function roundToStep(value, step) {
        const s = step > 0 ? step : 0.01;
        return Number((Math.round(value / s) * s).toFixed(4));
    }

    function simulatePriceHistory(symbol, currentPrice, period = "1M") {
        const cleanSym = String(symbol || "BSE").trim().toUpperCase();
        const anchorPrice = Number(currentPrice) > 0 ? Number(currentPrice) : 1.0;
        const profile = TICKER_PROFILES[cleanSym] || { vol: 0.016, stepSize: 0.01, trend: 0.01 };

        const periodConfig = {
            "1W": { points: 7,  daysStep: 1,  scaleVol: 0.45 },
            "1M": { points: 22, daysStep: 1,  scaleVol: 1.0  },
            "6M": { points: 26, daysStep: 7,  scaleVol: 1.85 },
            "1Y": { points: 24, daysStep: 15, scaleVol: 2.4  }
        };
        const cfg = periodConfig[period] || periodConfig["1M"];
        const seedBase = hashSymbol(`${cleanSym}:${period}`);

        const rawWalk = [anchorPrice];
        let level = anchorPrice;
        const totalMove = anchorPrice * profile.trend * cfg.scaleVol;
        const startTarget = Math.max(profile.stepSize, anchorPrice - totalMove);

        for (let i = cfg.points - 1; i >= 1; i--) {
            const s = (seedBase + i * 7919) % 10000;
            const u1 = ((s % 997) + 1) / 998;
            const u2 = (((s * 37) % 991) + 1) / 992;
            const gauss = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);

            const progress = (cfg.points - i) / cfg.points;
            const expectedPath = startTarget + (anchorPrice - startTarget) * progress;
            const meanRevert = (expectedPath - level) * 0.25;
            const shock = level * profile.vol * (cfg.scaleVol * 0.55) * gauss;

            level = Math.max(profile.stepSize, roundToStep(level + meanRevert + shock, profile.stepSize));
            rawWalk.unshift(level);
        }

        const firstVal = rawWalk[0];
        const driftCorrection = startTarget - firstVal;
        const n = rawWalk.length;
        const prices = rawWalk.map((val, idx) => {
            if (idx === n - 1) return Number(anchorPrice.toFixed(2));
            const weight = (n - 1 - idx) / (n - 1);
            const adjusted = Math.max(profile.stepSize, roundToStep(val + driftCorrection * weight, profile.stepSize));
            return Number(adjusted.toFixed(2));
        });

        const endDate = new Date();
        const labels = prices.map((_, idx) => {
            const offsetDays = (n - 1 - idx) * cfg.daysStep;
            const d = new Date(endDate.getTime() - offsetDays * 86400000);
            return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
        });

        return { labels, prices };
    }

    function ensureHistoryModal() {
        let overlay = document.getElementById("bse-sim-history-modal");
        if (overlay) return overlay;

        overlay = document.createElement("div");
        overlay.id = "bse-sim-history-modal";
        overlay.className = "bse-sim-history-overlay";
        overlay.style.display = "none";
        overlay.innerHTML = `
            <div class="bse-sim-history-card" onclick="event.stopPropagation()">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--card-border); padding-bottom:10px;">
                    <div>
                        <strong id="bse-sim-title" style="font-size:1.05rem; color:var(--accent-orange);">TICKER</strong>
                        <div id="bse-sim-subtitle" style="font-size:0.75rem; color:var(--text-muted);">Simulated BSE Price History</div>
                    </div>
                    <button type="button" id="bse-sim-close" style="width:auto; padding:6px 12px; border-radius:10px; font-size:0.8rem;">✕</button>
                </div>

                <div class="bse-sim-stats-row">
                    <div class="bse-sim-stat"><span>Period High</span><strong id="bse-sim-high">P0.00</strong></div>
                    <div class="bse-sim-stat"><span>Period Low</span><strong id="bse-sim-low">P0.00</strong></div>
                    <div class="bse-sim-stat"><span>Period Change</span><strong id="bse-sim-chg">+0.00%</strong></div>
                </div>

                <div class="bse-sim-periods" id="bse-sim-period-btns">
                    <button type="button" data-period="1W">1W</button>
                    <button type="button" data-period="1M" class="active">1M</button>
                    <button type="button" data-period="6M">6M</button>
                    <button type="button" data-period="1Y">1Y</button>
                </div>

                <div style="height:220px; position:relative;">
                    <canvas id="bse-sim-history-canvas"></canvas>
                </div>

                <div style="font-size:0.68rem; color:var(--text-muted); margin-top:10px; text-align:center;">
                    Simulated historical trajectory anchored to current BSE price (P)
                </div>
            </div>
        `;

        overlay.addEventListener("click", () => {
            overlay.style.display = "none";
        });

        overlay.querySelector("#bse-sim-close").addEventListener("click", () => {
            overlay.style.display = "none";
        });

        overlay.querySelectorAll("#bse-sim-period-btns button").forEach(btn => {
            btn.addEventListener("click", () => {
                if (!activeDetailContext) return;
                overlay.querySelectorAll("#bse-sim-period-btns button").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                renderDetailHistory(activeDetailContext.symbol, activeDetailContext.company, activeDetailContext.price, btn.dataset.period);
            });
        });

        document.body.appendChild(overlay);
        return overlay;
    }

    function renderDetailHistory(symbol, company, currentPrice, period = "1M") {
        if (typeof window.Chart === "undefined") return;
        const overlay = ensureHistoryModal();
        const { labels, prices } = simulatePriceHistory(symbol, currentPrice, period);

        const first = prices[0] || currentPrice || 1;
        const last = prices[prices.length - 1] || currentPrice || 1;
        const high = Math.max(...prices);
        const low = Math.min(...prices);
        const pctChange = first > 0 ? (((last - first) / first) * 100) : 0;
        const isPositive = pctChange >= 0;

        document.getElementById("bse-sim-title").textContent = `${symbol} • P${last.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        document.getElementById("bse-sim-subtitle").textContent = company || "Botswana Stock Exchange Equity";
        document.getElementById("bse-sim-high").textContent = `P${high.toFixed(2)}`;
        document.getElementById("bse-sim-low").textContent = `P${low.toFixed(2)}`;

        const chgEl = document.getElementById("bse-sim-chg");
        chgEl.textContent = `${isPositive ? "+" : ""}${pctChange.toFixed(2)}%`;
        chgEl.style.color = isPositive ? "var(--success-color)" : "var(--danger-color)";

        const canvas = document.getElementById("bse-sim-history-canvas");
        if (detailChartInstance) {
            detailChartInstance.destroy();
            detailChartInstance = null;
        }

        const lineColor = isPositive ? "#00e676" : "#ff5722";
        detailChartInstance = new window.Chart(canvas.getContext("2d"), {
            type: "line",
            data: {
                labels,
                datasets: [{
                    label: `${symbol} Price (P)`,
                    data: prices,
                    borderColor: lineColor,
                    backgroundColor: isPositive ? "rgba(0, 230, 118, 0.12)" : "rgba(255, 87, 34, 0.12)",
                    borderWidth: 2.2,
                    pointRadius: 2,
                    pointHoverRadius: 5,
                    tension: 0.3,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    datalabels: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `P${Number(ctx.parsed.y).toFixed(2)}`
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: "#94a3b8", maxTicksLimit: 6, font: { size: 10 } },
                        grid: { display: false }
                    },
                    y: {
                        ticks: {
                            color: "#94a3b8",
                            font: { size: 10 },
                            callback: (val) => `P${Number(val).toFixed(2)}`
                        },
                        grid: { color: "rgba(148, 163, 184, 0.12)" }
                    }
                }
            }
        });
    }

    function openSimulatedHistoryModal(symbol, company, currentPrice) {
        activeDetailContext = { symbol, company, price: currentPrice };
        const overlay = ensureHistoryModal();
        overlay.querySelectorAll("#bse-sim-period-btns button").forEach(b => {
            b.classList.toggle("active", b.dataset.period === "1M");
        });
        overlay.style.display = "flex";
        renderDetailHistory(symbol, company, currentPrice, "1M");
    }

    function renderSymbolSparklines() {
        const grid = document.getElementById("market-prices-grid");
        if (!grid || typeof window.Chart === "undefined") return;

        for (const [canvasId, chart] of sparklineInstances.entries()) {
            if (!document.getElementById(canvasId)) {
                chart.destroy();
                sparklineInstances.delete(canvasId);
            }
        }

        const rows = grid.querySelectorAll(".price-row");
        rows.forEach((row, index) => {
            const infoEl = row.querySelector(".price-info");
            const actionsEl = row.querySelector(".price-actions");
            if (!infoEl || !actionsEl) return;

            const textLines = (infoEl.innerText || "").split("\n").map(s => s.trim()).filter(Boolean);
            const firstLine = textLines[0] || "";
            const companyName = textLines[1] || "";
            const symbol = (firstLine.split("•")[0] || firstLine.split(" ")[0] || `TICKER${index}`).trim().toUpperCase();
            const priceMatch = firstLine.match(/P\s*([0-9,]+(?:\.[0-9]+)?)/i);
            const currentPrice = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, "")) : 0;

            let wrap = row.querySelector(".market-symbol-chart-wrap");
            if (!wrap) {
                wrap = document.createElement("div");
                wrap.className = "market-symbol-chart-wrap";
                wrap.title = `View ${symbol} simulated price history`;
                wrap.setAttribute("role", "button");
                wrap.setAttribute("tabindex", "0");
                const canvas = document.createElement("canvas");
                canvas.id = `bse-spark-${symbol}-${index}`;
                wrap.appendChild(canvas);
                row.insertBefore(wrap, actionsEl);
            }

            wrap.onclick = (e) => {
                e.stopPropagation();
                openSimulatedHistoryModal(symbol, companyName, currentPrice);
            };
            wrap.onkeydown = (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    openSimulatedHistoryModal(symbol, companyName, currentPrice);
                }
            };

            const canvas = wrap.querySelector("canvas");
            const { prices: series } = simulatePriceHistory(symbol, currentPrice, "1M");
            const isUp = series[series.length - 1] >= series[0];
            const strokeColor = isUp ? "#00e676" : "#ff5722";

            if (sparklineInstances.has(canvas.id)) {
                sparklineInstances.get(canvas.id).destroy();
                sparklineInstances.delete(canvas.id);
            }

            const chart = new window.Chart(canvas.getContext("2d"), {
                type: "line",
                data: {
                    labels: series.map((_, i) => i + 1),
                    datasets: [{
                        data: series,
                        borderColor: strokeColor,
                        borderWidth: 1.8,
                        pointRadius: 0,
                        tension: 0.35,
                        fill: false
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: { enabled: false },
                        datalabels: { display: false }
                    },
                    scales: {
                        x: { display: false },
                        y: {
                            display: false,
                            min: Math.min(...series) * 0.995,
                            max: Math.max(...series) * 1.005
                        }
                    }
                }
            });

            sparklineInstances.set(canvas.id, chart);
        });
    }

    window.renderMarketSymbolSparklines = renderSymbolSparklines;
    setTimeout(renderSymbolSparklines, 350);

    document.addEventListener("click", (e) => {
        if (e.target && e.target.closest("#nav-btn-markets, .nav-item")) {
            setTimeout(renderSymbolSparklines, 120);
        }
    });
})();

// --- NON-BLOCKING SMART TICKER RESOLVER FOR BSE X-NEWS ITEMS ---
(function setupSmartNewsTickerTags() {
    const NON_TICKER_TAGS = new Set([
        "", "BSE", "X-NEWS", "INTERIM", "FINANCIAL", "ANNOUNCEMENT",
        "NOTICE", "REPORT", "TRADING", "CAUTIONARY", "GENERAL",
        "NEWS", "PORTFOLIO", "MARKET", "UPDATE", "RESULTS"
    ]);

    const SECONDARY_BADGES = new Set(["PORTFOLIO", "DIVIDEND", "IPO", "SENS", "NEW"]);
    const WEAK_TICKERS = new Set(["AND", "ACCESS", "ANG"]);
    const NOISE = new Set(["PLC", "LTD", "PTY", "AGM", "SENS", "FY", "H1", "H2", "CEO", "CFO"]);

    const COMPANY_KEYWORD_TICKERS = [
        { pattern: /\b(SEROWE\s+CBM|PITSE\s+PILOT|LESEDI|MMEI|TLOU\s+ENERGY|TLOU)\b/i, ticker: "TLOU" },
        { pattern: /\b(ANGLO\s+AMERICAN|STEELMAKING\s+COAL|DE\s+BEERS)\b/i, ticker: "ANGLO" },
        { pattern: /\b(INVESTEC\s+PLC|INVESTEC\s+LIMITED|INVESTEC\s+BANK|INVESTEC)\b/i, ticker: "INVESTEC" },
        { pattern: /\b(FIRST\s+NATIONAL\s+BANK\s+OF\s+BOTSWANA|FNB\s+BOTSWANA|FNBB)\b/i, ticker: "FNBB" },
        { pattern: /\b(ACCESS\s+BANK\s+BOTSWANA\s+LIMITED|ACCESS\s+BANK\s+BOTSWANA|ACCESS\s+BANK|ACCESS)\b/i, ticker: "ACCESS" },
        { pattern: /\b(SEED\s+CO|SEEDCO)\b/i, ticker: "SEEDCO" },
        { pattern: /\b(TURNSTAR\s+HOLDINGS\s+LIMITED|TURNSTAR\s+HOLDINGS|TURNSTAR)\b/i, ticker: "TURNSTAR" },
        { pattern: /\b(LETSHEGO\s+AFRICA\s+HOLDINGS\s+LIMITED|LETSHEGO\s+HOLDINGS\s+LIMITED|LETSHEGO\s+HOLDINGS|LETSHEGO)\b/i, ticker: "LETSHEGO" },
        { pattern: /\b(BOTSWANA\s+TELECOMMUNICATIONS|BTCL)\b/i, ticker: "BTCL" },
        { pattern: /\b(ABSA\s+BANK\s+OF\s+BOTSWANA|ABSA|BARCLAYS)\b/i, ticker: "ABSA" },
        { pattern: /\b(STANDARD\s+CHARTERED\s+BANK\s+BOTSWANA\s+LIMITED|STANDARD\s+CHARTERED|STANCHART|SCBB)\b/i, ticker: "STANCHART" },
        { pattern: /\b(STANBIC\s+BANK\s+BOTSWANA|STANBIC)\b/i, ticker: "STANBIC" },
        { pattern: /\b(LUCARA\s+DIAMOND|LUCARA)\b/i, ticker: "LUC" },
        { pattern: /\b(SECHABA\s+BREWERY|SECHABA)\b/i, ticker: "SECHABA" },
        { pattern: /\b(SEFALANA\s+HOLDING|SEFALANA)\b/i, ticker: "SEFALANA" },
        { pattern: /\b(CHOBE\s+HOLDINGS\s+LIMITED|CHOBE\s+HOLDINGS|CHOBE)\b/i, ticker: "CHOBE" },
        { pattern: /\b(BOTSWANA\s+INSURANCE\s+HOLDINGS|BIHL)\b/i, ticker: "BIHL" },
        { pattern: /\b(PRIMETIME\s+PROPERTY\s+HOLDINGS\s+LIMITED|PRIMETIME\s+PROPERTY|PRIMETIME)\b/i, ticker: "PRIMETIME" },
        { pattern: /\b(RDCP|RDC\s+PROPERTIES)\b/i, ticker: "RDCP" },
        { pattern: /\b(ENGEN\s+BOTSWANA\s+LIMITED|ENGEN\s+BOTSWANA|ENGEN)\b/i, ticker: "ENGEN" },
        { pattern: /\b(CA\s+SALES|CASALES)\b/i, ticker: "CA SALES" },
        { pattern: /\b(MINERGY\s+LIMITED|MINERGY)\b/i, ticker: "MINERGY" },
        { pattern: /\b(SHUMBA\s+COAL|SHUMBA)\b/i, ticker: "SHUMBA" },
        { pattern: /\b(CRESTA\s+MARAKANELO|CRESTA)\b/i, ticker: "CRESTA" },
        { pattern: /\b(G4S\s+BOTSWANA|G4S)\b/i, ticker: "G4S" },
        { pattern: /\b(OLYMPIA\s+CAPITAL|OLYMPIA)\b/i, ticker: "OLYMPIA" },
        { pattern: /\b(NEW\s+AFRICAN\s+PROPERTIES|NAP)\b/i, ticker: "NAP" },
        { pattern: /\b(BBS\s+BANK\s+LIMITED|BBS\s+BANK|BBS)\b/i, ticker: "BBS" },
        { pattern: /\b(BOTSWANA\s+SAVINGS\s+BANK|BSB)\b/i, ticker: "BSB" },
        { pattern: /\b(BOTSWANA\s+DEVELOPMENT\s+CORPORATION\s+LIMITED|BOTSWANA\s+DEVELOPMENT\s+CORPORATION|BDC)\b/i, ticker: "BDC" }
    ];

    function cleanSym(raw) {
        if (!raw) return "";
        let s = String(raw).trim().toUpperCase();
        s = s.replace(/^BSE[:\s-]+/i, "").trim();
        if (s === "STANBIC") return "STANBIC";
        if (NON_TICKER_TAGS.has(s) || NOISE.has(s)) return "";
        if (typeof EXTRA_TICKER_ALIASES === "object" && EXTRA_TICKER_ALIASES[s]) {
            s = EXTRA_TICKER_ALIASES[s];
        }
        return (NON_TICKER_TAGS.has(s) || NOISE.has(s)) ? "" : s;
    }

    function hasEvidence(t, text) {
        const up = String(text || "").toUpperCase();
        if (!t || !up) return false;
        if (up.includes(`(${t})`)) return true;
        return COMPANY_KEYWORD_TICKERS.some(
            e => (cleanSym(e.ticker) || e.ticker) === t && e.pattern.test(up)
        );
    }

    function inferTickerFromText(text) {
        const content = String(text || "").trim();
        if (!content) return "";

        const parenMatches = content.match(/\(([A-Z]{2,12})\)/g);
        if (parenMatches) {
            for (const m of parenMatches) {
                const rawCode = m.slice(1, -1);
                if (NOISE.has(rawCode)) continue;
                const c = cleanSym(rawCode);
                if (c) return c;
            }
        }

        for (const e of COMPANY_KEYWORD_TICKERS) {
            if (e.pattern.test(content)) {
                const sym = cleanSym(e.ticker) || e.ticker;
                if (WEAK_TICKERS.has(sym) && !hasEvidence(sym, content)) continue;
                return sym;
            }
        }

        return "";
    }

    function patchRenderedNewsDom() {
        const container = document.getElementById("pinned-news-container");
        if (!container) return;

        const items = container.querySelectorAll(".news-item");
        items.forEach(itemEl => {
            const head = itemEl.querySelector("h1, h2, h3, h4, strong, .news-title");
            const textBlock = (head ? head.textContent : itemEl.textContent) || "";

            itemEl.querySelectorAll(".news-tag").forEach(tagEl => {
                const t = (tagEl.textContent || "").trim().toUpperCase();
                if (WEAK_TICKERS.has(t) && !hasEvidence(t, textBlock)) {
                    tagEl.textContent = "BSE";
                }
            });

            const resolved = inferTickerFromText(textBlock);
            if (!resolved) return;

            const tags = Array.from(itemEl.querySelectorAll(".news-tag")).filter(tagEl => {
                const currentTag = (tagEl.textContent || "").trim().toUpperCase();
                return !SECONDARY_BADGES.has(currentTag);
            });

            if (tags.length === 0) return;

            const primaryTag = tags[0];
            const primaryVal = (primaryTag.textContent || "").trim().toUpperCase();
            if (
                NON_TICKER_TAGS.has(primaryVal) ||
                (WEAK_TICKERS.has(primaryVal) && !hasEvidence(primaryVal, textBlock))
            ) {
                primaryTag.textContent = resolved;
            }
        });
    }

    window.resolveBseNewsTickers = patchRenderedNewsDom;

    setTimeout(patchRenderedNewsDom, 300);
    setTimeout(patchRenderedNewsDom, 1200);

    document.addEventListener("click", (e) => {
        if (e.target && e.target.closest("#nav-btn-home, .nav-item")) {
            setTimeout(patchRenderedNewsDom, 150);
        }
    });
})();

window.shareBseTrackerApp = async function() {
    const shareUrl = "https://phamotset21.github.io/bse-tracker_1/?v=4";
    const shareData = {
        title: "BSE Tracker — Botswana Stock Exchange",
        text: "Track live BSE stock prices, dividends, and X-News disclosures:",
        url: shareUrl
    };

    if (navigator.share) {
        try {
            await navigator.share(shareData);
            return;
        } catch (err) {
            if (err && err.name === "AbortError") return;
        }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareData.url);
        alert("App link copied to clipboard!");
    } else {
        prompt("Copy and share this link:", shareData.url);
    }
};
(function () {
    const SELL_BTN_CLASS = 'bse-sell-btn';
    let currentSellSymbol = '';
    let currentSellPrice = 0;
    let sellMode = 'shares';

    function safeNormalize(sym) {
        if (typeof window.normalizeTicker === 'function') {
            return window.normalizeTicker(sym);
        }
        return (sym || '').trim().toUpperCase().replace(/\s+/g, ' ');
    }

    function safeFormatMoney(val) {
        if (typeof window.formatCurrency === 'function') {
            return window.formatCurrency(val);
        }
        return 'P' + Number(val || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function getOwnedShares(sym) {
        const norm = safeNormalize(sym);
        const list = Array.isArray(window.holdings) ? window.holdings : [];
        return list
            .filter(h => safeNormalize(h.symbol) === norm && Number(h.qty) > 0)
            .reduce((sum, h) => sum + Number(h.qty), 0);
    }

    function ensureSellModal() {
        if (document.getElementById('bse-sell-modal')) return;

        const modal = document.createElement('div');
        modal.id = 'bse-sell-modal';
        modal.style.cssText = `
            display: none; position: fixed; inset: 0; z-index: 10000;
            background: rgba(0, 0, 0, 0.72); backdrop-filter: blur(6px);
            align-items: center; justify-content: center; padding: 16px;
        `;

        modal.innerHTML = `
            <div style="
                width: 100%; max-width: 420px; border-radius: 16px; padding: 18px;
                background: var(--bg-surface, #111827); color: var(--text-main, #f9fafb);
                border: 1px solid var(--card-border, rgba(255,255,255,0.12));
                box-shadow: 0 18px 40px rgba(0,0,0,0.55);
            ">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <div>
                        <div style="font-size:1.05rem; font-weight:700;">Sell <span id="bse-sell-symbol"></span></div>
                        <div style="font-size:0.8rem; color:var(--text-muted, #94a3b8);">
                            Market Price: <strong id="bse-sell-price"></strong> • Owned: <strong id="bse-sell-owned">0</strong> shares
                        </div>
                    </div>
                    <button id="bse-sell-close" type="button" style="
                        background:transparent; border:none; color:var(--text-muted, #94a3b8);
                        font-size:1.2rem; cursor:pointer; padding:4px 8px;
                    ">✕</button>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px;">
                    <button id="bse-sell-mode-shares" type="button" style="
                        padding:8px; border-radius:8px; border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:var(--input-bg, #1e293b); color:var(--text-main, #fff); font-weight:600; cursor:pointer;
                    ">By Shares</button>
                    <button id="bse-sell-mode-amount" type="button" style="
                        padding:8px; border-radius:8px; border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:transparent; color:var(--text-muted, #94a3b8); font-weight:600; cursor:pointer;
                    ">By Value (Pula)</button>
                </div>

                <label id="bse-sell-input-label" for="bse-sell-input" style="display:block; font-size:0.8rem; margin-bottom:6px; color:var(--text-muted, #94a3b8);">
                    Quantity to Sell (Shares)
                </label>
                <div style="display:flex; gap:8px; margin-bottom:12px;">
                    <input id="bse-sell-input" type="number" min="0" step="any" placeholder="e.g., 50" style="
                        flex:1; padding:10px 12px; border-radius:10px;
                        border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:var(--input-bg, #1e293b); color:var(--text-main, #fff); font-size:0.95rem;
                    "/>
                    <button id="bse-sell-max-btn" type="button" style="
                        padding:0 12px; border-radius:10px; border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:rgba(239,68,68,0.15); color:#f87171; font-weight:700; font-size:0.78rem; cursor:pointer;
                    ">MAX</button>
                </div>

                <div style="
                    padding:12px; border-radius:10px; margin-bottom:12px; font-size:0.82rem;
                    background:var(--input-bg, #1e293b); border:1px solid var(--card-border, rgba(255,255,255,0.1));
                ">
                    <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                        <span>Gross Proceeds:</span>
                        <strong id="bse-sell-gross">P0.00</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:4px; color:var(--text-muted, #94a3b8);">
                        <span>Est. Fees & Levies (1.375%):</span>
                        <span id="bse-sell-fees">-P0.00</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; border-top:1px solid rgba(255,255,255,0.08); padding-top:6px; margin-top:6px;">
                        <span>Est. Net Proceeds:</span>
                        <strong id="bse-sell-net" style="color:#4ade80;">P0.00</strong>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
                    <input id="bse-sell-name" type="text" placeholder="Client Name" style="
                        padding:9px 10px; border-radius:8px; border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:var(--input-bg, #1e293b); color:var(--text-main, #fff); font-size:0.82rem;
                    "/>
                    <input id="bse-sell-ref" type="text" placeholder="CSD / Client Ref" style="
                        padding:9px 10px; border-radius:8px; border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:var(--input-bg, #1e293b); color:var(--text-main, #fff); font-size:0.82rem;
                    "/>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:14px;">
                    <input id="bse-sell-phone" type="text" placeholder="Phone Number" style="
                        padding:9px 10px; border-radius:8px; border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:var(--input-bg, #1e293b); color:var(--text-main, #fff); font-size:0.82rem;
                    "/>
                    <select id="bse-sell-broker" style="
                        padding:9px 10px; border-radius:8px; border:1px solid var(--card-border, rgba(255,255,255,0.15));
                        background:var(--input-bg, #1e293b); color:var(--text-main, #fff); font-size:0.82rem;
                    ">
                        <option value="imara">Imara Capital</option>
                        <option value="motswedi">Motswedi Securities</option>
                    </select>
                </div>

                <div style="display:flex; gap:8px;">
                    <button id="bse-sell-record-btn" type="button" style="
                        flex:1; padding:10px; border-radius:10px; border:1px solid rgba(255,255,255,0.18);
                        background:rgba(255,255,255,0.08); color:var(--text-main, #fff); font-weight:600; font-size:0.82rem; cursor:pointer;
                    ">Update Holdings</button>
                    <button id="bse-sell-email-btn" type="button" style="
                        flex:1; padding:10px; border-radius:10px; border:none;
                        background:#ef4444; color:#fff; font-weight:700; font-size:0.82rem; cursor:pointer;
                    ">Generate Sell Order ↗</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('bse-sell-close').addEventListener('click', closeSellModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeSellModal();
        });

        document.getElementById('bse-sell-mode-shares').addEventListener('click', () => setSellMode('shares'));
        document.getElementById('bse-sell-mode-amount').addEventListener('click', () => setSellMode('amount'));
        document.getElementById('bse-sell-input').addEventListener('input', calculateSellEstimate);

        document.getElementById('bse-sell-max-btn').addEventListener('click', () => {
            const owned = getOwnedShares(currentSellSymbol);
            setSellMode('shares');
            document.getElementById('bse-sell-input').value = owned > 0 ? String(owned) : '';
            calculateSellEstimate();
        });

        document.getElementById('bse-sell-record-btn').addEventListener('click', () => {
            const shares = getComputedSellShares();
            if (!shares || shares <= 0) {
                return alert('Please enter a valid share quantity or Pula value to sell.');
            }
            applySellToHoldings(currentSellSymbol, shares);
            closeSellModal();
        });

        document.getElementById('bse-sell-email-btn').addEventListener('click', generateSellEmail);
    }

    function setSellMode(mode) {
        sellMode = mode;
        const label = document.getElementById('bse-sell-input-label');
        const input = document.getElementById('bse-sell-input');
        const btnShares = document.getElementById('bse-sell-mode-shares');
        const btnAmount = document.getElementById('bse-sell-mode-amount');

        if (mode === 'shares') {
            label.innerText = 'Quantity to Sell (Shares)';
            input.placeholder = 'e.g., 50';
            btnShares.style.background = 'var(--input-bg, #1e293b)';
            btnShares.style.color = 'var(--text-main, #fff)';
            btnAmount.style.background = 'transparent';
            btnAmount.style.color = 'var(--text-muted, #94a3b8)';
        } else {
            label.innerText = 'Target Sale Value (Pula)';
            input.placeholder = 'e.g., 2500';
            btnAmount.style.background = 'var(--input-bg, #1e293b)';
            btnAmount.style.color = 'var(--text-main, #fff)';
            btnShares.style.background = 'transparent';
            btnShares.style.color = 'var(--text-muted, #94a3b8)';
        }
        calculateSellEstimate();
    }

    function getComputedSellShares() {
        const raw = parseFloat(document.getElementById('bse-sell-input').value) || 0;
        if (raw <= 0 || currentSellPrice <= 0) return 0;
        if (sellMode === 'shares') return raw;
        return Math.floor(raw / currentSellPrice);
    }

    function calculateSellEstimate() {
        const shares = getComputedSellShares();
        const gross = shares * currentSellPrice;
        const fees = gross * 0.01375;
        const net = Math.max(0, gross - fees);

        document.getElementById('bse-sell-gross').innerText = safeFormatMoney(gross);
        document.getElementById('bse-sell-fees').innerText = '-' + safeFormatMoney(fees);
        document.getElementById('bse-sell-net').innerText = safeFormatMoney(net);
    }

    function applySellToHoldings(sym, sellQty) {
        const norm = safeNormalize(sym);
        if (!Array.isArray(window.holdings)) return;

        let remainingToSell = sellQty;
        for (let i = window.holdings.length - 1; i >= 0 && remainingToSell > 0; i--) {
            if (safeNormalize(window.holdings[i].symbol) === norm) {
                const currentQty = Number(window.holdings[i].qty) || 0;
                if (currentQty <= remainingToSell) {
                    remainingToSell -= currentQty;
                    window.holdings.splice(i, 1);
                } else {
                    window.holdings[i].qty = currentQty - remainingToSell;
                    remainingToSell = 0;
                }
            }
        }

        if (typeof window.saveAndRender === 'function') {
            window.saveAndRender();
        }
    }

    function generateSellEmail() {
        const shares = getComputedSellShares();
        const name = (document.getElementById('bse-sell-name').value || '').trim();
        const ref = (document.getElementById('bse-sell-ref').value || '').trim();
        const phone = (document.getElementById('bse-sell-phone').value || '').trim();
        const brokerKey = document.getElementById('bse-sell-broker').value;

        if (!shares || shares <= 0) {
            return alert('Please enter a valid share quantity or Pula value to sell.');
        }
        if (!name || !ref || !phone) {
            return alert('Please fill in your name, CSD/Client Reference, and phone number.');
        }

        localStorage.setItem('trade_name', name);
        localStorage.setItem('trade_ref', ref);
        localStorage.setItem('trade_phone', phone);

        const brokerEmail = brokerKey === 'imara' ? 'icssales@imara.com' : 'motswedi@motswedi.co.bw';
        const gross = shares * currentSellPrice;
        const net = Math.max(0, gross * (1 - 0.01375));
        const subject = `Request to Sell Shares – ${name} (${ref})`;

        const body =
            `Good day Dealing Desk,\n\n` +
            `Please Sell ${shares} ${currentSellSymbol} shares at best available market price.\n\n` +
            `Quantity: ${shares} shares\n` +
            `Indicative Price: P${Number(currentSellPrice).toFixed(2)}\n` +
            `Estimated Gross Value: P${gross.toFixed(2)}\n` +
            `Estimated Net Proceeds: P${net.toFixed(2)}\n\n` +
            `Client Name: ${name}\n` +
            `CSD / Client Ref: ${ref}\n` +
            `Contact: ${phone}\n\n` +
            `Signature:\n[Insert Signature]`;

        window.location.href = `mailto:${brokerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        closeSellModal();
    }

    window.openSellModal = function (symbol, price) {
        ensureSellModal();
        currentSellSymbol = safeNormalize(symbol);
        currentSellPrice = Number(price) || 0;
        const owned = getOwnedShares(currentSellSymbol);

        document.getElementById('bse-sell-symbol').innerText = currentSellSymbol;
        document.getElementById('bse-sell-price').innerText = safeFormatMoney(currentSellPrice);
        document.getElementById('bse-sell-owned').innerText = String(owned);
        document.getElementById('bse-sell-input').value = owned > 0 ? String(owned) : '';

        document.getElementById('bse-sell-name').value = localStorage.getItem('trade_name') || '';
        document.getElementById('bse-sell-ref').value = localStorage.getItem('trade_ref') || '';
        document.getElementById('bse-sell-phone').value = localStorage.getItem('trade_phone') || '';

        setSellMode('shares');
        calculateSellEstimate();
        document.getElementById('bse-sell-modal').style.display = 'flex';
    };

    window.closeSellModal = function () {
        const modal = document.getElementById('bse-sell-modal');
        if (modal) modal.style.display = 'none';
    };

    function injectSellButtons() {
        const grid = document.getElementById('market-prices-grid');
        if (!grid) return;

        grid.querySelectorAll('.price-row').forEach((row) => {
            const actions = row.querySelector('.price-actions');
            if (!actions || actions.querySelector(`.${SELL_BTN_CLASS}`)) return;

            const symbol = safeNormalize(row.getAttribute('data-symbol'));
            const buyBtn = actions.querySelector('button[onclick*="openTradeModal"]');
            let price = 0;

            if (buyBtn) {
                const match = (buyBtn.getAttribute('onclick') || '').match(/openTradeModal\([^,]+,\s*([0-9.]+)\)/);
                if (match) price = parseFloat(match[1]);
            }
            if (!price && typeof window.getStockMeta === 'function') {
                price = Number(window.getStockMeta(symbol).price) || 0;
            }

            const sellBtn = document.createElement('button');
            sellBtn.type = 'button';
            sellBtn.className = `action-btn-sm ${SELL_BTN_CLASS}`;
            sellBtn.innerText = 'Sell';
            sellBtn.style.cssText =
                'background: rgba(239, 68, 68, 0.16); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.45); padding: 6px 10px; border-radius: 8px; font-weight: 600; cursor: pointer;';
            sellBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.openSellModal(symbol, price);
            });

            if (buyBtn) {
                actions.insertBefore(sellBtn, buyBtn);
            } else {
                actions.appendChild(sellBtn);
            }
        });
    }

    function hookMarketGridRenderers() {
        if (typeof window.initMarketPricesGrid === 'function' && !window.initMarketPricesGrid._sellPatched) {
            const origInit = window.initMarketPricesGrid;
            window.initMarketPricesGrid = function (...args) {
                const res = origInit.apply(this, args);
                injectSellButtons();
                return res;
            };
            window.initMarketPricesGrid._sellPatched = true;
        }

        if (typeof window.saveAndRender === 'function' && !window.saveAndRender._sellPatched) {
            const origSave = window.saveAndRender;
            window.saveAndRender = function (...args) {
                const res = origSave.apply(this, args);
                injectSellButtons();
                return res;
            };
            window.saveAndRender._sellPatched = true;
        }
    }

    function startSellButtonObserver() {
        hookMarketGridRenderers();
        injectSellButtons();

        const grid = document.getElementById('market-prices-grid');
        if (grid && !grid._sellObserverAttached) {
            const observer = new MutationObserver(() => injectSellButtons());
            observer.observe(grid, { childList: true, subtree: true });
            grid._sellObserverAttached = true;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startSellButtonObserver);
    } else {
        startSellButtonObserver();
    }
})();
