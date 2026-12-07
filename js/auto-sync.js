(function () {
    const SYNC_INTERVAL_MS = 3000;
    const WATCHED_KEYS = ["adminProducts", "orders", "completedOrders", "maimasalaAllCustomerOrders"];
    const CHANNEL_NAME = "maimasala_orders_sync";
    let lastSnapshot = "";
    let isReloading = false;

    function getScopedOrdersSnapshotPart() {
        let part = "";
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && (k.startsWith("orders__") || k.startsWith("completedOrders__"))) {
                    part += k + ":" + (localStorage.getItem(k) || "[]") + "|";
                }
            }
        } catch (e) {}
        return part;
    }

    function getSnapshot() {
        const base = WATCHED_KEYS.map(function (key) {
            return localStorage.getItem(key) || "[]";
        }).join("||");
        return base + "||" + getScopedOrdersSnapshotPart();
    }

    function isUserEditingForm() {
        const el = document.activeElement;
        if (!el) return false;
        const tag = el.tagName ? el.tagName.toLowerCase() : "";
        return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
    }

    function triggerPageAutoRefresh() {
        if (isReloading) return;
        if (isUserEditingForm()) return;

        isReloading = true;
        window.location.reload();
    }

    document.addEventListener("DOMContentLoaded", function () {
        lastSnapshot = getSnapshot();

        if (typeof updateCartCount === "function") {
            updateCartCount();
        }

        window.addEventListener("storage", function (e) {
            const key = e.key || "";
            const isWatched =
                WATCHED_KEYS.includes(key) ||
                key.startsWith("orders__") ||
                key.startsWith("completedOrders__") ||
                key === "";

            if (isWatched) {
                const nextSnapshot = getSnapshot();
                if (nextSnapshot !== lastSnapshot) {
                    lastSnapshot = nextSnapshot;
                    triggerPageAutoRefresh();
                }
            }
        });

        try {
            if (typeof BroadcastChannel !== "undefined") {
                const bc = new BroadcastChannel(CHANNEL_NAME);
                bc.onmessage = function () {
                    if (isReloading) return;
                    const nextSnapshot = getSnapshot();
                    if (nextSnapshot !== lastSnapshot) {
                        lastSnapshot = nextSnapshot;
                        triggerPageAutoRefresh();
                    }
                };
            }
        } catch (e) {}

        setInterval(function () {
            if (isReloading) return;
            const currentSnapshot = getSnapshot();
            if (currentSnapshot !== lastSnapshot) {
                lastSnapshot = currentSnapshot;
                triggerPageAutoRefresh();
            }
        }, SYNC_INTERVAL_MS);
    });
})();