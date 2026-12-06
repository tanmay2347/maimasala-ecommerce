function getActiveCartKey() {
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
}

function readActiveCart() {
    try {
        const data = JSON.parse(localStorage.getItem(getActiveCartKey()));
        return Array.isArray(data) ? data : [];
    } catch (e) {
        return [];
    }
}

function writeActiveCart(items) {
    localStorage.setItem(getActiveCartKey(), JSON.stringify(Array.isArray(items) ? items : []));
}

document.addEventListener("DOMContentLoaded", function () {
    updateCartCount();

    const addButtons = document.querySelectorAll(".btn-add:not(.admin-dynamic-card .btn-add)");
    addButtons.forEach(button => {
        button.addEventListener("click", function () {
            const productName = this.getAttribute("data-name");
            const productPrice = Number(this.getAttribute("data-price")) || 0;
            const productImg = this.getAttribute("data-img") || "images/logo.png";

            const cart = readActiveCart();
            const existingIdx = cart.findIndex(
                item => (item.name || "").toLowerCase() === (productName || "").toLowerCase()
            );
            if (existingIdx > -1) {
                cart[existingIdx].qty = (Number(cart[existingIdx].qty) || 1) + 1;
            } else {
                cart.push({ name: productName, price: productPrice, qty: 1, image: productImg, img: productImg });
            }
            writeActiveCart(cart);

            updateCartCount();
            showToast(`${productName} successfully added to cart!`);
        });
    });

    renderCartPage();
    loadProductDetail();
});

function updateCartCount() {
    const cart = readActiveCart();
    const cartCountSpan = document.getElementById("cart-count");
    if (cartCountSpan) {
        const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
        cartCountSpan.textContent = String(totalQty);
    }
}

function showToast(message) {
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
}

function renderCartPage() {
    const cartItemsContainer = document.getElementById("cart-items-container");
    const cartTotalElement = document.getElementById("cart-total");

    if (!cartItemsContainer) return;

    const cart = readActiveCart();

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
        const itemImg = item.image || item.img || "images/logo.png";
        total += price * qty;

        const detailUrl = `product-detail.html?name=${encodeURIComponent(item.name)}&price=${price}&img=${encodeURIComponent(itemImg)}`;

        html += `
            <div class="cart-item">
                <a href="${detailUrl}">
                    <img src="${itemImg}" alt="${item.name}" class="cart-item-img">
                </a>
                <div class="cart-item-info">
                    <a href="${detailUrl}" style="text-decoration: none; color: inherit;">
                        <h4>${item.name}</h4>
                    </a>
                    <p>₹${price} × ${qty}</p>
                </div>
                <div class="cart-item-actions">
                    <a href="checkout.html?product=${encodeURIComponent(item.name)}&price=${price}" class="btn-buy-single">Buy Now</a>
                    <button class="btn-remove" onclick="removeItem(${index})">Remove</button>
                </div>
            </div>
        `;
    });

    cartItemsContainer.innerHTML = html;
    if (cartTotalElement) cartTotalElement.textContent = `₹${total}`;
}

window.removeItem = function (index) {
    const cart = readActiveCart();
    cart.splice(index, 1);
    writeActiveCart(cart);
    renderCartPage();
    updateCartCount();
    showToast("Product removed from cart!");
};

function loadProductDetail() {
    const detailImg = document.getElementById("detail-img");
    if (!detailImg) return;

    const urlParams = new URLSearchParams(window.location.search);
    const name = urlParams.get("name");
    const price = urlParams.get("price");
    const img = urlParams.get("img");

    if (name && price) {
        const nameEl = document.getElementById("detail-name");
        const priceEl = document.getElementById("detail-price");
        if (nameEl) nameEl.textContent = name;
        if (priceEl) priceEl.textContent = `₹${price}`;
        detailImg.src = img || "images/logo.png";

        const buyBtn = document.getElementById("detail-buy-btn");
        if (buyBtn) buyBtn.href = `checkout.html?product=${encodeURIComponent(name)}&price=${price}`;

        const addBtn = document.getElementById("detail-add-btn");
        if (addBtn) {
            addBtn.addEventListener("click", function () {
                const cart = readActiveCart();
                cart.push({ name: name, price: Number(price) || 0, qty: 1, image: img || "images/logo.png", img: img || "images/logo.png" });
                writeActiveCart(cart);
                updateCartCount();
                showToast(`${name} successfully added to cart!`);
            });
        }
    }
}