// --- BSE TRACKER UPDATES & CHANGE TRACK RECORD ---
window.BSE_UPDATES_RECORD = [
    {
        version: "v1.0.4",
        date: "2026-11-30",
        summary: "Refined smart ticker resolution across all X-News & holdings items",
        details: "Replaces generic BSE and category tags (such as INTERIM, FINANCIAL, NOTICE, CAUTIONARY) with resolved company/project tickers across titles, summaries, URLs, and backing disclosure records."
    },
    {
        version: "v1.0.3",
        date: "2026-11-30",
        summary: "Figure cards, auto-hide expired IPO banner & interactive market sparklines",
        details: "Added figure-card styling for dashboard and countdown units, auto-hid the Stanbic IPO banner after 2026-11-27T17:00:00, and added clickable sparkline charts beside market symbols linked to simulated price history."
    },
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
};

(function applyUpdatesPatch() {
    if (typeof normalizeTicker === "function" && typeof TICKER_ALIASES === "object") {
        Object.assign(TICKER_ALIASES, EXTRA_TICKER_ALIASES);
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
        window.fetchLiveMarketData = async function(manual = false) {
            const res = await originalFetch.apply(this, arguments);
            applyOverridesToStocks();
            if (typeof saveAndRender === "function") {
                saveAndRender();
            }
            if (typeof window.renderMarketSymbolSparklines === "function") {
                setTimeout(window.renderMarketSymbolSparklines, 60);
            }
            if (typeof window.resolveBseNewsTickers === "function") {
                setTimeout(window.resolveBseNewsTickers, 80);
            }
            return res;
        };
        window.fetchLiveMarketData._hasUpdatesPatch = true;
    }

    window.printUpdatesTrackRecord = function() {
        console.table(window.BSE_UPDATES_RECORD);
        return window.BSE_UPDATES_RECORD;
    };

    if (typeof saveAndRender === "function") {
        saveAndRender();
    }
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

// --- INTERACTIVE MINI SPARKLINE LINK TO SIMULATED PRICE HISTORY ---
(function setupMarketSymbolSparklines() {
    const sparklineInstances = new Map();
    let detailChartInstance = null;
    let activeDetailContext = null;

    const TICKER_PROFILES = {
        "ANG":      { vol: 0.032, stepSize: 0.05,  trend: 0.04  },
        "AND":      { vol: 0.025, stepSize: 0.25,  trend: 0.02  },
        "ADBF":     { vol: 0.018, stepSize: 0.05,  trend: 0.015 },
        "BIHL":     { vol: 0.016, stepSize: 0.02,  trend: 0.025 },
        "BARC":     { vol: 0.014, stepSize: 0.01,  trend: 0.02  },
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

        const endDate = new Date("2026-11-30T17:00:00");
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

    renderSymbolSparklines();
    setTimeout(renderSymbolSparklines, 250);

    document.addEventListener("click", (e) => {
        if (e.target && e.target.closest("#nav-btn-markets, .nav-item")) {
            setTimeout(renderSymbolSparklines, 60);
        }
    });

    const searchInput = document.getElementById("market-search-input");
    if (searchInput && !searchInput._hasSparklineListener) {
        searchInput.addEventListener("input", () => {
            setTimeout(renderSymbolSparklines, 30);
        });
        searchInput._hasSparklineListener = true;
    }

    const grid = document.getElementById("market-prices-grid");
    if (grid && typeof MutationObserver !== "undefined" && !grid._hasSparklineObserver) {
        const observer = new MutationObserver(() => {
            renderSymbolSparklines();
        });
        observer.observe(grid, { childList: true, subtree: true });
        grid._hasSparklineObserver = true;
    }
})();

// --- REFINED SMART TICKER RESOLVER FOR ALL BSE X-NEWS ITEMS ---
(function setupSmartNewsTickerTags() {
    const NON_TICKER_TAGS = new Set([
        "", "BSE", "X-NEWS", "INTERIM", "FINANCIAL", "ANNOUNCEMENT",
        "NOTICE", "REPORT", "TRADING", "CAUTIONARY", "GENERAL",
        "NEWS", "PORTFOLIO", "MARKET", "UPDATE", "RESULTS"
    ]);

    const COMPANY_KEYWORD_TICKERS = [
        { pattern: /\b(SEROWE\s+CBM|PITSE\s+PILOT|LESEDI|MMEI|TLOU\s+ENERGY|TLOU)\b/i, ticker: "TLOU" },
        { pattern: /\b(ANGLO\s+AMERICAN|STEELMAKING\s+COAL|DE\s+BEERS|AAL)\b/i, ticker: "ANG" },
        { pattern: /\b(INVESTEC\s+PLC|INVESTEC\s+LIMITED|INVESTEC)\b/i, ticker: "INVESTEC" },
        { pattern: /\b(FIRST\s+NATIONAL\s+BANK\s+OF\s+BOTSWANA|FNB\s+BOTSWANA|FNBB)\b/i, ticker: "FNBB" },
        { pattern: /\b(ACCESS\s+BANK\s+BOTSWANA|ACCESS\s+BANK|ACCESS)\b/i, ticker: "ACCESS" },
        { pattern: /\b(SEED\s+CO|SEEDCO)\b/i, ticker: "SEEDCO" },
        { pattern: /\b(TURNSTAR\s+HOLDINGS|TURNSTAR)\b/i, ticker: "TURNSTAR" },
        { pattern: /\b(LETSHEGO\s+HOLDINGS|LETSHEGO)\b/i, ticker: "LETSHEGO" },
        { pattern: /\b(BOTSWANA\s+TELECOMMUNICATIONS|BTCL)\b/i, ticker: "BTCL" },
        { pattern: /\b(ABSA\s+BANK\s+OF\s+BOTSWANA|ABSA|BARCLAYS)\b/i, ticker: "BARC" },
        { pattern: /\b(STANDARD\s+CHARTERED|STANCHART)\b/i, ticker: "STANCHART" },
        { pattern: /\b(STANBIC\s+BANK\s+BOTSWANA|STANBIC)\b/i, ticker: "STANBIC" },
        { pattern: /\b(LUCARA\s+DIAMOND|LUCARA)\b/i, ticker: "LUC" },
        { pattern: /\b(SECHABA\s+BREWERY|SECHABA)\b/i, ticker: "SECHABA" },
        { pattern: /\b(SEFALANA\s+HOLDING|SEFALANA)\b/i, ticker: "SEFALANA" },
        { pattern: /\b(CHOBE\s+HOLDINGS|CHOBE)\b/i, ticker: "CHOBE" },
        { pattern: /\b(BOTSWANA\s+INSURANCE\s+HOLDINGS|BIHL)\b/i, ticker: "BIHL" },
        { pattern: /\b(PRIME\s+TIME|PRIMETIME)\b/i, ticker: "PRIMETIME" },
        { pattern: /\b(RDCP|RDC\s+PROPERTIES)\b/i, ticker: "RDCP" },
        { pattern: /\b(ENGEN\s+BOTSWANA|ENGEN)\b/i, ticker: "ENGEN" },
        { pattern: /\b(CA\s+SALES|CASALES)\b/i, ticker: "CASALES" },
        { pattern: /\b(MINERGY)\b/i, ticker: "MINERGY" },
        { pattern: /\b(SHUMBA\s+COAL|SHUMBA)\b/i, ticker: "SHUMBA" },
        { pattern: /\b(CRESTA\s+MARAKANELO|CRESTA)\b/i, ticker: "CRESTA" },
        { pattern: /\b(G4S\s+BOTSWANA|G4S)\b/i, ticker: "G4S" },
        { pattern: /\b(OLYMPIA\s+CAPITAL|OLYMPIA)\b/i, ticker: "OLYMPIA" },
        { pattern: /\b(NEW\s+AFRICAN\s+PROPERTIES|NAP)\b/i, ticker: "NAP" }
    ];

    function cleanSym(raw) {
        if (!raw) return "";
        let s = String(raw).trim().toUpperCase();
        s = s.replace(/^BSE[:\s-]+/i, "").trim();
        if (NON_TICKER_TAGS.has(s)) return "";
        if (typeof EXTRA_TICKER_ALIASES === "object" && EXTRA_TICKER_ALIASES[s]) {
            s = EXTRA_TICKER_ALIASES[s];
        }
        if (typeof normalizeTicker === "function") {
            s = normalizeTicker(s);
        }
        return NON_TICKER_TAGS.has(s) ? "" : s;
    }

    function inferTickerFromText(text) {
        const content = String(text || "").trim();
        if (!content) return "";

        const parenMatches = content.match(/\(([A-Z]{2,12})\)/g);
        if (parenMatches) {
            for (const m of parenMatches) {
                const candidate = cleanSym(m.slice(1, -1));
                if (candidate) return candidate;
            }
        }

        for (const entry of COMPANY_KEYWORD_TICKERS) {
            if (entry.pattern.test(content)) {
                return cleanSym(entry.ticker) || entry.ticker;
            }
        }

        if (typeof STOCKS !== "undefined" && Array.isArray(STOCKS)) {
            for (const st of STOCKS) {
                const sym = cleanSym(st && st.symbol);
                if (!sym || sym.length < 2 || NON_TICKER_TAGS.has(sym)) continue;
                const wordRegex = new RegExp(`\\b${sym.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
                if (wordRegex.test(content)) {
                    return sym;
                }
            }
        }

        return "";
    }

    function getAllNewsArrays() {
        const arrays = [];
        const seen = new Set();

        const directCandidates = [
            window.newsItems,
            window.marketNews,
            window.xnewsData,
            window.disclosures,
            typeof NEWS_ITEMS !== "undefined" ? NEWS_ITEMS : null
        ];

        directCandidates.forEach(arr => {
            if (Array.isArray(arr) && !seen.has(arr)) {
                seen.add(arr);
                arrays.push(arr);
            }
        });

        Object.keys(window).forEach(key => {
            try {
                const val = window[key];
                if (Array.isArray(val) && !seen.has(val) && val.length > 0) {
                    const sample = val[0];
                    if (sample && typeof sample === "object" && ("title" in sample || "headline" in sample || "summary" in sample || "disclosure" in sample)) {
                        seen.add(val);
                        arrays.push(val);
                    }
                }
            } catch (_) {}
        });

        return arrays;
    }

    function buildLookupByTitle() {
        const map = new Map();
        getAllNewsArrays().forEach(arr => {
            arr.forEach(item => {
                if (!item || typeof item !== "object") return;
                const existing = cleanSym(item.ticker || item.symbol || item.code || item.bse_code);
                const fullBlob = [
                    item.ticker, item.symbol, item.code, item.company, item.issuer,
                    item.title, item.headline, item.summary, item.description,
                    item.details, item.url, item.link, item.pdf_url, item.category, item.tag
                ].filter(Boolean).join(" ");

                const resolved = existing || inferTickerFromText(fullBlob);
                if (resolved) {
                    item.ticker = resolved;
                    if (!item.symbol) item.symbol = resolved;
                    const titleKey = String(item.title || item.headline || "").trim().toLowerCase();
                    if (titleKey) map.set(titleKey, resolved);
                }
            });
        });
        return map;
    }

    function patchRenderedNewsDom() {
        const titleLookup = buildLookupByTitle();
        const container = document.getElementById("pinned-news-container");
        if (!container) return;

        const items = container.querySelectorAll(".news-item");
        items.forEach(itemEl => {
            const links = Array.from(itemEl.querySelectorAll("a[href]")).map(a => a.href).join(" ");
            const textBlock = `${itemEl.innerText || ""} ${links}`;

            let resolved = inferTickerFromText(textBlock);
            if (!resolved) {
                const firstHeading = itemEl.querySelector("h1, h2, h3, h4, strong, .news-title");
                const hText = (firstHeading ? firstHeading.textContent : "").trim().toLowerCase();
                if (hText && titleLookup.has(hText)) {
                    resolved = titleLookup.get(hText);
                }
            }

            if (!resolved) return;

            const tags = itemEl.querySelectorAll(".news-tag");
            tags.forEach(tagEl => {
                const currentTag = (tagEl.textContent || "").trim().toUpperCase();
                if (NON_TICKER_TAGS.has(currentTag)) {
                    tagEl.textContent = resolved;
                }
            });
        });
    }

    window.resolveBseNewsTickers = patchRenderedNewsDom;

    if (typeof window.fetchLiveMarketData === "function" && !window.fetchLiveMarketData._hasNewsTickerPatch) {
        const origFetch = window.fetchLiveMarketData;
        window.fetchLiveMarketData = async function() {
            const res = await origFetch.apply(this, arguments);
            patchRenderedNewsDom();
            setTimeout(patchRenderedNewsDom, 80);
            return res;
        };
        window.fetchLiveMarketData._hasNewsTickerPatch = true;
    }

    patchRenderedNewsDom();
    setTimeout(patchRenderedNewsDom, 250);

    const newsContainer = document.getElementById("pinned-news-container");
    if (newsContainer && typeof MutationObserver !== "undefined" && !newsContainer._hasNewsTickerObserver) {
        const observer = new MutationObserver(() => {
            patchRenderedNewsDom();
        });
        observer.observe(newsContainer, { childList: true, subtree: true, characterData: true });
        newsContainer._hasNewsTickerObserver = true;
    }
})();
// --- STRICT SMART TICKER RESOLVER FOR BSE X-NEWS ITEMS ---
(function setupSmartNewsTickerTags() {
    const NON_TICKER_TAGS = new Set([
        "", "BSE", "X-NEWS", "INTERIM", "FINANCIAL", "ANNOUNCEMENT",
        "NOTICE", "REPORT", "TRADING", "CAUTIONARY", "GENERAL",
        "NEWS", "PORTFOLIO", "MARKET", "UPDATE", "RESULTS"
    ]);

    const AMBIGUOUS = new Set(["AND", "ACCESS", "ANG"]);
    const NOISE = new Set(["PLC", "LTD", "PTY", "AGM", "SENS", "FY", "H1", "H2", "CEO", "CFO"]);

    const COMPANY_KEYWORD_TICKERS = [
        { pattern: /\b(SEROWE\s+CBM|PITSE\s+PILOT|LESEDI|MMEI|TLOU\s+ENERGY|TLOU)\b/i, ticker: "TLOU" },
        { pattern: /\b(ANGLO\s+AMERICAN|STEELMAKING\s+COAL|DE\s+BEERS)\b/i, ticker: "ANG" },
        { pattern: /\b(INVESTEC\s+PLC|INVESTEC\s+LIMITED|INVESTEC\s+BANK|INVESTEC)\b/i, ticker: "INVESTEC" },
        { pattern: /\b(FIRST\s+NATIONAL\s+BANK\s+OF\s+BOTSWANA|FNB\s+BOTSWANA|FNBB)\b/i, ticker: "FNBB" },
        { pattern: /\b(ACCESS\s+BANK(\s+BOTSWANA)?)\b/i, ticker: "ACCESS" },
        { pattern: /\b(SEED\s+CO|SEEDCO)\b/i, ticker: "SEEDCO" },
        { pattern: /\b(TURNSTAR\s+HOLDINGS|TURNSTAR)\b/i, ticker: "TURNSTAR" },
        { pattern: /\b(LETSHEGO\s+HOLDINGS|LETSHEGO)\b/i, ticker: "LETSHEGO" },
        { pattern: /\b(BOTSWANA\s+TELECOMMUNICATIONS|BTCL)\b/i, ticker: "BTCL" },
        { pattern: /\b(ABSA\s+BANK\s+OF\s+BOTSWANA|ABSA|BARCLAYS)\b/i, ticker: "BARC" },
        { pattern: /\b(STANDARD\s+CHARTERED|STANCHART)\b/i, ticker: "STANCHART" },
        { pattern: /\b(STANBIC\s+BANK\s+BOTSWANA|STANBIC)\b/i, ticker: "STANBIC" },
        { pattern: /\b(LUCARA\s+DIAMOND|LUCARA)\b/i, ticker: "LUC" },
        { pattern: /\b(SECHABA\s+BREWERY|SECHABA)\b/i, ticker: "SECHABA" },
        { pattern: /\b(SEFALANA\s+HOLDING|SEFALANA)\b/i, ticker: "SEFALANA" },
        { pattern: /\b(CHOBE\s+HOLDINGS|CHOBE)\b/i, ticker: "CHOBE" },
        { pattern: /\b(BOTSWANA\s+INSURANCE\s+HOLDINGS|BIHL)\b/i, ticker: "BIHL" },
        { pattern: /\b(PRIME\s+TIME|PRIMETIME)\b/i, ticker: "PRIMETIME" },
        { pattern: /\b(RDCP|RDC\s+PROPERTIES)\b/i, ticker: "RDCP" },
        { pattern: /\b(ENGEN\s+BOTSWANA|ENGEN)\b/i, ticker: "ENGEN" },
        { pattern: /\b(CA\s+SALES|CASALES)\b/i, ticker: "CASALES" },
        { pattern: /\b(MINERGY)\b/i, ticker: "MINERGY" },
        { pattern: /\b(SHUMBA\s+COAL|SHUMBA)\b/i, ticker: "SHUMBA" },
        { pattern: /\b(CRESTA\s+MARAKANELO|CRESTA)\b/i, ticker: "CRESTA" },
        { pattern: /\b(G4S\s+BOTSWANA|G4S)\b/i, ticker: "G4S" },
        { pattern: /\b(OLYMPIA\s+CAPITAL|OLYMPIA)\b/i, ticker: "OLYMPIA" },
        { pattern: /\b(NEW\s+AFRICAN\s+PROPERTIES|NAP)\b/i, ticker: "NAP" }
    ];

    function cleanSym(raw) {
        if (!raw) return "";
        let s = String(raw).trim().toUpperCase();
        s = s.replace(/^BSE[:\s-]+/i, "").trim();
        if (NON_TICKER_TAGS.has(s) || NOISE.has(s)) return "";
        if (typeof EXTRA_TICKER_ALIASES === "object" && EXTRA_TICKER_ALIASES[s]) {
            s = EXTRA_TICKER_ALIASES[s];
        }
        if (typeof normalizeTicker === "function") {
            s = normalizeTicker(s);
        }
        return (NON_TICKER_TAGS.has(s) || NOISE.has(s)) ? "" : s;
    }

    function knownTickers() {
        const set = new Set(COMPANY_KEYWORD_TICKERS.map(e => cleanSym(e.ticker) || e.ticker));
        if (typeof STOCKS !== "undefined" && Array.isArray(STOCKS)) {
            STOCKS.forEach(s => {
                const c = cleanSym(s && s.symbol);
                if (c) set.add(c);
            });
        }
        return set;
    }

    function inferTickerFromText(text) {
        const content = String(text || "").trim();
        if (!content) return "";
        const known = knownTickers();

        // 1) Explicit (TICKER) must match a known ticker and not be noise
        for (const m of content.matchAll(/\(([A-Z]{2,12})\)/g)) {
            if (NOISE.has(m[1])) continue;
            const c = cleanSym(m[1]);
            if (c && known.has(c)) return c;
        }

        // 2) Multi-word / explicit company & project patterns
        for (const e of COMPANY_KEYWORD_TICKERS) {
            if (e.pattern.test(content)) return cleanSym(e.ticker) || e.ticker;
        }

        // 3) Case-sensitive bare symbols, skipping ambiguous tickers like AND, ACCESS, ANG
        for (const sym of known) {
            if (sym.length < 3 || AMBIGUOUS.has(sym)) continue;
            if (new RegExp(`\\b${sym.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(content)) {
                return sym;
            }
        }

        return "";
    }

    function getAllNewsArrays() {
        const arrays = [];
        const seen = new Set();

        const directCandidates = [
            window.newsItems,
            window.marketNews,
            window.xnewsData,
            window.disclosures,
            typeof NEWS_ITEMS !== "undefined" ? NEWS_ITEMS : null
        ];

        directCandidates.forEach(arr => {
            if (Array.isArray(arr) && !seen.has(arr)) {
                seen.add(arr);
                arrays.push(arr);
            }
        });

        Object.keys(window).forEach(key => {
            try {
                const val = window[key];
                if (Array.isArray(val) && !seen.has(val) && val.length > 0) {
                    const sample = val[0];
                    if (sample && typeof sample === "object" && ("title" in sample || "headline" in sample || "summary" in sample || "disclosure" in sample)) {
                        seen.add(val);
                        arrays.push(val);
                    }
                }
            } catch (_) {}
        });

        return arrays;
    }

    function buildLookupByTitle() {
        const map = new Map();
        getAllNewsArrays().forEach(arr => {
            arr.forEach(item => {
                if (!item || typeof item !== "object") return;
                const existing = cleanSym(item.ticker || item.symbol || item.code || item.bse_code);
                const fullBlob = [
                    item.company, item.issuer, item.title, item.headline, item.summary
                ].filter(Boolean).join(" ");

                const resolved = existing || inferTickerFromText(fullBlob);
                if (resolved) {
                    const titleKey = String(item.title || item.headline || "").trim().toLowerCase();
                    if (titleKey) map.set(titleKey, resolved);
                }
            });
        });
        return map;
    }

    function patchRenderedNewsDom() {
        const titleLookup = buildLookupByTitle();
        const container = document.getElementById("pinned-news-container");
        if (!container) return;

        const items = container.querySelectorAll(".news-item");
        items.forEach(itemEl => {
            const head = itemEl.querySelector("h1, h2, h3, h4, strong, .news-title");
            const textBlock = head ? head.textContent : "";

            let resolved = inferTickerFromText(textBlock);
            if (!resolved) {
                const hText = String(textBlock || "").trim().toLowerCase();
                if (hText && titleLookup.has(hText)) {
                    resolved = titleLookup.get(hText);
                }
            }

            if (!resolved) return;

            const tags = itemEl.querySelectorAll(".news-tag");
            tags.forEach(tagEl => {
                const currentTag = (tagEl.textContent || "").trim().toUpperCase();
                if (NON_TICKER_TAGS.has(currentTag) || AMBIGUOUS.has(currentTag)) {
                    tagEl.textContent = resolved;
                }
            });
        });
    }

    window.resolveBseNewsTickers = patchRenderedNewsDom;

    if (typeof window.fetchLiveMarketData === "function" && !window.fetchLiveMarketData._hasNewsTickerPatch) {
        const origFetch = window.fetchLiveMarketData;
        window.fetchLiveMarketData = async function() {
            const res = await origFetch.apply(this, arguments);
            patchRenderedNewsDom();
            setTimeout(patchRenderedNewsDom, 80);
            return res;
        };
        window.fetchLiveMarketData._hasNewsTickerPatch = true;
    }

    patchRenderedNewsDom();
    setTimeout(patchRenderedNewsDom, 250);

    const newsContainer = document.getElementById("pinned-news-container");
    if (newsContainer && typeof MutationObserver !== "undefined" && !newsContainer._hasNewsTickerObserver) {
        const observer = new MutationObserver(() => {
            patchRenderedNewsDom();
        });
        observer.observe(newsContainer, { childList: true, subtree: true, characterData: true });
        newsContainer._hasNewsTickerObserver = true;
    }
})();

