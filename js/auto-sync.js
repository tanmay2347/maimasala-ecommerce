(function () {
    const SYNC_INTERVAL_MS = 3000;
    const WATCHED_KEYS = ["adminProducts", "orders", "completedOrders"];
    let lastSnapshot = "";
    let isReloading = false;

    function getSnapshot() {
        return WATCHED_KEYS.map(function (key) {
            return localStorage.getItem(key) || "[]";
        }).join("||");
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
            if (e.key && WATCHED_KEYS.includes(e.key)) {
                const nextSnapshot = getSnapshot();
                if (nextSnapshot !== lastSnapshot) {
                    lastSnapshot = nextSnapshot;
                    triggerPageAutoRefresh();
                }
            }
        });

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