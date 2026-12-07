(function () {
    const CART_API_BASE = window.MAIMASALA_API_BASE || "https://maimasala-ecommerce.onrender.com/api";
    const CART_BACKEND_ORIGIN = CART_API_BASE.replace(/\/api\/?$/, "");

    function resolveCartAssetSrc(raw) {
        if (typeof raw !== "string") return "images/logo.png";
        const trimmed = raw.trim();
        if (!trimmed || trimmed.toLowerCase().includes("fakepath")) return "images/logo.png";
        if (
            trimmed.startsWith("data:image/") ||
            trimmed.startsWith("http://") ||
            trimmed.startsWith("https://") ||
            trimmed.startsWith("images/")
        ) {
            return trimmed;
        }
        return `${CART_BACKEND_ORIGIN}/${trimmed.replace(/^\/+/, "")}`;
    }

    function getProductStockLimit(name) {
        const clean = String(name || "").trim().toLowerCase();
        if (!clean) return null;
        try {
            const prods = JSON.parse(localStorage.getItem("adminProducts")) || [];
            if (!Array.isArray(prods)) return null;
            const found = prods.find(p => p && String(p.name || "").trim().toLowerCase() === clean);
            if (found && found.stock !== undefined) {
                return Math.max(0, Number(found.stock) || 0);
            }
        } catch (e) {}
        return null;
    }

    window.getActiveCartKey = function getActiveCartKey() {
        try {
            const isLoggedIn = localStorage.getItem("isUserLoggedIn") === "true";
            const user = JSON.parse(localStorage.getItem("currentUser"));
            if (!isLoggedIn || !user) return "cart__guest";
            const raw = (user.phone || user.email || user.name || "guest")
                .toString()
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]/g, "");
            return raw ? `cart__${raw}` : "cart__guest";
        } catch (e) {
            return "cart__guest";
        }
    };

    window.readActiveCart = function readActiveCart() {
        try {
            const data = JSON.parse(localStorage.getItem(window.getActiveCartKey()));
            return Array.isArray(data) ? data : [];
        } catch (e) {
            return [];
        }
    };

    window.writeActiveCart = function writeActiveCart(items) {
        localStorage.setItem(window.getActiveCartKey(), JSON.stringify(Array.isArray(items) ? items : []));
    };

    window.updateCartCount = function updateCartCount() {
        const cart = window.readActiveCart();
        const cartCountSpan = document.getElementById("cart-count");
        if (cartCountSpan) {
            const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
            cartCountSpan.textContent = String(totalQty);
        }
    };

    window.showToast = function showToast(message) {
        const existingToast = document.querySelector(".toast-notification");
        if (existingToast) existingToast.remove();

        const toast = document.createElement("div");
        toast.className = "toast-notification";
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.classList.add("show");
        }, 100);

        setTimeout(() => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    };

    window.renderCartPage = function renderCartPage() {
        const cartItemsContainer = document.getElementById("cart-items-container");
        const cartTotalElement = document.getElementById("cart-total");

        if (!cartItemsContainer) return;

        const cart = window.readActiveCart();

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = `<p class="empty-cart">Your cart is empty! Add some spices.</p>`;
            if (cartTotalElement) cartTotalElement.textContent = "₹0";
            return;
        }

        let html = "";
        let total = 0;

        cart.forEach((item, index) => {
            const qty = Number(item.qty) || 1;
            const price = Number(item.price) || 0;
            const itemImg = resolveCartAssetSrc(item.image || item.img || "images/logo.png");
            total += price * qty;

            const detailUrl = `product-detail.html?name=${encodeURIComponent(item.name)}&price=${price}&img=${encodeURIComponent(itemImg)}`;

            html += `
                <div class="cart-item">
                    <a href="${detailUrl}">
                        <img src="${itemImg}" alt="${item.name}" class="cart-item-img" onerror="this.onerror=null;this.src='images/logo.png';">
                    </a>
                    <div class="cart-item-info">
                        <a href="${detailUrl}" style="text-decoration: none; color: inherit;">
                            <h4>${item.name}</h4>
                        </a>
                        <p>₹${price} × ${qty}</p>
                    </div>
                    <div class="cart-item-actions">
                        <a href="checkout.html?product=${encodeURIComponent(item.name)}&price=${price}&img=${encodeURIComponent(itemImg)}" class="btn-buy-single">Buy Now</a>
                        <button class="btn-remove" onclick="removeItem(${index})">Remove</button>
                    </div>
                </div>
            `;
        });

        cartItemsContainer.innerHTML = html;
        if (cartTotalElement) cartTotalElement.textContent = `₹${total}`;
    };

    window.removeItem = function (index) {
        const cart = window.readActiveCart();
        cart.splice(index, 1);
        window.writeActiveCart(cart);
        if (typeof window.renderUserCartPage === "function") {
            window.renderUserCartPage();
        } else {
            window.renderCartPage();
        }
        window.updateCartCount();
        window.showToast("Product removed from cart!");
    };

    window.loadProductDetail = function loadProductDetail() {
        const detailImg = document.getElementById("detail-img");
        const hasDedicatedDetailLoader = Boolean(document.getElementById("product-image-track"));
        if (!detailImg || hasDedicatedDetailLoader) return;

        const urlParams = new URLSearchParams(window.location.search);
        const name = urlParams.get("name");
        const price = urlParams.get("price");
        const img = resolveCartAssetSrc(urlParams.get("img") || "images/logo.png");

        if (name && price) {
            const nameEl = document.getElementById("detail-name");
            const priceEl = document.getElementById("detail-price");
            if (nameEl) nameEl.textContent = name;
            if (priceEl) priceEl.textContent = `₹${price}`;
            detailImg.src = img;

            const buyBtn = document.getElementById("detail-buy-btn");
            if (buyBtn) buyBtn.href = `checkout.html?product=${encodeURIComponent(name)}&price=${price}&img=${encodeURIComponent(img)}`;

            const addBtn = document.getElementById("detail-add-btn");
            if (addBtn && addBtn.getAttribute("data-mm-cart-bound") !== "true") {
                addBtn.setAttribute("data-mm-cart-bound", "true");
                addBtn.addEventListener("click", function () {
                    const maxStock = getProductStockLimit(name);
                    const cart = window.readActiveCart();
                    const existingIdx = cart.findIndex(
                        item => (item.name || "").trim().toLowerCase() === String(name).trim().toLowerCase()
                    );
                    const nextQty = existingIdx > -1 ? (Number(cart[existingIdx].qty) || 1) + 1 : 1;
                    if (maxStock !== null && nextQty > maxStock) {
                        window.showToast(`Only ${maxStock} stock available!`);
                        return;
                    }
                    if (existingIdx > -1) {
                        cart[existingIdx].qty = nextQty;
                    } else {
                        cart.push({ name: name, price: Number(price) || 0, qty: 1, image: img, img: img });
                    }
                    window.writeActiveCart(cart);
                    window.updateCartCount();
                    window.showToast(`${name} successfully added to cart!`);
                });
            }
        }
    };

    document.addEventListener("DOMContentLoaded", function () {
        window.updateCartCount();

        const isCustomPageCart = Boolean(
            document.getElementById("home-bottom-nav") ||
            document.getElementById("shop-product-grid") ||
            document.getElementById("product-image-track")
        );

        if (!isCustomPageCart) {
            const addButtons = document.querySelectorAll(".btn-add:not(.admin-dynamic-card .btn-add)");
            addButtons.forEach(button => {
                if (button.getAttribute("data-mm-cart-bound") === "true") return;
                button.setAttribute("data-mm-cart-bound", "true");
                button.addEventListener("click", function () {
                    const productName = this.getAttribute("data-name");
                    const productPrice = Number(this.getAttribute("data-price")) || 0;
                    const productImg = resolveCartAssetSrc(this.getAttribute("data-img") || "images/logo.png");
                    const maxStock = getProductStockLimit(productName);

                    const cart = window.readActiveCart();
                    const existingIdx = cart.findIndex(
                        item => (item.name || "").toLowerCase() === (productName || "").toLowerCase()
                    );
                    const nextQty = existingIdx > -1 ? (Number(cart[existingIdx].qty) || 1) + 1 : 1;
                    if (maxStock !== null && nextQty > maxStock) {
                        window.showToast(`Only ${maxStock} stock available!`);
                        return;
                    }
                    if (existingIdx > -1) {
                        cart[existingIdx].qty = nextQty;
                    } else {
                        cart.push({ name: productName, price: productPrice, qty: 1, image: productImg, img: productImg });
                    }
                    window.writeActiveCart(cart);

                    window.updateCartCount();
                    window.showToast(`${productName} successfully added to cart!`);
                });
            });
        }

        if (!document.getElementById("cart-items-container")) {
            window.renderCartPage();
        }
        window.loadProductDetail();
    });
})();