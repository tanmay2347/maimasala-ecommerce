// --- Cart Logic, Images, Buy Options & Detail Page ---
document.addEventListener("DOMContentLoaded", function () {
    updateCartCount();

    // 1. Add to Cart Button Click Handler
    const addButtons = document.querySelectorAll(".btn-add");
    addButtons.forEach(button => {
        button.addEventListener("click", function () {
            const productName = this.getAttribute("data-name");
            const productPrice = this.getAttribute("data-price");
            const productImg = this.getAttribute("data-img");

            let cart = JSON.parse(localStorage.getItem("cart")) || [];
            cart.push({ name: productName, price: productPrice, img: productImg });
            localStorage.setItem("cart", JSON.stringify(cart));

            updateCartCount();
            showToast(`${productName} successfully added to cart!`);
        });
    });

    // 2. Render Cart Items if on Cart Page
    renderCartPage();

    // 3. Product Detail Page Data Loader
    loadProductDetail();
});

// Live Counter Update
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const cartCountSpan = document.getElementById("cart-count");
    if (cartCountSpan) {
        cartCountSpan.textContent = cart.length;
    }
}

// Stylish Toast Popup Function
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

// Render Cart Items on cart.html (with Clickable Images/Names & Buy Options)
function renderCartPage() {
    const cartItemsContainer = document.getElementById("cart-items-container");
    const cartTotalElement = document.getElementById("cart-total");
    
    if (!cartItemsContainer) return;

    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `<p class="empty-cart">Your cart is empty! Add some spices.</p>`;
        if (cartTotalElement) cartTotalElement.textContent = "₹0";
        return;
    }

    let html = "";
    let total = 0;

    cart.forEach((item, index) => {
        total += Number(item.price);
        const detailUrl = `product-detail.html?name=${encodeURIComponent(item.name)}&price=${item.price}&img=${encodeURIComponent(item.img || 'images/logo.png')}`;
        
        html += `
            <div class="cart-item">
                <a href="${detailUrl}">
                    <img src="${item.img || 'images/logo.png'}" alt="${item.name}" class="cart-item-img">
                </a>
                <div class="cart-item-info">
                    <a href="${detailUrl}" style="text-decoration: none; color: inherit;">
                        <h4>${item.name}</h4>
                    </a>
                    <p>₹${item.price}</p>
                </div>
                <div class="cart-item-actions">
                    <a href="checkout.html?product=${encodeURIComponent(item.name)}&price=${item.price}" class="btn-buy-single">Buy Now</a>
                    <button class="btn-remove" onclick="removeItem(${index})">Remove</button>
                </div>
            </div>
        `;
    });

    cartItemsContainer.innerHTML = html;
    if (cartTotalElement) cartTotalElement.textContent = `₹${total}`;
}

// Remove single product from cart
window.removeItem = function(index) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    renderCartPage();
    updateCartCount();
    showToast("Product removed from cart!");
};

// Load Product Details on product-detail.html
function loadProductDetail() {
    const detailImg = document.getElementById("detail-img");
    if (!detailImg) return; // Agar ye page nahi hai toh exit karo

    const urlParams = new URLSearchParams(window.location.search);
    const name = urlParams.get("name");
    const price = urlParams.get("price");
    const img = urlParams.get("img");

    if (name && price) {
        document.getElementById("detail-name").textContent = name;
        document.getElementById("detail-price").textContent = `₹${price}`;
        detailImg.src = img || "images/logo.png";
        
        const buyBtn = document.getElementById("detail-buy-btn");
        if (buyBtn) buyBtn.href = `checkout.html?product=${encodeURIComponent(name)}&price=${price}`;

        const addBtn = document.getElementById("detail-add-btn");
        if (addBtn) {
            addBtn.addEventListener("click", function () {
                let cart = JSON.parse(localStorage.getItem("cart")) || [];
                cart.push({ name: name, price: price, img: img });
                localStorage.setItem("cart", JSON.stringify(cart));
                updateCartCount();
                showToast(`${name} successfully added to cart!`);
            });
        }
    }
}