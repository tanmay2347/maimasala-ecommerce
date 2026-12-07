(function initMaiMasalaAdminOrderBell() {
    const ADMIN_FEED_KEY = "maimasalaAllCustomerOrders";
    const SEEN_IDS_KEY = "maimasalaAdminSeenOrderIds";
    const CHANNEL_NAME = "maimasala_orders_sync";
    const API_BASE_URL = window.MAIMASALA_API_BASE || "https://maimasala-ecommerce.onrender.com/api";

    function safeParseArray(raw) {
        if (!raw) return [];
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function collectAllAdminOrders() {
        const map = new Map();

        function upsert(ord, idx) {
            if (!ord || typeof ord !== "object") return;
            const id = String(ord.id || ("ORD-" + idx));
            const existing = map.get(id) || {};
            map.set(id, { ...existing, ...ord, id });
        }

        safeParseArray(localStorage.getItem(ADMIN_FEED_KEY)).forEach((o, i) => upsert(o, i));
        safeParseArray(localStorage.getItem("orders")).forEach((o, i) => upsert(o, i));
        safeParseArray(localStorage.getItem("completedOrders")).forEach((o, i) => upsert(o, i));

        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k) continue;
            if (k.startsWith("orders__") || k.startsWith("completedOrders__")) {
                safeParseArray(localStorage.getItem(k)).forEach((o, idx) => upsert(o, idx));
            }
        }

        return Array.from(map.values());
    }

    function getSeenOrderIdSet() {
        return new Set(safeParseArray(localStorage.getItem(SEEN_IDS_KEY)).map(String));
    }

    function markAllCurrentOrdersAsSeen() {
        const allOrders = collectAllAdminOrders();
        const allIds = allOrders.map(o => String(o.id));
        localStorage.setItem(SEEN_IDS_KEY, JSON.stringify(allIds));
        updateAdminBellBadgeUI(0);
    }

    function getUnreadNewOrderCount() {
        const allOrders = collectAllAdminOrders();
        if (allOrders.length === 0) return 0;

        if (localStorage.getItem(SEEN_IDS_KEY) === null) {
            const initIds = allOrders.map(o => String(o.id));
            localStorage.setItem(SEEN_IDS_KEY, JSON.stringify(initIds));
            return 0;
        }

        const seenSet = getSeenOrderIdSet();
        return allOrders.filter(o => !seenSet.has(String(o.id))).length;
    }

    function injectAdminBellStyles() {
        if (document.getElementById("mm-admin-bell-styles")) return;
        const style = document.createElement("style");
        style.id = "mm-admin-bell-styles";
        style.textContent = `
            .mm-admin-bell-btn {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 38px;
                height: 38px;
                border-radius: 50%;
                background: #f8fafc;
                border: 1.5px solid #e2e8f0;
                color: #0f172a;
                font-size: 1.05rem;
                text-decoration: none;
                cursor: pointer;
                margin-right: 10px;
                transition: all 0.2s ease;
            }
            .mm-admin-bell-btn:hover {
                background: #fee2e2;
                border-color: #fca5a5;
                color: #d9534f;
            }
            .mm-admin-bell-btn.has-unread {
                background: #fef2f2;
                border-color: #ef4444;
                color: #dc2626;
            }
            .mm-admin-bell-btn.has-unread i {
                color: #dc2626;
                animation: mmBellRing 1.2s ease-in-out infinite;
            }
            @keyframes mmBellRing {
                0%, 100% { transform: rotate(0deg); }
                20% { transform: rotate(14deg); }
                40% { transform: rotate(-14deg); }
                60% { transform: rotate(8deg); }
                80% { transform: rotate(-8deg); }
            }
            .mm-admin-bell-badge {
                position: absolute;
                top: -5px;
                right: -5px;
                min-width: 19px;
                height: 19px;
                padding: 0 5px;
                border-radius: 999px;
                background: #dc2626;
                color: #ffffff;
                font-size: 0.7rem;
                font-weight: 800;
                display: none;
                align-items: center;
                justify-content: center;
                border: 2px solid #ffffff;
                box-shadow: 0 2px 6px rgba(220, 38, 38, 0.45);
                line-height: 1;
            }
            .mm-admin-bell-badge.visible {
                display: inline-flex;
            }
        `;
        document.head.appendChild(style);
    }

    function ensureBellElementInNavbar() {
        const navRight = document.querySelector(".navbar .nav-right");
        if (!navRight) return null;

        let bellLink = document.getElementById("mm-admin-order-bell");
        if (!bellLink) {
            bellLink = document.createElement("a");
            bellLink.id = "mm-admin-order-bell";
            bellLink.href = "admin.html";
            bellLink.className = "mm-admin-bell-btn";
            bellLink.title = "New Customer Orders";
            bellLink.innerHTML = `
                <i class="fa-solid fa-bell"></i>
                <span class="mm-admin-bell-badge" id="mm-admin-bell-count">0</span>
            `;
            bellLink.addEventListener("click", function (e) {
                markAllCurrentOrdersAsSeen();
                if (typeof window.fetchMongoOrdersIntoCache === "function") {
                    window.fetchMongoOrdersIntoCache();
                }
                if (typeof window.runLiveAutoRefreshCheck === "function") {
                    window.runLiveAutoRefreshCheck(true);
                }
                if (isAdminOrdersPage()) {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                }
            });
            navRight.insertBefore(bellLink, navRight.firstChild);
        }
        return bellLink;
    }

    function updateAdminBellBadgeUI(unreadCount) {
        const bellBtn = ensureBellElementInNavbar();
        const badgeEl = document.getElementById("mm-admin-bell-count");
        if (!bellBtn || !badgeEl) return;

        const count = Math.max(0, Number(unreadCount) || 0);
        badgeEl.textContent = String(count);

        if (count > 0) {
            badgeEl.classList.add("visible");
            bellBtn.classList.add("has-unread");
        } else {
            badgeEl.classList.remove("visible");
            bellBtn.classList.remove("has-unread");
        }
    }

    window.updateBellBadgeUI = function () {
        updateAdminBellBadgeUI(getUnreadNewOrderCount());
    };

    function isAdminOrdersPage() {
        const path = (window.location.pathname || "").toLowerCase();
        return path.endsWith("/admin.html") || path === "admin.html";
    }

    function syncBellState() {
        injectAdminBellStyles();
        ensureBellElementInNavbar();

        const unread = getUnreadNewOrderCount();
        updateAdminBellBadgeUI(unread);

        if (isAdminOrdersPage() && !document.hidden) {
            if (typeof window.runLiveAutoRefreshCheck === "function") {
                window.runLiveAutoRefreshCheck(false);
            }
        }
    }

    async function pollBackendOrdersForBell() {
        try {
            const res = await fetch(`${API_BASE_URL}/orders`, { cache: "no-store" });
            if (!res.ok) return;
            const remoteOrders = await res.json();
            if (!Array.isArray(remoteOrders)) return;

            const currentFeed = safeParseArray(localStorage.getItem(ADMIN_FEED_KEY));
            const map = new Map();
            currentFeed.forEach((o, i) => {
                if (o && typeof o === "object") map.set(String(o.id || ("LOC-" + i)), o);
            });
            remoteOrders.forEach((o, i) => {
                if (o && typeof o === "object") {
                    const id = String(o.id || ("REM-" + i));
                    map.set(id, { ...(map.get(id) || {}), ...o, id });
                }
            });

            const mergedList = Array.from(map.values());
            const mergedJson = JSON.stringify(mergedList);
            if (localStorage.getItem(ADMIN_FEED_KEY) !== mergedJson) {
                localStorage.setItem(ADMIN_FEED_KEY, mergedJson);
                if (typeof window.runLiveAutoRefreshCheck === "function") {
                    window.runLiveAutoRefreshCheck(true);
                }
            }
        } catch (err) {}
    }

    document.addEventListener("DOMContentLoaded", function () {
        syncBellState();
        pollBackendOrdersForBell();

        window.addEventListener("maimasala:new-orders", function () {
            syncBellState();
        });

        window.addEventListener("storage", function () {
            syncBellState();
        });

        window.addEventListener("focus", function () {
            pollBackendOrdersForBell();
            syncBellState();
        });

        document.addEventListener("visibilitychange", function () {
            if (!document.hidden) {
                pollBackendOrdersForBell();
                syncBellState();
            }
        });

        try {
            if (typeof BroadcastChannel !== "undefined") {
                const bc = new BroadcastChannel(CHANNEL_NAME);
                bc.onmessage = function () {
                    pollBackendOrdersForBell();
                    syncBellState();
                };
            }
        } catch (e) {}

        setInterval(function () {
            pollBackendOrdersForBell();
            syncBellState();
        }, 2000);
    });
})();